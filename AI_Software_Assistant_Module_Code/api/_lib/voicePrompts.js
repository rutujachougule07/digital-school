const SUPPORTED_INTENTS = new Set([
  "OPEN_MODULE",
  "GET_ATTENDANCE_SUMMARY",
  "GET_STUDENT_INFORMATION",
  "GET_TEACHER_TIMETABLE",
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);

const INTENT_ARGUMENTS = {
  OPEN_MODULE: ["module"],
  GET_ATTENDANCE_SUMMARY: [
    "className",
    "division",
    "academicYear",
    "range",
  ],
  GET_STUDENT_INFORMATION: [
    "className",
    "division",
    "academicYear",
  ],
  GET_TEACHER_TIMETABLE: [
    "academicYear",
    "className",
    "division",
    "subject",
    "range",
    "weekday",
  ],
  PREPARE_ATTENDANCE_DRAFT: [
    "className",
    "division",
    "academicYear",
    "date",
    "status",
  ],
  PREPARE_HOMEWORK_DRAFT: [
    "className",
    "division",
    "academicYear",
    "subject",
    "title",
    "description",
    "dueDate",
  ],
  PREPARE_LESSON_PLAN_DRAFT: [
    "className",
    "division",
    "academicYear",
    "subject",
    "topic",
    "objectives",
    "activities",
    "lessonDate",
  ],
};

const OPEN_MODULES = new Set([
  "attendance",
  "student-information",
  "teacher-timetable",
  "homework",
  "lesson-plan",
  "results",
  "fees",
  "mdm",
]);

const SENSITIVE_LABEL_VALUE =
  /\b(?:aadhaar(?:\s*(?:number|no\.?))?|aadhar(?:\s*(?:number|no\.?))?|password|passcode|parent(?:'s)? mobile|mobile(?: number)?|phone(?: number)?|(?:home|residential)?\s*address|bank(?: account)?(?: details| number)?)\s*(?::|=|\bis\b)\s*[^,;\n]{1,120}/gi;
const EMAIL_PATTERN =
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const AADHAAR_PATTERN = /(?<!\d)(?:\d[\s-]?){11}\d(?!\d)/g;
const MOBILE_PATTERN =
  /(?<!\d)(?:(?:\+?91)[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;
const ROLL_IDENTIFIER_PATTERN =
  /(?:\b(?:roll(?:\s*(?:no|number))?|admission\s*(?:no|number)|student\s*(?:no|number))\s*[:#-]?\s*[a-z0-9-]{1,20}\b|(?:रोल\s*(?:नंबर|क्रमांक)|हजेरी\s*क्रमांक)\s*[:#-]?\s*[a-z0-9-]{1,20})/giu;
const STUDENT_NAME_PATTERNS = [
  /\b((?:student|pupil|learner)\s+(?:named\s+|name\s+is\s+))([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,2})/gi,
  /\b((?:student information|student details|student record|find (?:a )?student|search (?:for )?(?:a )?student)\s+(?:for|of|named|name is|by name)\s*[:,-]?\s*)([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})/giu,
  /([\p{Lu}][\p{L}'.-]*(?:\s+[\p{Lu}][\p{L}'.-]*){0,2})\s+(chi|cha|che|ki|ka|ke)\s+(mahiti|jankari|information|details|info)\b/giu,
  /\b((?:विद्यार्थ्याचे\s+नाव|विद्यार्थीचे\s+नाव|छात्र(?:ा)?\s+का\s+नाम)\s+)([\u0900-\u097f]+(?:\s+[\u0900-\u097f]+){0,2})/gi,
  /((?:विद्यार्थ्याची\s+माहिती|विद्यार्थ्याचे\s+तपशील|छात्र(?:ा)?\s+की\s+जानकारी)\s+(?:साठी|के\s+लिए)\s+)([\u0900-\u097f]+(?:\s+[\u0900-\u097f]+){0,2})/gi,
  /((?:विद्यार्थ्याचे\s+नाव|विद्यार्थीचे\s+नाव|छात्र(?:ा)?\s+का\s+नाम)\s+)([\u0900-\u097f]+(?:\s+[\u0900-\u097f]+){0,2})/gi,
  /\b((?:find|search for)\s+(?:a\s+)?student\s+)((?!(?:in|from|of|class|division)\b)[\p{L}][\p{L}'.-]*(?:\s+(?!(?:in|from|of|class|division)\b)[\p{L}][\p{L}'.-]*){0,2})/giu,
  /\b((?:is|was|check whether)\s+)([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})(?=\s+(?:present|absent)\b)/giu,
  /\b((?:which|what)\s+class\s+(?:does|is)\s+(?:student\s+)?)([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})(?=\s+(?:belong to|in|study in)\b)/giu,
  /([\u0900-\u097f]+)(?:\s+(आज))?\s+(उपस्थित|अनुपस्थित)/gu,
  /\b(?:mark|set|record)\s+(?:attendance\s+)?(?:for\s+)?([\p{L}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){0,2})\s+(?:as\s+)?(present|absent)\b/giu,
];

function redactSensitiveText(value) {
  return value
    .replace(SENSITIVE_LABEL_VALUE, "[redacted]")
    .replace(ROLL_IDENTIFIER_PATTERN, "student identifier [redacted]")
    .replace(STUDENT_NAME_PATTERNS[0], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[1], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[2], "[student] $2 $3")
    .replace(STUDENT_NAME_PATTERNS[3], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[4], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[5], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[6], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[7], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[8], "$1[redacted]")
    .replace(STUDENT_NAME_PATTERNS[9], "[redacted] $2 $3")
    .replace(STUDENT_NAME_PATTERNS[10], "$1[redacted] $2")
    .replace(EMAIL_PATTERN, "[redacted]")
    .replace(AADHAAR_PATTERN, "[redacted]")
    .replace(MOBILE_PATTERN, "[redacted]");
}

function sanitizeInstruction(value) {
  if (typeof value !== "string") {
    throw new TypeError("An instruction string is required.");
  }
  const instruction = redactSensitiveText(
    value.replace(/[\u0000-\u001f\u007f]/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

  if (!instruction) {
    throw new TypeError("An instruction string is required.");
  }
  if (instruction.length > 500) {
    throw new RangeError("Instruction must be 500 characters or fewer.");
  }
  return instruction;
}

function sanitizeAcademicContext(value) {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Academic context must be an object.");
  }
  const allowedFields = [
    "className",
    "division",
    "academicYear",
    "subject",
  ];
  const unknownFields = Object.keys(value).filter(
    (key) => !allowedFields.includes(key)
  );
  if (unknownFields.length) {
    throw new TypeError("Academic context contains unsupported fields.");
  }
  const context = {};
  allowedFields.forEach((field) => {
    const raw = value[field];
    if (raw === undefined || raw === null || raw === "") return;
    if (typeof raw !== "string" || raw.length > 80) {
      throw new TypeError(`Academic context field ${field} is invalid.`);
    }
    const sanitized = redactSensitiveText(
      raw.replace(/[\u0000-\u001f\u007f]/g, " ")
    )
      .replace(/\s+/g, " ")
      .trim();
    if (sanitized) context[field] = sanitized;
  });
  return context;
}

function buildVoiceIntentPrompt(
  instruction,
  academicContext = {},
  currentDate = ""
) {
  const dateContext = currentDate
    ? `Server date in Asia/Kolkata: ${currentDate}.`
    : "";
  return [
    "Classify a school teacher's brief command into exactly one allowed intent.",
    "Supported intents: OPEN_MODULE, GET_ATTENDANCE_SUMMARY, GET_STUDENT_INFORMATION, GET_TEACHER_TIMETABLE, PREPARE_ATTENDANCE_DRAFT, PREPARE_HOMEWORK_DRAFT, PREPARE_LESSON_PLAN_DRAFT.",
    "Commands may be in Marathi, Hindi, or English.",
    "Return only JSON with keys: intent, arguments, clarificationNeeded, missingFields.",
    "Never return SQL, code, tool calls, student names/identifiers, or private data.",
    "Never infer facts that are not in the command or academic context.",
    "OPEN_MODULE arguments.module must be one of: attendance, student-information, teacher-timetable, homework, lesson-plan, results, fees, mdm.",
    "For read intents, return the applicable className, division, academicYear, subject, range, and weekday fields. range must be 'today', 'tomorrow', 'week', or 'next_period' only when relevant. For a requested day of the week, return weekday as one of Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, or Saturday. For student lookup, do not return a studentName; the server will extract any search name privately from the original command.",
    "Student information may list only the requested assigned class and division. Attendance and timetable requests must not invent dates or class details.",
    "For PREPARE_ATTENDANCE_DRAFT, return date as YYYY-MM-DD and status as present or absent only; the target student identity is intentionally redacted and must never be returned.",
    "For PREPARE_HOMEWORK_DRAFT, return title, description, and dueDate (YYYY-MM-DD) exactly as requested. For PREPARE_LESSON_PLAN_DRAFT, return topic, objectives, activities, and lessonDate (YYYY-MM-DD).",
    "Never infer missing write fields. If a date, status, title, description, topic, objective, or activity is unclear, request clarification by setting clarificationNeeded=true and naming the missing fields.",
    "If required context is ambiguous, set clarificationNeeded=true and list missing field names; do not guess.",
    dateContext,
    `Instruction: ${instruction}`,
    `Academic context: ${JSON.stringify(academicContext)}`,
  ].join("\n");
}

function validateVoiceIntent(value) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).some(
      (key) =>
        !["intent", "arguments", "clarificationNeeded", "missingFields"].includes(
          key
        )
    )
  ) {
    throw new TypeError("Gemini returned an invalid structured response.");
  }
  const { intent, arguments: args, clarificationNeeded, missingFields } = value;
  if (typeof intent !== "string" || !SUPPORTED_INTENTS.has(intent)) {
    throw new TypeError("Gemini returned an unsupported intent.");
  }
  if (!args || typeof args !== "object" || Array.isArray(args)) {
    throw new TypeError("Gemini returned invalid intent arguments.");
  }
  const allowedArguments = INTENT_ARGUMENTS[intent];
  if (Object.keys(args).some((key) => !allowedArguments.includes(key))) {
    throw new TypeError("Gemini returned unsupported intent arguments.");
  }

  const normalizedArguments = {};
  Object.entries(args).forEach(([key, raw]) => {
    const maxLength = {
      description: 2000,
      objectives: 1500,
      activities: 1500,
      title: 120,
      topic: 160,
    }[key] || 80;
    if (typeof raw !== "string" || raw.length > maxLength) {
      throw new TypeError(`Gemini returned an invalid ${key} argument.`);
    }
    const argument = raw.trim();
    if (!argument) return;
    if (key === "academicYear" && !/^\d{4}-\d{4}$/.test(argument)) {
      throw new TypeError("Gemini returned an invalid academic year.");
    }
    if (
      key === "range" &&
      !(intent === "GET_ATTENDANCE_SUMMARY"
        ? ["today", "week"]
        : ["today", "tomorrow", "next_period"]
      ).includes(argument.toLowerCase())
    ) {
      throw new TypeError("Gemini returned an invalid date range.");
    }
    if (key === "weekday") {
      const weekday = ENGLISH_WEEKDAYS.find(
        (day) => day.toLowerCase() === argument.toLowerCase()
      );
      if (!weekday) {
        throw new TypeError("Gemini returned an invalid weekday.");
      }
      normalizedArguments[key] = weekday;
      return;
    }
    if (key === "module" && !OPEN_MODULES.has(argument)) {
      throw new TypeError("Gemini returned an unsupported module.");
    }
    if (key === "status") {
      const status = argument.toLowerCase();
      if (!["present", "absent"].includes(status)) {
        throw new TypeError("Gemini returned an invalid attendance status.");
      }
      normalizedArguments[key] = status;
      return;
    }
    normalizedArguments[key] =
      key === "range" ? argument.toLowerCase() : argument;
  });

  if (
    intent === "GET_TEACHER_TIMETABLE" &&
    normalizedArguments.weekday &&
    normalizedArguments.range === "next_period"
  ) {
    throw new TypeError("Gemini returned conflicting timetable date arguments.");
  }

  if (
    intent === "OPEN_MODULE" &&
    typeof normalizedArguments.module !== "string"
  ) {
    throw new TypeError("Gemini did not identify an allowed module.");
  }
  if (typeof clarificationNeeded !== "boolean" || !Array.isArray(missingFields)) {
    throw new TypeError("Gemini returned invalid clarification fields.");
  }
  const validMissingFields = allowedArguments.filter((field) =>
    missingFields.includes(field)
  );
  if (
    validMissingFields.length !== missingFields.length ||
    missingFields.some((field) => typeof field !== "string") ||
    (!clarificationNeeded && missingFields.length > 0)
  ) {
    throw new TypeError("Gemini returned invalid missing fields.");
  }

  return {
    intent,
    arguments: normalizedArguments,
    clarificationNeeded,
    missingFields: validMissingFields,
  };
}

const ENGLISH_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

module.exports = {
  ENGLISH_WEEKDAYS,
  INTENT_ARGUMENTS,
  OPEN_MODULES,
  SUPPORTED_INTENTS,
  buildVoiceIntentPrompt,
  sanitizeAcademicContext,
  sanitizeInstruction,
  validateVoiceIntent,
};
