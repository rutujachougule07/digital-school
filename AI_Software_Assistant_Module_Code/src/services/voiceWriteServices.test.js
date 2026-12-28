const {
  confirmVoiceWrite,
  getSigningKey,
  getTodayIsoDate,
  issueConfirmationToken,
  missingWriteFields,
  prepareVoiceWrite,
} = require("../../api/_lib/voiceWriteServices");

const SCHOOL = "27250100101";
const MOBILE = "9876543210";
const ACADEMIC_YEAR = "2025-2026";
const CLASS_NAME = "Class V";
const DIVISION = "A";
const NOW = new Date("2026-03-16T04:30:00.000Z");
const TODAY = getTodayIsoDate(NOW);
const SIGNING_KEY = getSigningKey("test-only-firebase-private-key");
const ASSIGNMENTS = {
  [ACADEMIC_YEAR]: {
    [CLASS_NAME]: {
      division: { [DIVISION]: { "1": "Mathematics" } },
    },
  },
};

function createTeacherRecord(overrides = {}) {
  return {
    role: "teacher",
    name: "Teacher One",
    mobileNumber: MOBILE,
    editable: true,
    selectedPages: ["/PresentySheet", "/homework", "/teaching-diary"],
    assignedclass: ASSIGNMENTS,
    ...overrides,
  };
}

function createTeacherContext(overrides = {}) {
  return {
    uid: "teacher-uid",
    udiseNumber: SCHOOL,
    userRecord: createTeacherRecord(),
    schoolRecord: { userStatus: "active", lockedModule: {} },
    ...overrides,
  };
}

function createDatabase({ updateError, initialValues = {} } = {}) {
  const values = new Map(Object.entries(initialValues));
  const writes = [];
  const database = {
    ref(path) {
      return {
        orderByChild(field) {
          return {
            equalTo(value) {
              return {
                async get() {
                  if (path !== `schoolRegister/${SCHOOL}/studentData` || field !== "currentClass") {
                    throw new Error("Unexpected roster query.");
                  }
                  const filtered = Object.fromEntries(
                    Object.entries(values.get(path) || {}).filter(
                      ([, student]) => student.currentClass === value
                    )
                  );
                  return {
                    exists: () => Object.keys(filtered).length > 0,
                    val: () => filtered,
                  };
                },
              };
            },
          };
        },
        async transaction(update) {
          writes.push({ method: "transaction", path });
          const current = values.has(path) ? values.get(path) : null;
          const next = update(current);
          if (next === undefined) {
            return { committed: false, snapshot: { val: () => current } };
          }
          values.set(path, next);
          return { committed: true, snapshot: { val: () => next } };
        },
        async update(updates) {
          writes.push({ method: "update", path, updates });
          if (updateError) throw updateError;
          Object.entries(updates).forEach(([childPath, value]) => {
            values.set(`${path}/${childPath}`, value);
          });
        },
      };
    },
  };
  values.set(`schoolRegister/${SCHOOL}/studentData`, {
    "Class V-A-1": {
      srNo: "1",
      currentClass: CLASS_NAME,
      division: DIVISION,
      stdName: "Ravi",
      stdFather: "Kumar",
      stdSurname: "Patil",
      rollNo: "1",
      isActive: true,
    },
    "Class V-A-2": {
      srNo: "2",
      currentClass: CLASS_NAME,
      division: DIVISION,
      stdName: "Sita",
      stdFather: "Mohan",
      stdSurname: "Desai",
      rollNo: "2",
      isActive: true,
    },
  });
  return { database, writes, values };
}

function getArguments(intent) {
  const base = {
    academicYear: ACADEMIC_YEAR,
    className: CLASS_NAME,
    division: DIVISION,
    subject: "Mathematics",
  };
  if (intent === "PREPARE_ATTENDANCE_DRAFT") {
    return { ...base, date: TODAY, status: "absent" };
  }
  if (intent === "PREPARE_HOMEWORK_DRAFT") {
    return {
      ...base,
      title: "Fractions",
      description: "Complete exercises 1 to 5.",
      dueDate: "2026-03-20",
    };
  }
  return {
    ...base,
    topic: "Fractions",
    objectives: "Compare fractions using common denominators.",
    activities: "Model examples, then solve in pairs.",
    lessonDate: "2026-03-20",
  };
}

