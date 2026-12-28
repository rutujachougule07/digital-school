const {
  executeVoiceRead,
  extractStudentRollNumber,
  extractStudentSearchName,
  readAttendanceSummary,
  readStudentInformation,
  readTeacherTimetable,
} = require("../../api/_lib/voiceReadServices");

const SCHOOL = "27250100101";
const CLASS_NAME = "Class V";
const DIVISION = "A";
const TEACHER = { name: "Teacher One", role: "teacher" };
const ASSIGNMENTS = [
  {
    academicYear: "2025-2026",
    className: CLASS_NAME,
    division: DIVISION,
    subject: "Mathematics",
  },
];
const NOW = new Date("2026-03-16T04:30:00.000Z");

const students = {
  "Class V-A-1": {
    srNo: "1",
    currentClass: CLASS_NAME,
    division: DIVISION,
    stdName: "Ravi",
    stdFather: "Kumar",
    stdSurname: "Patil",
    rollNo: "1",
    stdAdharNo: "111122223333",
    address: "private address",
    bankAccount: "private bank data",
  },
  "Class V-A-2": {
    srNo: "2",
    currentClass: CLASS_NAME,
    division: DIVISION,
    stdName: "Ravi",
    stdFather: "Kumar",
    stdSurname: "Patil",
    rollNo: "2",
    isActive: true,
    stdAdharNo: "444455556666",
  },
  "Class V-B-3": {
    srNo: "3",
    currentClass: CLASS_NAME,
    division: "B",
    stdName: "Other",
    stdFather: "Student",
  },
  "Class VI-A-4": {
    srNo: "4",
    currentClass: "Class VI",
    division: DIVISION,
    stdName: "Outside",
  },
};

