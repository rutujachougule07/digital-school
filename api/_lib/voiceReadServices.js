const ENGLISH_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "half_day",
  "leave",
];
const MAX_ATTENDANCE_ROSTER_SIZE = 200;

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function safePathSegment(value) {
  const segment = String(value ?? "").trim();
  if (!segment || /[.#$/[\]\u0000-\u001f\u007f]/.test(segment)) {
    throw new TypeError("An assigned database key is invalid.");
  }
  return segment;
}

function getZonedDateParts(date, timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
  }).formatToParts(date);
  const result = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    year: Number(result.year),
    month: Number(result.month),
    day: Number(result.day),
    weekday: result.weekday,
  };
}

function getDateSequence(range = "today", now = new Date()) {
  if (range !== "today" && range !== "week") {
    throw new TypeError("Unsupported attendance date range.");
  }
  const today = getZonedDateParts(now);
  const current = new Date(Date.UTC(today.year, today.month - 1, today.day));
  const dayOffset = current.getUTCDay() === 0 ? 6 : current.getUTCDay() - 1;
  const firstDay = new Date(current);
  if (range === "week") firstDay.setUTCDate(current.getUTCDate() - dayOffset);
  const count = range === "week" ? dayOffset + 1 : 1;
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(firstDay);
    date.setUTCDate(firstDay.getUTCDate() + index);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    return {
      date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      year,
      monthShort: date.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
      day,
      weekday: ENGLISH_DAYS[date.getUTCDay()],
    };
  });
}

function normalizeAttendanceStatus(raw) {
  const value = typeof raw === "string" ? raw : raw?.present;
  const status = normalizeText(value);
  const aliases = {
    p: "present",
    a: "absent",
    l: "late",
    hd: "half_day",
    halfday: "half_day",
    lv: "leave",
  };
  const normalized = aliases[status] || status;
  return ATTENDANCE_STATUSES.includes(normalized) ? normalized : null;
}

