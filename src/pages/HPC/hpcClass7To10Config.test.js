import {
  buildHpcSecondaryPages,
  calculateSecondaryAttendanceTotals,
  calculateStatementScoreAndLevel,
  getHpcSecondaryAcademicConfig,
  getHpcSecondaryProfileStatuses,
  getHpcSecondaryTemplate,
  getSubjectSessionWheelLevels,
  HPC_CLASS7_TO_10_ACADEMIC_CONFIGS,
  HPC_CLASS7_TO_10_PAGE_DEFINITIONS,
  HPC_CLASS7_TO_10_PROFILE_SECTIONS,
  HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS,
  HPC_SECONDARY_CAPABILITIES,
  HPC_SECONDARY_PDF_PAGE_COUNT,
  HPC_SECONDARY_PEER_STATEMENTS,
  HPC_SECONDARY_SELF_STATEMENTS,
  HPC_SECONDARY_UPPER_CLASSES,
  isHpcSecondaryFormatClass,
  isHpcSecondaryPageComplete,
  saveHpcSecondaryTemplate,
} from "./hpcClass7To10Config";

describe("Class 7-10 common HPC configuration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("supports Classes 7, 8, 9, and 10 without touching Classes 1-6", () => {
    expect(HPC_SECONDARY_UPPER_CLASSES).toEqual([7, 8, 9, 10]);
    expect(isHpcSecondaryFormatClass(7)).toBe(true);
    expect(isHpcSecondaryFormatClass(8)).toBe(true);
    expect(isHpcSecondaryFormatClass(9)).toBe(true);
    expect(isHpcSecondaryFormatClass(10)).toBe(true);
    [1, 2, 3, 4, 5, 6].forEach((cls) => {
      expect(isHpcSecondaryFormatClass(cls)).toBe(false);
    });
    expect(HPC_SECONDARY_PDF_PAGE_COUNT).toBe(83);
  });

  it("defines all 9 reference subjects, 25 editor modules, and independent class configs", () => {
    expect(HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((s) => s.id)).toEqual([
      "languageR1",
      "languageR2",
      "languageR3",
      "mathematics",
      "science",
      "socialScience",
      "artEducation",
      "physicalEducation",
      "skillEducation",
    ]);
    expect(HPC_CLASS7_TO_10_PROFILE_SECTIONS).toHaveLength(16);
    expect(HPC_CLASS7_TO_10_PAGE_DEFINITIONS).toHaveLength(25);

    [7, 8, 9, 10].forEach((cls) => {
      const cfg = getHpcSecondaryAcademicConfig(cls);
      expect(cfg.classNumber).toBe(cls);
      expect(cfg.rubricStatus).toBe("pending");
      expect(cfg.subjects).toHaveLength(9);
      cfg.subjects.forEach((subj) => {
        expect(subj.rubric).toBeNull();
      });
    });

    // Verified official NCF credits from Reference PDF Pages 82–83 for Classes 7 and 8
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[7].creditStatus).toBe("verified");
    expect(
      HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[7].subjectCreditTable[0].creditPoints
    ).toBe("२.५२");
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[8].creditStatus).toBe("verified");
    expect(
      HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[8].subjectCreditTable[4].creditPoints
    ).toBe("७.४६");

    // Classes 9 and 10 NCF credits remain pending verification rather than copying Class 7-8
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[9].creditStatus).toBe("pending");
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[10].creditStatus).toBe("pending");
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[9].stageCreditReference).toBeNull();
    expect(HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[10].stageCreditReference).toBeNull();
  });

  it("isolates custom templates per school, academic year, and class", () => {
    const t7 = getHpcSecondaryTemplate("school-1", "2026-2027", 7);
    t7.subjects.science["term-1"].curricularGoals = "Class 7 Science CG-1";
    t7.subjects.science["term-1"].customRubric.awareness.advanced =
      "Class 7 Science advanced";
    saveHpcSecondaryTemplate("school-1", "2026-2027", 7, t7);

    const reloaded7 = getHpcSecondaryTemplate("school-1", "2026-2027", 7);
    const untouched8 = getHpcSecondaryTemplate("school-1", "2026-2027", 8);
    expect(reloaded7.subjects.science["term-1"].curricularGoals).toBe(
      "Class 7 Science CG-1"
    );
    expect(untouched8.subjects.science["term-1"].curricularGoals).toBe("");
    expect(untouched8.subjects.science["term-1"].customRubric.awareness.advanced).toBe("");
  });

  it("computes 6-statement scoring rule (0-2 beginner, 3-4 proficient, 5-6 advanced) and wheel levels", () => {
    const empty = calculateStatementScoreAndLevel(
      {},
      HPC_SECONDARY_SELF_STATEMENTS.awareness
    );
    expect(empty).toEqual({ count: 0, level: "" });

    const two = calculateStatementScoreAndLevel(
      { sa1: true, sa2: true },
      HPC_SECONDARY_SELF_STATEMENTS.awareness
    );
    expect(two).toEqual({ count: 2, level: "beginner" });

    const four = calculateStatementScoreAndLevel(
      { ss1: true, ss2: true, ss3: true, ss4: true },
      HPC_SECONDARY_SELF_STATEMENTS.sensitivity
    );
    expect(four).toEqual({ count: 4, level: "proficient" });

    const six = calculateStatementScoreAndLevel(
      Object.fromEntries(
        HPC_SECONDARY_PEER_STATEMENTS.creativity.map((s) => [s.id, true])
      ),
      HPC_SECONDARY_PEER_STATEMENTS.creativity
    );
    expect(six).toEqual({ count: 6, level: "advanced" });

    const wheel = getSubjectSessionWheelLevels({
      teacherRatings: { awareness: "proficient", sensitivity: "advanced", creativity: "beginner" },
      selfProgressStatements: { sa1: true, sa2: true, sa3: true },
      peerProgressStatements: Object.fromEntries(
        HPC_SECONDARY_PEER_STATEMENTS.creativity.map((s) => [s.id, true])
      ),
    });
    expect(wheel.levelsByCapability.awareness.teacher).toBe("proficient");
    expect(wheel.levelsByCapability.awareness.student).toBe("proficient");
    expect(wheel.levelsByCapability.creativity.peer).toBe("advanced");
  });

  it("calculates attendance totals and derives section completion truthfully", () => {
    const totals = calculateSecondaryAttendanceTotals({
      June: { workingDays: "22", presentDays: "20" },
      July: { workingDays: "25", presentDays: "25" },
    });
    expect(totals.totalWorking).toBe(47);
    expect(totals.totalPresent).toBe(45);
    expect(totals.overallPercentage).toBe("95.7");

    expect(isHpcSecondaryPageComplete(HPC_CLASS7_TO_10_PAGE_DEFINITIONS[0], {
      studentName: "Aarav",
      schoolName: "Z.P. School",
      className: "Class VII",
    })).toBe(true);

    const record = {
      secondaryPageStatuses: { "languageR1-term-1": "Completed" },
      sections: { secondaryHpc: { pages: {} } },
    };
    const statuses = getHpcSecondaryProfileStatuses(record);
    expect(statuses.languageR1).toBe("In Progress");
    expect(statuses.mathematics).toBe("Not Started");

    const built = buildHpcSecondaryPages(
      record,
      getHpcSecondaryTemplate("school-1", "2026-2027", 9),
      9
    );
    expect(built).toHaveLength(25);
    expect(HPC_SECONDARY_CAPABILITIES).toHaveLength(3);
  });
});
