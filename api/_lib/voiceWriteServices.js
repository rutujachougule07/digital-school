const {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} = require("crypto");
const { authorizeVoiceIntent } = require("./voicePermissions");
const {
  dateIsInAcademicYear,
  extractStudentRollNumber,
  extractStudentSearchName,
  getAssignedRoster,
  safePathSegment,
} = require("./voiceReadServices");

const CONFIRMATION_TTL_MS = 5 * 60 * 1000;
const MAX_CLASS_ROSTER_SIZE = 200;
const WRITE_INTENTS = new Set([
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);

class VoiceWriteError extends Error {
  constructor(message, { code = "VOICE_WRITE_INVALID", status = 400 } = {}) {
    super(message);
    this.name = "VoiceWriteError";
    this.code = code;
    this.status = status;
  }
}

function getTodayIsoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function parseIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    year,
    monthShort: date.toLocaleString("en-US", {
      month: "short",
      timeZone: "UTC",
    }),
    day,
  };
}

function requireAcademicYearDate(value, academicYear, label, now, allowPast) {
  if (!parseIsoDate(value)) {
    throw new VoiceWriteError(`${label} must be a valid YYYY-MM-DD date.`);
  }
  if (!dateIsInAcademicYear(value, academicYear)) {
    throw new VoiceWriteError(
      `${label} must fall within the assigned academic year.`,
      { code: "DATE_OUTSIDE_ACADEMIC_YEAR", status: 400 }
    );
  }
  const today = getTodayIsoDate(now);
  if (allowPast ? value > today : value < today) {
    throw new VoiceWriteError(
      allowPast
        ? `${label} cannot be in the future.`
        : `${label} cannot be before today.`,
      { code: "INVALID_WRITE_DATE", status: 400 }
    );
  }
  return parseIsoDate(value);
}