async function prepare(intent, database, overrides = {}) {
  const args = getArguments(intent);
  return prepareVoiceWrite({
    database,
    udiseNumber: SCHOOL,
    uid: "teacher-uid",
    userRecord: createTeacherRecord(),
    intentResult: { intent, arguments: args },
    instruction:
      intent === "PREPARE_ATTENDANCE_DRAFT"
        ? "Mark roll number 1 absent today for Class V A."
        : "Create the requested record for Class V A.",
    arguments: args,
    signingKey: SIGNING_KEY,
    now: NOW,
    ...overrides,
  });
}

describe("confirmation-gated Voice AI write services", () => {
  it("prepares a complete attendance preview without writing before confirmation", async () => {
    const { database, writes } = createDatabase();
    const preview = await prepare("PREPARE_ATTENDANCE_DRAFT", database);

    expect(preview).toMatchObject({
      clarificationNeeded: false,
      preview: {
        type: "attendance",
        className: CLASS_NAME,
        division: DIVISION,
        date: TODAY,
        status: "absent",
        student: { name: "Ravi Kumar Patil", rollNo: "1" },
      },
    });
    expect(preview.confirmationToken).toEqual(expect.any(String));
    expect(writes).toHaveLength(0);
  });

  it("returns clarification for missing fields and rejects invalid dates", async () => {
    expect(
      missingWriteFields("PREPARE_HOMEWORK_DRAFT", {}, "")
    ).toEqual(["title", "description", "dueDate"]);

    const { database, writes } = createDatabase();
    const invalid = getArguments("PREPARE_ATTENDANCE_DRAFT");
    invalid.date = "2026-02-31";
    await expect(
      prepare("PREPARE_ATTENDANCE_DRAFT", database, {
        intentResult: {
          intent: "PREPARE_ATTENDANCE_DRAFT",
          arguments: invalid,
        },
        arguments: invalid,
      })
    ).rejects.toMatchObject({
      code: "VOICE_WRITE_INVALID",
      message: expect.stringMatching(/valid yyyy-mm-dd/i),
    });
    expect(writes).toHaveLength(0);
  });

  it("rejects modified and expired confirmation tokens before writing", async () => {
    const { database, writes } = createDatabase();
    const preview = await prepare("PREPARE_ATTENDANCE_DRAFT", database);
    const context = createTeacherContext();

    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: context,
        confirmationToken: `${preview.confirmationToken}modified`,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toMatchObject({ code: "INVALID_CONFIRMATION" });

    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: context,
        confirmationToken: preview.confirmationToken,
        signingKey: SIGNING_KEY,
        now: new Date(NOW.getTime() + 6 * 60 * 1000),
      })
    ).rejects.toMatchObject({ code: "CONFIRMATION_EXPIRED" });
    expect(writes).toHaveLength(0);
  });

  it("revalidates teacher, edit permission, and assignment before any confirmation write", async () => {
    const { database, writes } = createDatabase();
    const action = {
      academicYear: ACADEMIC_YEAR,
      className: "Class VI",
      division: DIVISION,
      subject: "Mathematics",
      title: "Fractions",
      description: "Complete exercises.",
      dueDate: "2026-03-20",
      assignedDate: TODAY,
      studentIds: ["1", "2"],
    };
    const args = getArguments("PREPARE_HOMEWORK_DRAFT");
    args.className = "Class VI";
    const token = issueConfirmationToken({
      action: {
        uid: "teacher-uid",
        udiseNumber: SCHOOL,
        intent: "PREPARE_HOMEWORK_DRAFT",
        arguments: args,
        action,
      },
      signingKey: SIGNING_KEY,
      now: NOW,
    }).token;

    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: createTeacherContext({
          userRecord: createTeacherRecord({ editable: false }),
        }),
        confirmationToken: token,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toMatchObject({ code: "EDIT_PERMISSION_REQUIRED" });
    expect(writes).toHaveLength(0);

    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: createTeacherContext(),
        confirmationToken: token,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toMatchObject({ code: "ASSIGNMENT_DENIED" });
    expect(writes).toHaveLength(0);
  });

  it("writes confirmed attendance once and rejects replayed confirmation", async () => {
    const { database, writes, values } = createDatabase();
    const preview = await prepare("PREPARE_ATTENDANCE_DRAFT", database);
    const context = createTeacherContext();

    const result = await confirmVoiceWrite({
      database,
      teacherContext: context,
      confirmationToken: preview.confirmationToken,
      signingKey: SIGNING_KEY,
      now: NOW,
    });

    const attendancePath =
      `schoolRegister/${SCHOOL}/Attendance/1/Presenty/2026/Mar/16`;
    expect(result).toMatchObject({ confirmed: true, type: "PREPARE_ATTENDANCE_DRAFT" });
    expect(values.get(attendancePath)).toMatchObject({
      present: "absent",
      className: CLASS_NAME,
      division: DIVISION,
    });
    expect(writes.filter((write) => write.path === attendancePath)).toHaveLength(1);

    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: context,
        confirmationToken: preview.confirmationToken,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toMatchObject({ code: "CONFIRMATION_REUSED" });
    expect(writes.filter((write) => write.path === attendancePath)).toHaveLength(1);
  });

  it("writes confirmed homework and per-student indexes using the existing RTDB shape", async () => {
    const { database, writes } = createDatabase();
    const preview = await prepare("PREPARE_HOMEWORK_DRAFT", database);
    const result = await confirmVoiceWrite({
      database,
      teacherContext: createTeacherContext(),
      confirmationToken: preview.confirmationToken,
      signingKey: SIGNING_KEY,
      now: NOW,
    });

    expect(result.confirmed).toBe(true);
    const homeworkWrite = writes.find((write) => write.method === "update");
    expect(homeworkWrite.path).toBe(`schoolRegister/${SCHOOL}`);
    expect(homeworkWrite.updates).toMatchObject({
      [`homeworks/${result.recordId}`]: {
        title: "Fractions",
        descriptionText: "Complete exercises 1 to 5.",
        subjectId: "Mathematics",
        assignedStudentIds: ["1", "2"],
        submissionDeadline: "2026-03-20",
        status: "assigned",
      },
      [`studentHomeworks/1/${result.recordId}`]: {
        classId: CLASS_NAME,
        divisionId: DIVISION,
      },
      [`studentHomeworks/2/${result.recordId}`]: {
        classId: CLASS_NAME,
        divisionId: DIVISION,
      },
    });
  });

  it("writes confirmed lesson plans using the existing teachingDiary/plans shape", async () => {
    const { database, writes, values } = createDatabase();
    const preview = await prepare("PREPARE_LESSON_PLAN_DRAFT", database);
    const result = await confirmVoiceWrite({
      database,
      teacherContext: createTeacherContext(),
      confirmationToken: preview.confirmationToken,
      signingKey: SIGNING_KEY,
      now: NOW,
    });

    expect(result.confirmed).toBe(true);
    const planWrite = writes.find(
      (write) => write.method === "transaction" && write.path.includes("/teachingDiary/plans/")
    );
    expect(planWrite.path).toBe(
      `schoolRegister/${SCHOOL}/teachingDiary/plans/${result.recordId}`
    );
    expect(values.get(planWrite.path)).toMatchObject({
      planId: result.recordId,
      plannedDate: "2026-03-20",
      className: CLASS_NAME,
      division: DIVISION,
      subject: "Mathematics",
      chapter: "Fractions",
      topic: "Fractions",
      learningObjectives: "Compare fractions using common denominators.",
      teachingMethod: "Model examples, then solve in pairs.",
      status: "planned",
    });
  });

  it("surfaces database write failures and does not report a saved result", async () => {
    const { database } = createDatabase({
      updateError: new Error("simulated database failure"),
    });
    const preview = await prepare("PREPARE_HOMEWORK_DRAFT", database);
    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: createTeacherContext(),
        confirmationToken: preview.confirmationToken,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toThrow("simulated database failure");
  });

  it("does not allow a duplicate attendance record to be overwritten", async () => {
    const targetPath =
      `schoolRegister/${SCHOOL}/Attendance/1/Presenty/2026/Mar/16`;
    const existing = { present: "present" };
    const { database, writes } = createDatabase({
      initialValues: { [targetPath]: existing },
    });
    const preview = await prepare("PREPARE_ATTENDANCE_DRAFT", database);
    await expect(
      confirmVoiceWrite({
        database,
        teacherContext: createTeacherContext(),
        confirmationToken: preview.confirmationToken,
        signingKey: SIGNING_KEY,
        now: NOW,
      })
    ).rejects.toMatchObject({ code: "ATTENDANCE_ALREADY_RECORDED" });
    expect(writes.find((write) => write.path === targetPath)).toBeDefined();
  });

});
