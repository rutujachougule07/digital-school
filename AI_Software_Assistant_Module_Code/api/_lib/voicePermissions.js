const MODULES = {
  attendance: {
    route: "/attendance-dashboard",
    permissionRoutes: ["/presentysheet", "/presentyreport"],
  },
  "student-information": {
    route: "/stdpersonaldata",
    permissionRoutes: ["/stdpersonaldata"],
  },
  "teacher-timetable": {
    route: "/timetable-dashboard",
    permissionRoutes: [
      "/addsubject",
      "/principleform",
      "/teachertimetable",
      "/timetableform",
      "/timetableform1",
      "/weekdayform",
    ],
  },
  homework: {
    route: "/homework",
    permissionRoutes: ["/homework"],
    teacherSidebarFallback: true,
  },
  "lesson-plan": {
    route: "/teaching-diary",
    permissionRoutes: ["/teaching-diary"],
    teacherSidebarFallback: true,
  },
  results: {
    route: "/progresssheet",
    permissionRoutes: [
      "/gunaneendani",
      "/progresssheet",
      "/subjectwise",
      "/collectout",
      "/gradewise",
      "/dailyregister",
      "/boardresult",
      "/resultssc",
      "/resulthsc",
    ],
    lockedModule: "Result",
  },
  fees: {
    route: "/atm1",
    permissionRoutes: ["/atm1", "/pavati"],
    lockedModule: "Fee",
  },
  mdm: {
    route: "/dainandin",
    permissionRoutes: [
      "/dainandin",
      "/sadhyachasatha",
      "/aavaksatha",
      "/menu",
      "/magani",
      "/praman",
      "/eggandbananareport",
      "/chavreport",
      "/bmireport",
      "/certificate",
    ],
    lockedModule: "MDM",
  },
};

const INTENT_MODULES = {
  GET_ATTENDANCE_SUMMARY: "attendance",
  GET_STUDENT_INFORMATION: "student-information",
  GET_TEACHER_TIMETABLE: "teacher-timetable",
  PREPARE_ATTENDANCE_DRAFT: "attendance",
  PREPARE_HOMEWORK_DRAFT: "homework",
  PREPARE_LESSON_PLAN_DRAFT: "lesson-plan",
};