function cleanText(value, label, maxLength) {
  if (typeof value !== "string") {
    throw new VoiceWriteError(`${label} is required.`);
  }
  const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) throw new VoiceWriteError(`${label} is required.`);
  if (text.length > maxLength) {
    throw new VoiceWriteError(`${label} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

function getAttendanceStudentName(instruction) {
  if (typeof instruction !== "string") return "";
  const patterns = [
    /\b(?:mark|set|record)\s+(?:attendance\s+)?(?:for\s+)?([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})\s+(?:as\s+)?(?:present|absent)\b/iu,
    /\b(?:mark|set|record)\s+(?:present|absent)\s+(?:for|to)\s+([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})\b/iu,
  ];
  for (const pattern of patterns) {
    const match = instruction.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return extractStudentSearchName(instruction);
}

function missingWriteFields(intent, args, instruction) {
  const fields = {
    PREPARE_ATTENDANCE_DRAFT: ["date", "status"],
    PREPARE_HOMEWORK_DRAFT: ["title", "description", "dueDate"],
    PREPARE_LESSON_PLAN_DRAFT: [
      "topic",
      "objectives",
      "activities",
      "lessonDate",
    ],
  }[intent];
  if (!fields) {
    throw new VoiceWriteError("This write operation is not supported.", {
      code: "UNSUPPORTED_WRITE_INTENT",
      status: 403,
    });
  }
  const missing = fields.filter(
    (field) => typeof args[field] !== "string" || !args[field].trim()
  );
  if (
    intent === "PREPARE_ATTENDANCE_DRAFT" &&
    !extractStudentRollNumber(instruction) &&
    !getAttendanceStudentName(instruction)
  ) {
    missing.push("student");
  }
  return missing;
}

function getSigningKey(privateKey) {
  if (typeof privateKey !== "string" || !privateKey.trim()) {
    throw new VoiceWriteError("Confirmation signing is not configured.", {
      code: "CONFIRMATION_NOT_CONFIGURED",
      status: 503,
    });
  }
  return createHash("sha256")
    .update("digital-school-voice-write-confirmation-v1\0")
    .update(privateKey)
    .digest();
}

function encodeBase64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function signPayload(encodedPayload, signingKey) {
  return createHmac("sha256", signingKey)
    .update(encodedPayload)
    .digest("base64url");
}

function issueConfirmationToken({
  action,
  signingKey,
  now = new Date(),
  id = randomBytes(24).toString("hex"),
}) {
  const payload = {
    version: 1,
    id,
    uid: action.uid,
    udiseNumber: action.udiseNumber,
    intent: action.intent,
    arguments: action.arguments,
    action: action.action,
    issuedAt: now.getTime(),
    expiresAt: now.getTime() + CONFIRMATION_TTL_MS,
  };
  const encoded = encodeBase64Url(JSON.stringify(payload));
  return {
    token: `${encoded}.${signPayload(encoded, signingKey)}`,
    expiresAt: new Date(payload.expiresAt).toISOString(),
  };
}

function readConfirmationToken(token, signingKey, now = new Date()) {
  if (typeof token !== "string" || token.length > 7000) {
    throw new VoiceWriteError("The confirmation request is invalid.", {
      code: "INVALID_CONFIRMATION",
      status: 400,
    });
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    throw new VoiceWriteError("The confirmation request is invalid.", {
      code: "INVALID_CONFIRMATION",
      status: 400,
    });
  }
  const [encodedPayload, providedSignature] = parts;
  const expectedSignature = Buffer.from(
    signPayload(encodedPayload, signingKey),
    "base64url"
  );
  const actualSignature = Buffer.from(providedSignature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    throw new VoiceWriteError("The confirmation preview was modified or is invalid.", {
      code: "INVALID_CONFIRMATION",
      status: 400,
    });
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  } catch {
    throw new VoiceWriteError("The confirmation request is invalid.", {
      code: "INVALID_CONFIRMATION",
      status: 400,
    });
  }
  if (
    payload?.version !== 1 ||
    !/^[a-f0-9]{48}$/.test(payload.id || "") ||
    typeof payload.uid !== "string" ||
    typeof payload.udiseNumber !== "string" ||
    !WRITE_INTENTS.has(payload.intent) ||
    !Number.isSafeInteger(payload.issuedAt) ||
    !Number.isSafeInteger(payload.expiresAt) ||
    payload.expiresAt <= now.getTime() ||
    payload.issuedAt > now.getTime() ||
    payload.expiresAt - payload.issuedAt !== CONFIRMATION_TTL_MS ||
    !payload.arguments ||
    typeof payload.arguments !== "object" ||
    !payload.action ||
    typeof payload.action !== "object"
  ) {
    throw new VoiceWriteError("This confirmation has expired or is invalid.", {
      code: "CONFIRMATION_EXPIRED",
      status: 409,
    });
  }
  return payload;
}

function getRoster(database, udiseNumber, args) {
  return getAssignedRoster(
    database,
    udiseNumber,
    args.className,
    args.division
  );
}

async function buildWriteAction({
  database,
  udiseNumber,
  intent,
  args,
  instruction,
  now,
}) {
  const base = {
    academicYear: args.academicYear,
    className: args.className,
    division: args.division,
    subject: args.subject,
  };
  if (intent === "PREPARE_ATTENDANCE_DRAFT") {
    const status = String(args.status || "").trim().toLowerCase();
    if (status !== "present" && status !== "absent") {
      throw new VoiceWriteError("Attendance status must be Present or Absent.");
    }
    requireAcademicYearDate(
      args.date,
      args.academicYear,
      "Attendance date",
      now,
      true
    );
    const roster = await getRoster(database, udiseNumber, args);
    const rollNumber = extractStudentRollNumber(instruction);
    const studentName = getAttendanceStudentName(instruction);
    const matches = rollNumber
      ? roster.filter((student) => student.rollNo.toLowerCase() === rollNumber.toLowerCase())
      : roster.filter((student) =>
          student.name.toLocaleLowerCase().includes(studentName.toLocaleLowerCase())
        );
    if (matches.length !== 1) {
      throw new VoiceWriteError(
        matches.length
          ? "More than one assigned student matches. Use the student's roll number."
          : "No matching student was found in the assigned class and division.",
        {
          code: matches.length ? "AMBIGUOUS_STUDENT" : "STUDENT_NOT_FOUND",
          status: 400,
        }
      );
    }
    const student = matches[0];
    return {
      action: {
        ...base,
        date: args.date,
        status,
        studentKey: student._key,
        studentName: student.name,
        rollNo: student.rollNo,
      },
      preview: {
        type: "attendance",
        ...base,
        date: args.date,
        status,
        student: {
          name: student.name || "Name unavailable",
          rollNo: student.rollNo,
        },
      },
    };
  }

  const roster = await getRoster(database, udiseNumber, args);
  if (roster.length === 0) {
    throw new VoiceWriteError("No active students were found in the assigned class and division.", {
      code: "EMPTY_ASSIGNED_CLASS",
      status: 400,
    });
  }
  if (roster.length > MAX_CLASS_ROSTER_SIZE) {
    throw new VoiceWriteError("The assigned class is too large for a safe write preview.", {
      code: "CLASS_ROSTER_TOO_LARGE",
      status: 400,
    });
  }
  const studentIds = roster.map((student) => student._key).sort();

  if (intent === "PREPARE_HOMEWORK_DRAFT") {
    const title = cleanText(args.title, "Homework title", 120);
    const description = cleanText(args.description, "Homework description", 2000);
    requireAcademicYearDate(
      args.dueDate,
      args.academicYear,
      "Homework due date",
      now,
      false
    );
    return {
      action: {
        ...base,
        title,
        description,
        dueDate: args.dueDate,
        assignedDate: getTodayIsoDate(now),
        studentIds,
      },
      preview: {
        type: "homework",
        ...base,
        title,
        description,
        assignedDate: getTodayIsoDate(now),
        dueDate: args.dueDate,
        studentCount: studentIds.length,
      },
    };
  }

  const topic = cleanText(args.topic, "Lesson topic", 160);
  const objectives = cleanText(args.objectives, "Lesson objectives", 1500);
  const activities = cleanText(args.activities, "Teaching activities", 1500);
  requireAcademicYearDate(
    args.lessonDate,
    args.academicYear,
    "Lesson date",
    now,
    false
  );
  return {
    action: {
      ...base,
      topic,
      objectives,
      activities,
      lessonDate: args.lessonDate,
      studentIds,
    },
    preview: {
      type: "lesson-plan",
      ...base,
      topic,
      objectives,
      activities,
      lessonDate: args.lessonDate,
    },
  };
}

async function prepareVoiceWrite({
  database,
  udiseNumber,
  uid,
  intentResult,
  instruction,
  arguments: args,
  signingKey,
  now = new Date(),
}) {
  const missingFields = missingWriteFields(
    intentResult.intent,
    args,
    instruction
  );
  if (missingFields.length) {
    return {
      clarificationNeeded: true,
      missingFields,
      preview: null,
    };
  }
  const { action, preview } = await buildWriteAction({
    database,
    udiseNumber,
    intent: intentResult.intent,
    args,
    instruction,
    now,
  });
  const issued = issueConfirmationToken({
    action: {
      uid,
      udiseNumber,
      intent: intentResult.intent,
      arguments: args,
      action,
    },
    signingKey,
    now,
  });
  return {
    clarificationNeeded: false,
    missingFields: [],
    preview,
    confirmationToken: issued.token,
    confirmationExpiresAt: issued.expiresAt,
  };
}

function sameStringArray(left, right) {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

async function revalidateAction({
  database,
  payload,
  userRecord,
  schoolRecord,
  udiseNumber,
  now,
}) {
  const authorization = authorizeVoiceIntent(
    {
      intent: payload.intent,
      arguments: payload.arguments,
      clarificationNeeded: false,
      missingFields: [],
    },
    userRecord,
    schoolRecord
  );
  if (!authorization.ok) {
    throw new VoiceWriteError(authorization.error, {
      code: authorization.code,
      status: 403,
    });
  }
  if (
    authorization.clarificationNeeded ||
    authorization.arguments.className !== payload.action.className ||
    authorization.arguments.division !== payload.action.division ||
    authorization.arguments.academicYear !== payload.action.academicYear ||
    authorization.arguments.subject !== payload.action.subject
  ) {
    throw new VoiceWriteError("Teacher assignments changed. Request a new preview.", {
      code: "ASSIGNMENT_CHANGED",
      status: 403,
    });
  }

  const args = payload.action;
  if (payload.intent === "PREPARE_ATTENDANCE_DRAFT") {
    if (args.status !== "present" && args.status !== "absent") {
      throw new VoiceWriteError("Attendance status must be Present or Absent.");
    }
    requireAcademicYearDate(
      args.date,
      args.academicYear,
      "Attendance date",
      now,
      true
    );
    const roster = await getRoster(database, udiseNumber, args);
    const student = roster.find(
      (entry) =>
        entry._key === args.studentKey &&
        entry.rollNo === args.rollNo &&
        entry.name === args.studentName
    );
    if (!student) {
      throw new VoiceWriteError("The selected student is no longer in the assigned class and division.", {
        code: "STUDENT_ASSIGNMENT_CHANGED",
        status: 403,
      });
    }
    return { authorization, roster, student };
  }

  const currentRoster = await getRoster(database, udiseNumber, args);
  if (
    currentRoster.length === 0 ||
    currentRoster.length > MAX_CLASS_ROSTER_SIZE ||
    !sameStringArray(
      currentRoster.map((student) => student._key).sort(),
      args.studentIds
    )
  ) {
    throw new VoiceWriteError("The assigned class roster changed. Request a new preview.", {
      code: "CLASS_ROSTER_CHANGED",
      status: 409,
    });
  }
  if (payload.intent === "PREPARE_HOMEWORK_DRAFT") {
    cleanText(args.title, "Homework title", 120);
    cleanText(args.description, "Homework description", 2000);
    requireAcademicYearDate(
      args.dueDate,
      args.academicYear,
      "Homework due date",
      now,
      false
    );
  } else {
    cleanText(args.topic, "Lesson topic", 160);
    cleanText(args.objectives, "Lesson objectives", 1500);
    cleanText(args.activities, "Teaching activities", 1500);
    requireAcademicYearDate(
      args.lessonDate,
      args.academicYear,
      "Lesson date",
      now,
      false
    );
  }
  return { authorization, roster: currentRoster };
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function writeAttendance({
  database,
  schoolKey,
  action,
  teacherName,
  now,
}) {
  const date = parseIsoDate(action.date);
  const path =
    `schoolRegister/${schoolKey}/Attendance/` +
    `${safePathSegment(action.studentKey)}/Presenty/` +
    `${date.year}/${date.monthShort}/${date.day}`;
  const record = {
    present: action.status,
    remark: "",
    className: action.className,
    division: action.division,
    updatedAt: now.toISOString(),
    updatedBy: teacherName,
  };
  const result = await database.ref(path).transaction((current) =>
    current === null ? record : undefined
  );
  if (!result?.committed) {
    throw new VoiceWriteError("Attendance is already recorded for this student and date.", {
      code: "ATTENDANCE_ALREADY_RECORDED",
      status: 409,
    });
  }
  return { path, record };
}

async function writeHomework({ database, schoolKey, action, roster, userRecord, id, now }) {
  const homeworkId = `hw_voice_${id}`;
  const nowIso = now.toISOString();
  const assignedStudents = roster.map((student) => ({
    srNo: student._key,
    studentName: student.name || "Name unavailable",
    rollNo: student.rollNo || "",
    admissionNo: student._key,
  }));
  const record = {
    homeworkId,
    udiseNumber: schoolKey,
    title: action.title,
    description: `<p>${escapeHtml(action.description)}</p>`,
    descriptionText: action.description,
    instructions: "",
    topic: "",
    subjectId: action.subject,
    subjectName: action.subject,
    classId: action.className,
    className: action.className,
    divisionId: action.division,
    divisionName: action.division,
    academicYear: action.academicYear,
    assignedStudentIds: action.studentIds,
    assignedStudents,
    assignedBy: String(userRecord.name || "Teacher").trim(),
    assignedByRole: "teacher",
    assignedDate: action.assignedDate,
    submissionDeadline: action.dueDate,
    attachments: [],
    status: "assigned",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const updates = {
    [`homeworks/${homeworkId}`]: record,
  };
  roster.forEach((student) => {
    updates[`studentHomeworks/${safePathSegment(student._key)}/${homeworkId}`] = {
      homeworkId,
      title: record.title,
      subjectId: record.subjectId,
      classId: record.classId,
      divisionId: record.divisionId,
      assignedDate: record.assignedDate,
      submissionDeadline: record.submissionDeadline,
      status: record.status,
      updatedAt: nowIso,
    };
  });
  await database.ref(`schoolRegister/${schoolKey}`).update(updates);
  return { homeworkId, record };
}

async function writeLessonPlan({ database, schoolKey, action, userRecord, id, now }) {
  const planId = `td_plan_voice_${id}`;
  const nowIso = now.toISOString();
  const record = {
    planId,
    udiseNumber: schoolKey,
    academicYear: action.academicYear,
    plannedDate: action.lessonDate,
    teacherId: String(userRecord.mobileNumber || "").trim(),
    teacherName: String(userRecord.name || "Teacher").trim(),
    className: action.className,
    division: action.division,
    subject: action.subject,
    chapter: action.topic,
    topic: action.topic,
    learningObjectives: action.objectives,
    teachingMethod: action.activities,
    teachingMaterials: "",
    expectedLearningOutcomes: "",
    remarks: "",
    status: "planned",
    convertedEntryId: "",
    auditLog: [
      {
        action: "created_plan",
        by: String(userRecord.name || "Teacher").trim(),
        role: "teacher",
        at: nowIso,
        note: `${action.className} · ${action.subject} · ${action.topic}`,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const path =
    `schoolRegister/${schoolKey}/teachingDiary/plans/${safePathSegment(planId)}`;
  const result = await database.ref(path).transaction((current) =>
    current === null ? record : undefined
  );
  if (!result?.committed) {
    throw new VoiceWriteError("The lesson plan could not be created without replacing existing data.", {
      code: "WRITE_CONFLICT",
      status: 409,
    });
  }
  return { planId, record };
}

async function confirmVoiceWrite({
  database,
  teacherContext,
  confirmationToken,
  signingKey,
  now = new Date(),
}) {
  const payload = readConfirmationToken(confirmationToken, signingKey, now);
  if (
    payload.uid !== teacherContext.uid ||
    payload.udiseNumber !== teacherContext.udiseNumber
  ) {
    throw new VoiceWriteError("This confirmation belongs to another teacher or school.", {
      code: "CONFIRMATION_IDENTITY_MISMATCH",
      status: 403,
    });
  }
  const schoolKey = safePathSegment(teacherContext.udiseNumber);
  const revalidated = await revalidateAction({
    database,
    payload,
    userRecord: teacherContext.userRecord,
    schoolRecord: teacherContext.schoolRecord,
    udiseNumber: teacherContext.udiseNumber,
    now,
  });
  const actionHash = createHash("sha256")
    .update(JSON.stringify(payload.action))
    .digest("hex");
  const receiptPath =
    `schoolRegister/${schoolKey}/voiceAiConfirmations/${safePathSegment(payload.id)}`;
  const receipt = await database.ref(receiptPath).transaction((current) =>
    current === null
      ? {
          uid: payload.uid,
          intent: payload.intent,
          actionHash,
          confirmedAt: now.toISOString(),
        }
      : undefined
  );
  if (!receipt?.committed) {
    throw new VoiceWriteError("This confirmation has already been used.", {
      code: "CONFIRMATION_REUSED",
      status: 409,
    });
  }

  let result;
  if (payload.intent === "PREPARE_ATTENDANCE_DRAFT") {
    result = await writeAttendance({
      database,
      schoolKey,
      action: payload.action,
      teacherName: teacherContext.userRecord.name,
      now,
    });
  } else if (payload.intent === "PREPARE_HOMEWORK_DRAFT") {
    result = await writeHomework({
      database,
      schoolKey,
      action: payload.action,
      roster: revalidated.roster,
      userRecord: teacherContext.userRecord,
      id: payload.id,
      now,
    });
  } else {
    result = await writeLessonPlan({
      database,
      schoolKey,
      action: payload.action,
      userRecord: teacherContext.userRecord,
      id: payload.id,
      now,
    });
  }
  return {
    available: true,
    confirmed: true,
    type: payload.intent,
    route: revalidated.authorization.route,
    message: "The confirmed school record was saved successfully.",
    ...(revalidated.student
      ? {
          student: {
            name: revalidated.student.name || "Name unavailable",
            rollNo: revalidated.student.rollNo,
          },
        }
      : {}),
    ...(result.homeworkId ? { recordId: result.homeworkId } : {}),
    ...(result.planId ? { recordId: result.planId } : {}),
  };
}

module.exports = {
  CONFIRMATION_TTL_MS,
  VoiceWriteError,
  confirmVoiceWrite,
  getSigningKey,
  getTodayIsoDate,
  issueConfirmationToken,
  missingWriteFields,
  parseIsoDate,
  prepareVoiceWrite,
  readConfirmationToken,
};