function extractStudentSearchName(instruction) {
  if (typeof instruction !== "string") return "";
  const patterns = [
    /\b(?:student information|student details|student record|find (?:a )?student|search (?:for )?(?:a )?student)\s+(?:for|of|named|name is|by name)\s*[:,-]?\s*([\p{L}][\p{L} .'-]{0,78})/iu,
    /\b(?:find|search for)\s+(?:a\s+)?student\s+([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})/iu,
    /\b(?:is|was|check whether)\s+([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})\s+(?:present|absent)\b/iu,
    /\b(?:which|what)\s+class\s+(?:does|is)\s+(?:student\s+)?([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})\s+(?:belong to|in|study in)\b/iu,
    /\b(?:student|pupil|learner)\s+(?:named|name is|by name)\s*[:,-]?\s*([\p{L}][\p{L} .'-]{0,78})/iu,
    /([\u0900-\u097f]+)(?:\s+आज)?\s+(?:उपस्थित|अनुपस्थित)/u,
    /^([\p{Lu}][\p{L}'.-]*(?:\s+[\p{Lu}][\p{L}'.-]*){0,2})\s+(?:chi|cha|che|ki|ka|ke)\s+(?:mahiti|jankari|information|details|info)\b/iu,
    /^(?:छात्र|छात्रा|विद्यार्थी)\s+(?:का|की|के)\s+(?:नाम|जानकारी)\s+([\p{L}][\p{L} .'-]{0,78})/iu,
    /(?:विद्यार्थ्याची माहिती|विद्यार्थ्याचे तपशील|छात्र की जानकारी)\s+(?:साठी|के लिए)\s+([\p{L}][\p{L} .'-]{0,78})/iu,
    /(?:विद्यार्थ्याचे नाव|विद्यार्थीचे नाव|छात्र का नाम)\s+([\p{L}][\p{L} .'-]{0,78})/iu,
  ];
  for (const pattern of patterns) {
    const match = instruction.match(pattern);
    if (match?.[1]) {
      return match[1]
        .split(/\b(?:in|from|of|class|division|please|show|find)\b|[,.;!?।]/i)[0]
        .trim()
        .slice(0, 80);
    }
  }
  return "";
}

function extractStudentRollNumber(instruction) {
  if (typeof instruction !== "string") return "";
  const match = instruction.match(
    /(?:\broll(?:\s*(?:no|number))?|\b(?:admission|student)\s*(?:no|number)|रोल\s*(?:नंबर|क्रमांक)|हजेरी\s*क्रमांक)\s*[:#-]?\s*([a-z0-9-]{1,20})\b/iu
  );
  return match?.[1] || "";
}

function projectStudentRecord(key, student) {
  const fullName = [
    student?.stdName,
    student?.stdFather,
    student?.stdSurname,
  ]
    .filter((part) => typeof part === "string" && part.trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    name: fullName,
    className: String(student?.currentClass || "").trim(),
    division: String(student?.division || "").trim(),
    rollNo: String(student?.rollNo || "").trim(),
    _key: String(student?.srNo || student?.serialNo || key || "").trim(),
  };
}

async function getAssignedRoster(database, udiseNumber, className, division) {
  const classKey = safePathSegment(className);
  const path = `schoolRegister/${safePathSegment(udiseNumber)}/studentData`;
  const snapshot = await database
    .ref(path)
    .orderByChild("currentClass")
    .equalTo(classKey)
    .get();
  if (!snapshot.exists()) return [];
  const students = snapshot.val();
  if (!students || typeof students !== "object" || Array.isArray(students)) {
    return [];
  }
  return Object.entries(students)
    .filter(([, student]) => student && student.isActive !== false)
    .map(([key, student]) => projectStudentRecord(key, student))
    .filter(
      (student) =>
        normalizeText(student.className) === normalizeText(className) &&
        normalizeText(student.division) === normalizeText(division) &&
        student._key
    )
    .sort((a, b) => {
      const byRollNo = a.rollNo.localeCompare(b.rollNo, undefined, {
        numeric: true,
      });
      return byRollNo || a.name.localeCompare(b.name);
    });
}

function getAssignedClassDivisions(assignments, args) {
  const rows = Array.isArray(assignments) ? assignments : [];
  const matchingRows = rows.filter((assignment) => {
    if (
      args.academicYear &&
      normalizeText(assignment.academicYear) !== normalizeText(args.academicYear)
    ) {
      return false;
    }
    if (
      args.className &&
      normalizeText(assignment.className) !== normalizeText(args.className)
    ) {
      return false;
    }
    if (
      args.division &&
      normalizeText(assignment.division) !== normalizeText(args.division)
    ) {
      return false;
    }
    return true;
  });
  const assignedPairs = matchingRows.map(({ className, division }) => ({
    className,
    division,
  }));
  const pairs =
    assignedPairs.length > 0
      ? assignedPairs
      : !rows.length && args.className && args.division
        ? [{ className: args.className, division: args.division }]
        : [];
  return Array.from(
    new Map(
      pairs.map((pair) => [
        `${normalizeText(pair.className)}\u0000${normalizeText(pair.division)}`,
        pair,
      ])
    ).values()
  );
}

async function getAssignedRosterForContext(
  database,
  udiseNumber,
  args,
  assignments
) {
  const classDivisions = getAssignedClassDivisions(assignments, args);
  const rosters = await Promise.all(
    classDivisions.map(({ className, division }) =>
      getAssignedRoster(database, udiseNumber, className, division)
    )
  );
  return Array.from(
    new Map(
      rosters.flat().map((student) => [
        `${normalizeText(student.className)}\u0000${normalizeText(student.division)}\u0000${student._key}`,
        student,
      ])
    ).values()
  );
}

function publicStudent(student) {
  return {
    name: student.name || "Name unavailable",
    className: student.className,
    division: student.division,
    ...(student.rollNo ? { rollNo: student.rollNo } : {}),
  };
}

async function readStudentInformation({
  database,
  udiseNumber,
  args,
  instruction,
  assignments,
}) {
  const roster = await getAssignedRosterForContext(
    database,
    udiseNumber,
    args,
    assignments
  );
  const studentName = extractStudentSearchName(instruction);
  const studentRollNumber = extractStudentRollNumber(instruction);
  const matches = studentRollNumber
    ? roster.filter(
        (student) =>
          normalizeText(student.rollNo) === normalizeText(studentRollNumber)
      )
    : studentName
      ? roster.filter((student) =>
          normalizeText(student.name).includes(normalizeText(studentName))
        )
      : roster;

  if ((studentName || studentRollNumber) && matches.length > 1) {
    return {
      available: true,
      type: "ambiguous",
      search: studentName || studentRollNumber,
      students: matches.slice(0, 10).map(publicStudent),
      message: "Several students match. Please clarify using the student's full name or roll number.",
    };
  }
  if ((studentName || studentRollNumber) && matches.length === 0) {
    return {
      available: true,
      type: "not_found",
      search: studentName || studentRollNumber,
      students: [],
      message: "No matching student was found in the assigned class and division.",
    };
  }
  if (matches.length === 0) {
    return {
      available: true,
      type: "empty",
      students: [],
      message: "No active students were found in the assigned class and division.",
    };
  }
  return {
    available: true,
    type: studentName || studentRollNumber ? "student" : "list",
    students: matches.slice(0, 100).map(publicStudent),
    totalStudents: matches.length,
    ...(matches.length > 100 ? { truncated: true } : {}),
  };
}

function emptyCounts() {
  return Object.fromEntries(ATTENDANCE_STATUSES.map((status) => [status, 0]));
}

function dateIsInAcademicYear(date, academicYear) {
  const match = String(academicYear || "").match(/^(\d{4})-(\d{4})$/);
  if (!match) return false;
  const startYear = Number(match[1]);
  const endYear = Number(match[2]);
  if (endYear !== startYear + 1) return false;
  const [year, month, day] = date.split("-").map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const yearStart = Date.UTC(startYear, 5, 1);
  const nextYearStart = Date.UTC(endYear, 5, 1);
  return timestamp >= yearStart && timestamp < nextYearStart;
}

async function readAttendanceSummary({
  database,
  udiseNumber,
  args,
  instruction,
  assignments,
  now = new Date(),
}) {
  if (args.range && !["today", "week"].includes(args.range)) {
    throw new TypeError("Unsupported attendance date range.");
  }
  const range = args.range === "week" ? "week" : "today";
  const dates = getDateSequence(range, now);
  if (
    args.academicYear &&
    dates.some((date) => !dateIsInAcademicYear(date.date, args.academicYear))
  ) {
    return {
      available: false,
      reasonCode: "OUTSIDE_ACADEMIC_YEAR",
      reason: "The requested attendance dates are outside the assigned academic year.",
    };
  }
  const roster = await getAssignedRosterForContext(
    database,
    udiseNumber,
    args,
    assignments
  );
  const studentName = extractStudentSearchName(instruction);
  const studentRollNumber = extractStudentRollNumber(instruction);
  const matches = studentRollNumber
    ? roster.filter(
        (student) =>
          normalizeText(student.rollNo) === normalizeText(studentRollNumber)
      )
    : studentName
      ? roster.filter((student) =>
          normalizeText(student.name).includes(normalizeText(studentName))
        )
      : roster;

  if ((studentName || studentRollNumber) && matches.length > 1) {
    return {
      available: true,
      type: "ambiguous",
      students: matches.slice(0, 10).map(publicStudent),
      message: "Several students match. Please clarify using the student's full name or roll number.",
    };
  }
  if ((studentName || studentRollNumber) && matches.length === 0) {
    return {
      available: false,
      reasonCode: "STUDENT_NOT_FOUND",
      reason: "No matching student was found in the assigned class and division.",
    };
  }
  const students = matches;
  if (students.length === 0) {
    return {
      available: false,
      reason: "No active students were found in the assigned class and division.",
    };
  }
  if (students.length > MAX_ATTENDANCE_ROSTER_SIZE) {
    return {
      available: false,
      reason:
        "The assigned class roster is too large for a safe attendance summary.",
    };
  }

  const schoolKey = safePathSegment(udiseNumber);
  const dayResults = await Promise.all(
    dates.map(async (date) => {
      const counts = emptyCounts();
      let marked = 0;
      await Promise.all(
        students.map(async (student) => {
          const studentKey = safePathSegment(student._key);
          const snapshot = await database
            .ref(
              `schoolRegister/${schoolKey}/Attendance/${studentKey}/Presenty/${date.year}/${date.monthShort}/${date.day}`
            )
            .get();
          if (!snapshot.exists()) return;
          const status = normalizeAttendanceStatus(snapshot.val());
          if (!status) return;
          counts[status] += 1;
          marked += 1;
        })
      );
      return {
        date: date.date,
        weekday: date.weekday,
        totalStudents: students.length,
        marked,
        unmarked: students.length - marked,
        counts,
      };
    })
  );

  const totalMarked = dayResults.reduce((sum, day) => sum + day.marked, 0);
  if (totalMarked === 0) {
    return {
      available: false,
      reason: `Attendance records are unavailable for the requested ${range === "week" ? "week" : "day"}.`,
      range,
      className: args.className,
      division: args.division,
      dates: dates.map(({ date, weekday }) => ({ date, weekday })),
    };
  }

  const totals = emptyCounts();
  dayResults.forEach((day) => {
    ATTENDANCE_STATUSES.forEach((status) => {
      totals[status] += day.counts[status];
    });
  });
  return {
    available: true,
    range,
    className: args.className || students[0].className,
    division: args.division || students[0].division,
    ...(studentName || studentRollNumber
      ? { type: "student", student: publicStudent(students[0]) }
      : {}),
    totalStudents: students.length,
    totals,
    markedRecords: totalMarked,
    unmarkedRecords: dayResults.reduce((sum, day) => sum + day.unmarked, 0),
    days: dayResults,
  };
}

function parseTimeMinutes(value) {
  const match = String(value || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || hour > 23) return null;
  const suffix = match[3]?.toUpperCase();
  if (suffix === "PM" && hour < 12) hour += 12;
  if (suffix === "AM" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

function getWeekdayForRange(range, now = new Date(), requestedWeekday) {
  if (!["today", "tomorrow", "next_period"].includes(range)) {
    throw new TypeError("Unsupported timetable date range.");
  }
  if (requestedWeekday !== undefined) {
    const weekday = ENGLISH_DAYS.find(
      (day) =>
        day.toLowerCase() === String(requestedWeekday).trim().toLowerCase()
    );
    if (!weekday) throw new TypeError("Unsupported timetable weekday.");
    return weekday;
  }
  const today = getZonedDateParts(now);
  const currentIndex = ENGLISH_DAYS.indexOf(today.weekday);
  const offset = range === "tomorrow" ? 1 : 0;
  return ENGLISH_DAYS[(currentIndex + offset) % ENGLISH_DAYS.length];
}

async function readTeacherTimetable({
  database,
  udiseNumber,
  userRecord,
  args,
  assignments,
  now = new Date(),
}) {
  const teacherName = String(userRecord?.name || "").trim();
  if (!teacherName) {
    return {
      available: false,
      reason: "The authenticated Teacher profile does not include a timetable name.",
    };
  }

  const range = args.range || "today";
  if (args.weekday && range === "next_period") {
    throw new TypeError("A specific weekday cannot be combined with next period.");
  }
  const weekday = getWeekdayForRange(range, now, args.weekday);
  const resultRange = args.weekday ? "weekday" : range;
  const filtered = assignments.filter((assignment) => {
    if (normalizeText(assignment.academicYear) !== normalizeText(args.academicYear)) return false;
    if (args.className && normalizeText(assignment.className) !== normalizeText(args.className)) return false;
    if (args.division && normalizeText(assignment.division) !== normalizeText(args.division)) return false;
    if (args.subject && normalizeText(assignment.subject) !== normalizeText(args.subject)) return false;
    return true;
  });
  const classDivisions = Array.from(
    new Map(
      filtered.map((assignment) => [
        `${assignment.className}\u0000${assignment.division}`,
        { className: assignment.className, division: assignment.division },
      ])
    ).values()
  );
  if (classDivisions.length === 0) {
    return { available: false, reason: "No matching assigned timetable classes were found." };
  }

  const schoolKey = safePathSegment(udiseNumber);
  const schoolDataSnapshot = await database
    .ref(`schoolRegister/${schoolKey}/schoolData`)
    .get();
  const schoolData = normalizeText(schoolDataSnapshot.val());
  const usesDivisions =
    schoolData === "icse" || schoolData === "cbse";
  const timetableRows = [];
  await Promise.all(
    classDivisions.map(async ({ className, division }) => {
      const classKey = safePathSegment(className);
      const divisionKey = safePathSegment(usesDivisions ? division : "-");
      const teacherKey = safePathSegment(teacherName);
      const snapshot = await database
        .ref(
          `schoolRegister/${schoolKey}/periodAssign/${classKey}/${divisionKey}/${teacherKey}/${weekday}`
        )
        .get();
      if (!snapshot.exists()) return;
      const periods = snapshot.val();
      if (!periods || typeof periods !== "object" || Array.isArray(periods)) return;

      Object.entries(periods).forEach(([period, record]) => {
        if (!record || typeof record !== "object") return;
        const subject = String(record.subject || "").trim();
        const subjectAssigned = filtered.some(
          (assignment) =>
            normalizeText(assignment.className) === normalizeText(className) &&
            normalizeText(assignment.division) === normalizeText(division) &&
            normalizeText(assignment.subject) === normalizeText(subject)
        );
        if (!subject || !subjectAssigned) return;
        timetableRows.push({
          day: weekday,
          period: String(period),
          subject,
          className,
          division: usesDivisions ? division : "-",
          startTime: String(record.startTime || ""),
          endTime: String(record.endTime || ""),
        });
      });
    })
  );

  timetableRows.sort((left, right) => {
    const leftTime = parseTimeMinutes(left.startTime);
    const rightTime = parseTimeMinutes(right.startTime);
    if (leftTime !== null && rightTime !== null && leftTime !== rightTime) {
      return leftTime - rightTime;
    }
    return left.period.localeCompare(right.period, undefined, { numeric: true });
  });

  if (range === "next_period") {
    const zonedTime = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const timeParts = Object.fromEntries(
      zonedTime.map(({ type, value }) => [type, value])
    );
    const nowMinutes = Number(timeParts.hour) * 60 + Number(timeParts.minute);
    const next = timetableRows.find(
      (entry) =>
        parseTimeMinutes(entry.startTime) !== null &&
        parseTimeMinutes(entry.startTime) > nowMinutes
    );
    if (next) {
      return { available: true, range: resultRange, weekday, periods: [next] };
    }
    return {
      available: true,
      range: resultRange,
      weekday,
      periods: [],
      message: "No upcoming period was found in today's assigned timetable.",
    };
  }

  return timetableRows.length
    ? { available: true, range: resultRange, weekday, periods: timetableRows }
    : {
        available: false,
        reason: `No timetable entries were found for ${weekday} in the assigned classes.`,
      };
}

async function executeVoiceRead({
  database,
  udiseNumber,
  userRecord,
  intentResult,
  instruction,
  assignments,
  now = new Date(),
}) {
  const { intent, arguments: args } = intentResult;
  if (intent === "GET_ATTENDANCE_SUMMARY") {
    return readAttendanceSummary({
      database,
      udiseNumber,
      args,
      instruction,
      assignments,
      now,
    });
  }
  if (intent === "GET_STUDENT_INFORMATION") {
    return readStudentInformation({
      database,
      udiseNumber,
      args,
      instruction,
      assignments,
    });
  }
  if (intent === "GET_TEACHER_TIMETABLE") {
    return readTeacherTimetable({
      database,
      udiseNumber,
      userRecord,
      args,
      assignments,
      now,
    });
  }
  throw new TypeError("Only approved read-only Voice AI intents can be executed.");
}

module.exports = {
  ATTENDANCE_STATUSES,
  dateIsInAcademicYear,
  executeVoiceRead,
  extractStudentRollNumber,
  extractStudentSearchName,
  getDateSequence,
  getAssignedRoster,
  getAssignedRosterForContext,
  normalizeAttendanceStatus,
  parseTimeMinutes,
  readAttendanceSummary,
  readStudentInformation,
  readTeacherTimetable,
  safePathSegment,
};