const CLASS_SCOPED_INTENTS = new Set([
  "GET_ATTENDANCE_SUMMARY",
  "GET_STUDENT_INFORMATION",
  "GET_TEACHER_TIMETABLE",
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);

const WRITE_INTENTS = new Set([
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);

function normalizeRoute(value) {
  if (typeof value !== "string") return "";
  let pathname;
  try {
    pathname = new URL(value, "https://school.invalid").pathname;
  } catch {
    return "";
  }
  const normalized = pathname
    .replace(/\/+/g, "/")
    .replace(/\/+$/, "")
    .toLowerCase();
  return normalized || "/";
}

function normalizeComparison(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function isTeacherRecord(userRecord) {
  return normalizeComparison(userRecord?.role) === "teacher";
}

function isAdminRecord(userRecord) {
  return normalizeComparison(userRecord?.role) === "admin";
}

function isModuleLocked(schoolRecord, moduleName) {
  const modules = [
    schoolRecord?.lockedModule,
    schoolRecord?.lockedModules,
  ].filter((value) => value && typeof value === "object");
  return modules.some((moduleRecord) => {
    const key = Object.keys(moduleRecord).find(
      (candidate) => normalizeComparison(candidate) === normalizeComparison(moduleName)
    );
    if (!key) return false;
    const status = moduleRecord[key];
    return (
      status === true ||
      normalizeComparison(status) === "locked"
    );
  });
}

function getAssignmentRows(assignedClass) {
  if (!assignedClass || typeof assignedClass !== "object" || Array.isArray(assignedClass)) {
    return [];
  }
  const rows = [];
  Object.entries(assignedClass).forEach(([academicYear, classes]) => {
    if (!classes || typeof classes !== "object" || Array.isArray(classes)) return;
    Object.entries(classes).forEach(([className, classData]) => {
      const divisions = classData?.division;
      if (!divisions || typeof divisions !== "object" || Array.isArray(divisions)) {
        return;
      }
      Object.entries(divisions).forEach(([division, subjects]) => {
        if (!subjects || typeof subjects !== "object" || Array.isArray(subjects)) {
          return;
        }
        Object.values(subjects).forEach((subject) => {
          if (typeof subject !== "string" || !subject.trim()) return;
          rows.push({
            academicYear: String(academicYear).trim(),
            className: String(className).trim(),
            division: String(division).trim(),
            subject: subject.trim(),
          });
        });
      });
    });
  });
  return rows;
}

function checkSelectedPageAccess(userRecord, module) {
  const selectedPages = userRecord?.selectedPages;
  if (!Array.isArray(selectedPages)) {
    return {
      ok: false,
      code: "PAGE_PERMISSION_DENIED",
      error: "No authoritative page permissions are configured for this teacher.",
    };
  }
  const selectedRoutes = new Set(
    selectedPages
      .filter((page) => typeof page === "string")
      .map(normalizeRoute)
      .filter(Boolean)
  );
  const hasSelectedPage = module.permissionRoutes.some((route) =>
    selectedRoutes.has(normalizeRoute(route))
  );
  const sidebarFallback =
    module.teacherSidebarFallback && isTeacherRecord(userRecord);
  if (!hasSelectedPage && !sidebarFallback) {
    return {
      ok: false,
      code: "PAGE_PERMISSION_DENIED",
      error: "The teacher does not have permission for this application route.",
    };
  }
  return { ok: true };
}

function getRequiredDimensions(intent, { studentLookup = false } = {}) {
  if (
    studentLookup &&
    (intent === "GET_STUDENT_INFORMATION" ||
      intent === "GET_ATTENDANCE_SUMMARY")
  ) {
    return ["academicYear"];
  }
  if (intent === "GET_TEACHER_TIMETABLE") {
    return ["academicYear"];
  }
  const dimensions = ["academicYear", "className"];
  if (
    intent === "GET_ATTENDANCE_SUMMARY" ||
    intent === "GET_STUDENT_INFORMATION" ||
    intent === "PREPARE_ATTENDANCE_DRAFT" ||
    intent === "PREPARE_HOMEWORK_DRAFT" ||
    intent === "PREPARE_LESSON_PLAN_DRAFT"
  ) {
    dimensions.push("division");
  }
  if (
    intent === "PREPARE_HOMEWORK_DRAFT" ||
    intent === "PREPARE_LESSON_PLAN_DRAFT"
  ) {
    dimensions.push("subject");
  }
  return dimensions;
}

function authorizeClassContext(
  intent,
  args,
  userRecord,
  { studentLookup = false } = {}
) {
  const assignments = getAssignmentRows(userRecord?.assignedclass);
  if (!assignments.length) {
    return {
      ok: false,
      code: "NO_ASSIGNED_CLASS",
      error: "No class, division, subject, and academic-year assignments are configured for this teacher.",
    };
  }
  let candidates = assignments;
  ["academicYear", "className", "division", "subject"].forEach((field) => {
    if (args[field]) {
      const expected = normalizeComparison(args[field]);
      candidates = candidates.filter(
        (assignment) => normalizeComparison(assignment[field]) === expected
      );
    }
  });
  if (!candidates.length) {
    return {
      ok: false,
      code: "ASSIGNMENT_DENIED",
      error: "The requested class, division, subject, or academic year is not assigned to this teacher.",
    };
  }

  const requiredDimensions = getRequiredDimensions(intent, { studentLookup });
  const resolvedArguments = { ...args };
  const missingFields = [];
  requiredDimensions.forEach((field) => {
    if (resolvedArguments[field]) return;
    const values = Array.from(
      new Set(candidates.map((assignment) => assignment[field]))
    );
    if (values.length === 1) {
      resolvedArguments[field] = values[0];
    } else {
      missingFields.push(field);
    }
  });
  return {
    ok: true,
    arguments: resolvedArguments,
    clarificationNeeded: missingFields.length > 0,
    missingFields,
  };
}

function authorizeVoiceIntent(
  intentResult,
  userRecord,
  schoolRecord,
  options = {}
) {
  const isAdmin = isAdminRecord(userRecord);
  if (!isTeacherRecord(userRecord) && !isAdmin) {
    return {
      ok: false,
      code: "ASSISTANT_ROLE_REQUIRED",
      error: "Only an authenticated Teacher or Admin can use this endpoint.",
    };
  }
  const moduleName =
    intentResult.intent === "OPEN_MODULE"
      ? intentResult.arguments.module
      : INTENT_MODULES[intentResult.intent];
  const module = MODULES[moduleName];
  if (!module) {
    return {
      ok: false,
      code: "UNSUPPORTED_MODULE",
      error: "The requested module is not supported.",
    };
  }

  const pageAccess = checkSelectedPageAccess(userRecord, module);
  if (!isAdmin && !pageAccess.ok) return pageAccess;

  if (
    module.lockedModule &&
    isModuleLocked(schoolRecord, module.lockedModule)
  ) {
    return {
      ok: false,
      code: "MODULE_LOCKED",
      error: "The requested school module is locked.",
    };
  }

  if (!isAdmin && WRITE_INTENTS.has(intentResult.intent) && userRecord.editable !== true) {
    return {
      ok: false,
      code: "EDIT_PERMISSION_REQUIRED",
      error: "This teacher does not have permission to prepare write drafts.",
    };
  }

  let result = {
    ok: true,
    intent: intentResult.intent,
    arguments: intentResult.arguments,
    clarificationNeeded: intentResult.clarificationNeeded,
    missingFields: intentResult.missingFields,
    route: module.route,
  };
  if (CLASS_SCOPED_INTENTS.has(intentResult.intent)) {
    const classAccess = authorizeClassContext(
      intentResult.intent,
      intentResult.arguments,
      userRecord,
      options
    );
    if (!classAccess.ok) return classAccess;
    const missingFields = Array.from(
      new Set([
        ...intentResult.missingFields.filter(
          (field) => !classAccess.arguments[field]
        ),
        ...classAccess.missingFields,
      ])
    );
    result = {
      ...result,
      arguments: classAccess.arguments,
      clarificationNeeded: missingFields.length > 0,
      missingFields,
    };
  }
  return result;
}

module.exports = {
  MODULES,
  authorizeVoiceIntent,
  checkSelectedPageAccess,
  getAssignmentRows,
  isModuleLocked,
  isTeacherRecord,
  normalizeRoute,
};
