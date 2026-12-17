import {
  getHpcRecord,
  getHpcRecords,
  getHpcRecordsRequiringClassVerification,
  getHpcStatus,
  getHpcStorageKey,
  getUnambiguousHpcRecords,
  saveHpcRecord,
} from "./hpcService";

const createRecord = (overrides = {}) => ({
  studentKey: "student-1",
  studentName: "Ravi Patil",
  className: "Class I",
  academicYear: "2026-2027",
  ...overrides,
});

describe("HPC class-separated storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps students with the same ID separate across classes", () => {
    saveHpcRecord("school-1", createRecord({ className: "Class I" }));
    saveHpcRecord(
      "school-1",
      createRecord({ className: "Class II", studentName: "Ravi in Class II" })
    );

    expect(getHpcRecords("school-1", "2026-2027", "Class I")).toHaveLength(1);
    expect(getHpcRecords("school-1", "2026-2027", "Class II")).toHaveLength(1);
    expect(
      getHpcRecord("school-1", "2026-2027", "Class I", "student-1").studentName
    ).toBe("Ravi Patil");
    expect(
      getHpcRecord("school-1", "2026-2027", "Class II", "student-1").studentName
    ).toBe("Ravi in Class II");
    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(2);
  });

  it("updates only the matching class, student, school, and academic year record", () => {
    saveHpcRecord("school-1", createRecord({ className: "Class I" }));
    saveHpcRecord("school-1", createRecord({ className: "Class II" }));
    saveHpcRecord(
      "school-1",
      createRecord({
        className: "Class I",
        studentName: "Updated name",
        academicYear: "2026-2027",
      })
    );
    saveHpcRecord(
      "school-1",
      createRecord({ academicYear: "2025-2026", className: "Class I" })
    );
    saveHpcRecord(
      "school-2",
      createRecord({ className: "Class I", academicYear: "2026-2027" })
    );

    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(2);
    expect(
      getHpcRecord("school-1", "2026-2027", "Class I", "student-1").studentName
    ).toBe("Updated name");
    expect(getHpcRecords("school-1", "2025-2026")).toHaveLength(1);
    expect(getHpcRecords("school-2", "2026-2027")).toHaveLength(1);
  });

  it("recognizes legacy Class 1 records and preserves their fields when updated", () => {
    const key = getHpcStorageKey("school-1", "2026-2027");
    localStorage.setItem(
      key,
      JSON.stringify([
        {
          studentKey: "student-1",
          className: "Class I",
          academicYear: "2026-2027",
          preservedLegacyValue: "keep",
        },
      ])
    );

    const legacyRecord = getHpcRecord(
      "school-1",
      "2026-2027",
      1,
      "student-1"
    );
    expect(legacyRecord.preservedLegacyValue).toBe("keep");
    saveHpcRecord("school-1", {
      ...legacyRecord,
      studentName: "Updated legacy student",
    });

    const records = getHpcRecords("school-1", "2026-2027");
    expect(records).toHaveLength(1);
    expect(records[0].classNumber).toBe(1);
    expect(records[0].studentName).toBe("Updated legacy student");
    expect(records[0].preservedLegacyValue).toBe("keep");
  });

  it("preserves records without a verifiable class and reports them without guessing", () => {
    const key = getHpcStorageKey("school-1", "2026-2027");
    localStorage.setItem(
      key,
      JSON.stringify([
        {
          studentKey: "legacy-student",
          academicYear: "2026-2027",
          legacyValue: "untouched",
        },
      ])
    );

    expect(getHpcRecords("school-1", "2026-2027", "Class I")).toHaveLength(0);
    expect(getHpcRecordsRequiringClassVerification("school-1", "2026-2027")).toEqual([
      {
        index: 0,
        record: expect.objectContaining({ legacyValue: "untouched" }),
        reasons: ["missing-class"],
      },
    ]);

    saveHpcRecord("school-1", createRecord());
    const savedRecords = getHpcRecords("school-1", "2026-2027");
    expect(savedRecords).toHaveLength(2);
    expect(savedRecords[0].legacyValue).toBe("untouched");
  });

  it("excludes and reports records whose stored school or year conflicts with its bucket", () => {
    localStorage.setItem(
      getHpcStorageKey("school-1", "2026-2027"),
      JSON.stringify([
        createRecord({ udiseNumber: "school-2" }),
        createRecord({ academicYear: "2025-2026" }),
      ])
    );

    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(0);
    expect(getHpcRecordsRequiringClassVerification("school-1", "2026-2027"))
      .toEqual([
        {
          index: 0,
          record: expect.objectContaining({ udiseNumber: "school-2" }),
          reasons: ["school-mismatch"],
        },
        {
          index: 1,
          record: expect.objectContaining({ academicYear: "2025-2026" }),
          reasons: ["academic-year-mismatch"],
        },
      ]);
  });

  it("reports duplicate student/class records and refuses ambiguous reads or updates", () => {
    localStorage.setItem(
      getHpcStorageKey("school-1", "2026-2027"),
      JSON.stringify([
        createRecord(),
        createRecord({ studentName: "Duplicate" }),
      ])
    );

    expect(getHpcRecordsRequiringClassVerification("school-1", "2026-2027"))
      .toHaveLength(2);
    expect(getUnambiguousHpcRecords("school-1", "2026-2027")).toHaveLength(0);
    expect(() =>
      getHpcRecord("school-1", "2026-2027", "Class I", "student-1")
    ).toThrow("Multiple HPC records");
    expect(() => saveHpcRecord("school-1", createRecord())).toThrow(
      "Multiple HPC records"
    );
    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(2);
  });

  it("rejects incomplete or conflicting identity rather than writing to an ambiguous bucket", () => {
    expect(() =>
      saveHpcRecord("school-1", createRecord({ className: "" }))
    ).toThrow("A valid class is required");
    expect(() =>
      saveHpcRecord("school-1", createRecord({ classNumber: 2 }))
    ).toThrow("A valid class is required");
    expect(() =>
      saveHpcRecord("", createRecord())
    ).toThrow("school UDISE number is required");
  });

  it("does not allow draft or in-progress markers to count as completed", () => {
    expect(getHpcStatus({ status: "Draft", completed: true })).toBe(
      "In Progress"
    );
    expect(getHpcStatus({ status: "In Progress", isCompleted: true })).toBe(
      "In Progress"
    );
    expect(getHpcStatus({ inProgress: true, completed: true })).toBe(
      "In Progress"
    );
    expect(getHpcStatus({ status: "Not Started", completed: true })).toBe(
      "Not Started"
    );
    expect(getHpcStatus({ status: "Completed" })).toBe("Completed");
    expect(getHpcStatus({ completed: true })).toBe("Completed");
  });
});