function makeDatabase(values = {}) {
  const reads = [];
  const database = {
    ref(path) {
      return {
        orderByChild(field) {
          return {
            equalTo(value) {
              return {
                async get() {
                  reads.push(path);
                  if (values.error) throw values.error;
                  if (field !== "currentClass") {
                    throw new Error("Unexpected query field");
                  }
                  const filtered = Object.fromEntries(
                    Object.entries(values.students || {}).filter(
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
        async get() {
          reads.push(path);
          if (values.error) throw values.error;
          const value = values.records?.[path];
          return {
            exists: () => value !== undefined,
            val: () => value,
          };
        },
      };
    },
  };
  return { database, reads };
}

function attendancePath(studentKey, date = "2026/Mar/16") {
  return `schoolRegister/${SCHOOL}/Attendance/${studentKey}/Presenty/${date}`;
}

describe("secure Voice AI school read services", () => {
  it("reads actual attendance statuses only for the assigned class and date", async () => {
    const { database, reads } = makeDatabase({
      students,
      records: {
        [attendancePath("1")]: { present: "present", remark: "not returned" },
        [attendancePath("2")]: { present: "absent" },
      },
    });

    const result = await readAttendanceSummary({
      database,
      udiseNumber: SCHOOL,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "today",
      },
      now: NOW,
    });

    expect(result.available).toBe(true);
    expect(result.days[0].counts).toMatchObject({ present: 1, absent: 1 });
    expect(result.days[0].unmarked).toBe(0);
    expect(reads.every((path) => path.startsWith(`schoolRegister/${SCHOOL}/`))).toBe(true);
    expect(reads).not.toContain(
      `schoolRegister/another-school/Attendance/1/Presenty/2026/Mar/16`
    );
  });

  it("reports unavailable attendance without treating unmarked students as present", async () => {
    const { database } = makeDatabase({ students, records: {} });
    const result = await readAttendanceSummary({
      database,
      udiseNumber: SCHOOL,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "today",
      },
      now: NOW,
    });

    expect(result.available).toBe(false);
    expect(result.reason).toMatch(/unavailable/i);
  });

  it("keeps attendance reads within the assigned academic year", async () => {
    const { database, reads } = makeDatabase({ students, records: {} });
    const result = await readAttendanceSummary({
      database,
      udiseNumber: SCHOOL,
      args: {
        academicYear: "2026-2027",
        className: CLASS_NAME,
        division: DIVISION,
        range: "today",
      },
      now: NOW,
    });

    expect(result.available).toBe(false);
    expect(result.reason).toMatch(/outside the assigned academic year/i);
    expect(reads).toHaveLength(0);
  });

  it("summarizes the current academic week's individual attendance statuses", async () => {
    const weekStart = new Date("2026-03-18T04:30:00.000Z");
    const { database } = makeDatabase({
      students,
      records: {
        [attendancePath("1", "2026/Mar/16")]: { present: "present" },
        [attendancePath("2", "2026/Mar/16")]: { present: "late" },
        [attendancePath("1", "2026/Mar/17")]: { present: "half_day" },
        [attendancePath("2", "2026/Mar/17")]: { present: "leave" },
        [attendancePath("1", "2026/Mar/18")]: { present: "absent" },
      },
    });
    const result = await readAttendanceSummary({
      database,
      udiseNumber: SCHOOL,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "week",
      },
      now: weekStart,
    });

    expect(result.days).toHaveLength(3);
    expect(result.totals).toMatchObject({
      present: 1,
      absent: 1,
      late: 1,
      half_day: 1,
      leave: 1,
    });
  });

  it("finds a named student's attendance only across assigned class divisions", async () => {
    const assignedClassVi = {
      academicYear: "2025-2026",
      className: "Class VI",
      division: "A",
      subject: "Mathematics",
    };
    const { database, reads } = makeDatabase({
      students,
      records: {
        [attendancePath("4")]: { present: "present" },
      },
    });
    const result = await readAttendanceSummary({
      database,
      udiseNumber: SCHOOL,
      args: { academicYear: "2025-2026" },
      instruction: "Is Outside present today?",
      assignments: [...ASSIGNMENTS, assignedClassVi],
      now: NOW,
    });

    expect(result).toMatchObject({
      available: true,
      type: "student",
      student: {
        name: "Outside",
        className: "Class VI",
        division: "A",
      },
      days: [{ counts: { present: 1 } }],
    });
    expect(reads).toContain(
      `schoolRegister/${SCHOOL}/Attendance/4/Presenty/2026/Mar/16`
    );
    expect(reads).not.toContain(
      `schoolRegister/${SCHOOL}/Attendance/3/Presenty/2026/Mar/16`
    );
  });

  it("returns only minimal assigned-student fields and supports name lookup", async () => {
    const { database } = makeDatabase({ students });
    const result = await readStudentInformation({
      database,
      udiseNumber: SCHOOL,
      args: { className: CLASS_NAME, division: DIVISION },
      instruction: "Show student information for Ravi",
    });

    expect(result.type).toBe("ambiguous");
    expect(result.students).toHaveLength(2);
    expect(JSON.stringify(result)).not.toMatch(/Aadhaar|address|bank|111122223333/i);
    expect(extractStudentSearchName("Find student by name: Ravi Patil")).toBe(
      "Ravi Patil"
    );
    expect(extractStudentSearchName("Ravi chi information dakhva")).toBe("Ravi");
    expect(extractStudentSearchName("Show student information for Ravi")).toBe(
      "Ravi"
    );
    expect(extractStudentSearchName("Find student Rahul")).toBe("Rahul");
    expect(extractStudentSearchName("Is Rahul present today?")).toBe("Rahul");
    expect(extractStudentRollNumber("Show student information for roll number 2")).toBe(
      "2"
    );
    expect(extractStudentRollNumber("हजेरी क्रमांक 2 ची माहिती द्या")).toBe("2");
    const rollResult = await readStudentInformation({
      database,
      udiseNumber: SCHOOL,
      args: { className: CLASS_NAME, division: DIVISION },
      instruction: "Show student information for roll number 2",
    });
    expect(rollResult.type).toBe("student");
    expect(rollResult.students[0].rollNo).toBe("2");
  });

  it("returns assigned-class student list without reading another division or class", async () => {
    const { database } = makeDatabase({ students });
    const result = await readStudentInformation({
      database,
      udiseNumber: SCHOOL,
      args: { className: CLASS_NAME, division: DIVISION },
      instruction: "Show the class list",
    });

    expect(result.type).toBe("list");
    expect(result.students).toHaveLength(2);
    expect(result.students.every((student) => student.division === DIVISION)).toBe(true);
    expect(result.students.some((student) => student.name === "Outside")).toBe(false);
  });

  it("searches only the Teacher's assigned class/division pairs", async () => {
    const assignedClassVi = {
      academicYear: "2025-2026",
      className: "Class VI",
      division: "A",
      subject: "Mathematics",
    };
    const { database } = makeDatabase({ students });
    const found = await readStudentInformation({
      database,
      udiseNumber: SCHOOL,
      args: { academicYear: "2025-2026" },
      instruction: "Find student Outside",
      assignments: [...ASSIGNMENTS, assignedClassVi],
    });
    const denied = await readStudentInformation({
      database,
      udiseNumber: SCHOOL,
      args: { academicYear: "2025-2026" },
      instruction: "Find student Other",
      assignments: [...ASSIGNMENTS, assignedClassVi],
    });

    expect(found).toMatchObject({
      type: "student",
      students: [
        {
          name: "Outside",
          className: "Class VI",
          division: "A",
        },
      ],
    });
    expect(denied).toMatchObject({ type: "not_found", students: [] });
  });

  it("reads the authenticated teacher's assigned timetable only", async () => {
    const path = `schoolRegister/${SCHOOL}/periodAssign/${CLASS_NAME}/${DIVISION}/Teacher One/Monday`;
    const schoolDataPath = `schoolRegister/${SCHOOL}/schoolData`;
    const { database, reads } = makeDatabase({
      records: {
        [schoolDataPath]: "icse",
        [path]: {
          "1": {
            subject: "Mathematics",
            startTime: "09:00",
            endTime: "09:45",
            teacher: "Teacher One",
          },
          "2": {
            subject: "Science",
            startTime: "10:00",
            endTime: "10:45",
          },
        },
      },
    });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "today",
      },
      assignments: ASSIGNMENTS,
      now: NOW,
    });

    expect(result.available).toBe(true);
    expect(result.periods).toEqual([
      expect.objectContaining({ subject: "Mathematics", period: "1" }),
    ]);
    expect(reads).toEqual([schoolDataPath, path]);
  });

  it("reads an explicitly requested weekday using the existing timetable path", async () => {
    const schoolDataPath = `schoolRegister/${SCHOOL}/schoolData`;
    const mondayPath = `schoolRegister/${SCHOOL}/periodAssign/${CLASS_NAME}/${DIVISION}/Teacher One/Monday`;
    const { database, reads } = makeDatabase({
      records: {
        [schoolDataPath]: "icse",
        [mondayPath]: {
          "1": {
            subject: "Mathematics",
            startTime: "09:00",
            endTime: "09:45",
          },
        },
      },
    });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        weekday: "Monday",
      },
      assignments: ASSIGNMENTS,
      now: NOW,
    });

    expect(result).toMatchObject({
      available: true,
      range: "weekday",
      weekday: "Monday",
      periods: [expect.objectContaining({ subject: "Mathematics" })],
    });
    expect(reads).toEqual([schoolDataPath, mondayPath]);
  });

  it("uses the established dash division key for non-ICSE/CBSE timetables", async () => {
    const schoolDataPath = `schoolRegister/${SCHOOL}/schoolData`;
    const path = `schoolRegister/${SCHOOL}/periodAssign/${CLASS_NAME}/-/Teacher One/Monday`;
    const { database, reads } = makeDatabase({
      records: {
        [schoolDataPath]: "state-board",
        [path]: {
          "1": {
            subject: "Mathematics",
            startTime: "09:00",
            endTime: "09:45",
          },
        },
      },
    });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "today",
      },
      assignments: ASSIGNMENTS,
      now: NOW,
    });

    expect(result.periods).toEqual([
      expect.objectContaining({ subject: "Mathematics", division: "-" }),
    ]);
    expect(reads).toEqual([schoolDataPath, path]);
  });

  it("returns only a strictly upcoming timetable period with a recorded start time", async () => {
    const schoolDataPath = `schoolRegister/${SCHOOL}/schoolData`;
    const path = `schoolRegister/${SCHOOL}/periodAssign/${CLASS_NAME}/${DIVISION}/Teacher One/Monday`;
    const timetableAssignments = [
      ...ASSIGNMENTS,
      ...["Past", "Starting now", "Unscheduled"].map((subject) => ({
        ...ASSIGNMENTS[0],
        subject,
      })),
    ];
    const { database } = makeDatabase({
      records: {
        [schoolDataPath]: "icse",
        [path]: {
          "1": { subject: "Past", startTime: "09:00" },
          "2": { subject: "Starting now", startTime: "10:00" },
          "3": { subject: "Mathematics", startTime: "10:30", endTime: "11:15" },
          "4": { subject: "Unscheduled", endTime: "12:00" },
        },
      },
    });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "next_period",
      },
      assignments: timetableAssignments,
      now: NOW,
    });

    expect(result).toMatchObject({
      available: true,
      range: "next_period",
      weekday: "Monday",
      periods: [
        expect.objectContaining({
          period: "3",
          subject: "Mathematics",
          startTime: "10:30",
        }),
      ],
    });
  });

  it("does not infer a next lecture when no future start time is recorded", async () => {
    const schoolDataPath = `schoolRegister/${SCHOOL}/schoolData`;
    const path = `schoolRegister/${SCHOOL}/periodAssign/${CLASS_NAME}/${DIVISION}/Teacher One/Monday`;
    const { database } = makeDatabase({
      records: {
        [schoolDataPath]: "icse",
        [path]: {
          "1": { subject: "Past", startTime: "09:00" },
          "2": { subject: "Unscheduled" },
        },
      },
    });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: CLASS_NAME,
        division: DIVISION,
        range: "next_period",
      },
      assignments: [
        ...ASSIGNMENTS,
        { ...ASSIGNMENTS[0], subject: "Past" },
        { ...ASSIGNMENTS[0], subject: "Unscheduled" },
      ],
      now: NOW,
    });

    expect(result).toMatchObject({
      available: true,
      range: "next_period",
      weekday: "Monday",
      periods: [],
      message: expect.stringMatching(/no upcoming period/i),
    });
  });

  it("rejects unassigned timetable filters and propagates database read errors", async () => {
    const { database } = makeDatabase({ records: {} });
    const result = await readTeacherTimetable({
      database,
      udiseNumber: SCHOOL,
      userRecord: TEACHER,
      args: {
        academicYear: "2025-2026",
        className: "Class VI",
        division: DIVISION,
      },
      assignments: ASSIGNMENTS,
      now: NOW,
    });
    expect(result.available).toBe(false);

    const failingDatabase = makeDatabase({
      students,
      error: new Error("database unavailable"),
    }).database;
    await expect(
      readStudentInformation({
        database: failingDatabase,
        udiseNumber: SCHOOL,
        args: { className: CLASS_NAME, division: DIVISION },
        instruction: "Show my class list",
      })
    ).rejects.toThrow("database unavailable");
  });

  it("executes only the three approved read intents", async () => {
    const { database } = makeDatabase({ students });
    await expect(
      executeVoiceRead({
        database,
        udiseNumber: SCHOOL,
        userRecord: TEACHER,
        intentResult: {
          intent: "PREPARE_HOMEWORK_DRAFT",
          arguments: {},
        },
        assignments: ASSIGNMENTS,
      })
    ).rejects.toThrow(/read-only/i);
  });
});
