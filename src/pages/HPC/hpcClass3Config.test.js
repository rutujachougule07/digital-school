import {
  buildHpcCommonPages,
  createBlankHpcCommonTemplate,
  getEffectiveSubjectRubric,
  getHpcClassAcademicConfig,
  getHpcCommonOverallDistribution,
  getHpcCommonProfileStatuses,
  getHpcCommonSubjectSummary,
  getHpcCommonTemplate,
  getHpcCommonTemplateKey,
  HPC_COMMON_CAPABILITIES,
  HPC_COMMON_LEVELS,
  HPC_COMMON_PAGE_COUNT,
  HPC_COMMON_PAGE_DEFINITIONS,
  HPC_COMMON_PROFILE_SECTIONS,
  isHpcCommonFormatClass,
  saveHpcCommonTemplate,
} from "./hpcClass3To6Config";
import {
  buildHpcClass3Pages,
  calculateAttendanceTotals,
  createBlankHpcClass3Template,
  getHpcClass3OverallDistribution,
  getHpcClass3ProfileStatuses,
  getHpcClass3SubjectSummary,
  getHpcClass3Template,
  getHpcClass3TemplateKey,
  HPC_CLASS3_CAPABILITIES,
  HPC_CLASS3_LEVELS,
  HPC_CLASS3_PAGE_COUNT,
  HPC_CLASS3_PAGE_DEFINITIONS,
  HPC_CLASS3_PARENT_QUESTIONS,
  HPC_CLASS3_PEER_FEEDBACK_QUESTIONS,
  HPC_CLASS3_PROFILE_SECTIONS,
  HPC_CLASS3_SCHOOL_FEELING_QUESTIONS,
  HPC_CLASS3_SUBJECT_CREDIT_TABLE,
  HPC_CLASS3_SUBJECT_SELF_QUESTIONS,
  HPC_CLASS3_SUBJECTS,
  isHpcClass3PageComplete,
  saveHpcClass3Template,
} from "./hpcClass3Config";
import { getHpcClass2TemplateKey } from "./hpcClass2Config";

describe("Common Class 3-6 HPC configuration and class-specific content", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("supports Classes 3, 4, 5, and 6 while excluding Classes 1 and 2", () => {
    expect(isHpcCommonFormatClass(1)).toBe(false);
    expect(isHpcCommonFormatClass(2)).toBe(false);
    expect(isHpcCommonFormatClass(3)).toBe(true);
    expect(isHpcCommonFormatClass(4)).toBe(true);
    expect(isHpcCommonFormatClass(5)).toBe(true);
    expect(isHpcCommonFormatClass(6)).toBe(true);
    expect(HPC_COMMON_PROFILE_SECTIONS).toHaveLength(12);
    expect(HPC_COMMON_PAGE_DEFINITIONS).toHaveLength(HPC_COMMON_PAGE_COUNT);
    expect(HPC_COMMON_CAPABILITIES.map((c) => c.marathiTitle)).toEqual([
      "जाणीवजागृती",
      "संवेदनशीलता",
      "सर्जनशीलता",
    ]);
    expect(HPC_COMMON_LEVELS.map((l) => l.marathiTitle)).toEqual([
      "प्रारंभिक",
      "प्रवीण",
      "प्रगत",
    ]);
  });

  it("defines the exact 12 profile sections and 6 subjects from the Class 3 PDF", () => {
    expect(HPC_CLASS3_PROFILE_SECTIONS).toHaveLength(12);
    expect(HPC_CLASS3_SUBJECTS.map((s) => s.marathiTitle)).toEqual([
      "भाषा शिक्षण (R1)",
      "भाषा शिक्षण (R2)",
      "गणित शिक्षण",
      "आपल्या भोवतालचे जग",
      "कला शिक्षण (AE)",
      "शारीरिक शिक्षण व कल्याण",
    ]);
    expect(HPC_CLASS3_PAGE_DEFINITIONS).toHaveLength(HPC_CLASS3_PAGE_COUNT);
    expect(HPC_CLASS3_CAPABILITIES).toHaveLength(3);
    expect(HPC_CLASS3_LEVELS).toHaveLength(3);
    expect(HPC_CLASS3_SCHOOL_FEELING_QUESTIONS).toHaveLength(7);
    expect(HPC_CLASS3_PEER_FEEDBACK_QUESTIONS).toHaveLength(6);
    expect(HPC_CLASS3_PARENT_QUESTIONS).toHaveLength(11);
    expect(HPC_CLASS3_SUBJECT_SELF_QUESTIONS).toHaveLength(8);
    expect(HPC_CLASS3_SUBJECT_CREDIT_TABLE).toHaveLength(6);
  });

  it("keeps Class 3 verified rubrics separate and marks Classes 4-6 rubrics pending without copying Class 3", () => {
    const c3 = getHpcClassAcademicConfig(3);
    const c4 = getHpcClassAcademicConfig(4);
    const c5 = getHpcClassAcademicConfig(5);
    const c6 = getHpcClassAcademicConfig(6);

    expect(c3.rubricStatus).toBe("verified");
    expect(c3.subjects[0].rubric.awareness.beginner).toBeTruthy();
    expect(c3.creditStatus).toBe("verified");
    expect(c3.stageCreditReference.classRow.ncfCreditLevel).toBe("०.६");

    expect(c4.rubricStatus).toBe("pending");
    expect(c4.subjects[0].rubric).toBeNull();
    expect(c4.creditStatus).toBe("verified");
    expect(c4.stageCreditReference.classRow.ncfCreditLevel).toBe("०.८");
    expect(c4.subjectCreditTable[0].creditPoints).toBe("३.४");

    expect(c5.rubricStatus).toBe("pending");
    expect(c5.subjects[0].rubric).toBeNull();
    expect(c5.creditStatus).toBe("verified");
    expect(c5.stageCreditReference.classRow.ncfCreditLevel).toBe("१.०");
    expect(c5.subjectCreditTable[0].creditPoints).toBe("४.२");

    expect(c6.stageId).toBe("middle");
    expect(c6.rubricStatus).toBe("pending");
    expect(c6.subjects[0].rubric).toBeNull();
    expect(c6.creditStatus).toBe("pending");
    expect(c6.stageCreditReference).toBeNull();
    expect(c6.subjectCreditTable[0].creditPoints).toContain("Pending");
  });

  it("isolates framework configurations across Class 2, Class 3, Class 4, Class 5, and Class 6", () => {
    const keys = [
      getHpcClass2TemplateKey("school-1", "2026-2027"),
      getHpcClass3TemplateKey("school-1", "2026-2027"),
      getHpcCommonTemplateKey("school-1", "2026-2027", 4),
      getHpcCommonTemplateKey("school-1", "2026-2027", 5),
      getHpcCommonTemplateKey("school-1", "2026-2027", 6),
    ];
    expect(new Set(keys).size).toBe(5);

    const t3 = createBlankHpcClass3Template();
    t3.subjects.mathematics["term-1"].curricularGoals = "Class 3 Goal";
    saveHpcClass3Template("school-1", "2026-2027", t3);

    const t4 = createBlankHpcCommonTemplate(4);
    t4.subjects.mathematics["term-1"].curricularGoals = "Class 4 Goal";
    t4.subjects.mathematics["term-1"].customRubric.awareness.beginner =
      "Class 4 custom beginner";
    saveHpcCommonTemplate("school-1", "2026-2027", 4, t4);

    expect(
      getHpcClass3Template("school-1", "2026-2027").subjects.mathematics[
        "term-1"
      ].curricularGoals
    ).toBe("Class 3 Goal");
    const loaded4 = getHpcCommonTemplate("school-1", "2026-2027", 4);
    expect(loaded4.subjects.mathematics["term-1"].curricularGoals).toBe(
      "Class 4 Goal"
    );
    const c4Subject = getHpcClassAcademicConfig(4).subjects.find(
      (s) => s.id === "mathematics"
    );
    expect(
      getEffectiveSubjectRubric(c4Subject, loaded4.subjects.mathematics["term-1"])
        .awareness.beginner
    ).toBe("Class 4 custom beginner");
    expect(
      getHpcCommonTemplate("school-1", "2026-2027", 5).subjects.mathematics[
        "term-1"
      ].curricularGoals
    ).toBe("");
  });

  it("computes monthly and annual attendance percentages accurately", () => {
    const totals = calculateAttendanceTotals({
      June: { workingDays: "20", presentDays: "18" },
      July: { workingDays: "25", presentDays: "25" },
    });
    expect(totals.byMonth.June.percentage).toBe("90.0");
    expect(totals.byMonth.July.percentage).toBe("100.0");
    expect(totals.totalWorking).toBe(45);
    expect(totals.totalPresent).toBe(43);
    expect(totals.overallPercentage).toBe("95.6");
  });

  it("computes subject and overall capability counts strictly from saved sessions", () => {
    const record = {
      sections: {
        commonHpc: {
          pages: {
            "languageR1-term-1": {
              capabilityRatings: {
                awareness: "proficient",
                sensitivity: "beginner",
                creativity: "advanced",
              },
            },
            "languageR1-term-2": {
              capabilityRatings: {
                awareness: "advanced",
                sensitivity: "proficient",
              },
            },
          },
        },
      },
    };
    const r1Summary = getHpcClass3SubjectSummary(record, "languageR1");
    expect(r1Summary.distribution).toEqual({
      beginner: 1,
      proficient: 2,
      advanced: 2,
    });
    expect(r1Summary.total).toBe(5);
    expect(getHpcCommonSubjectSummary(record, "mathematics").total).toBe(0);
    expect(getHpcCommonOverallDistribution(record).overall).toEqual({
      beginner: 1,
      proficient: 2,
      advanced: 2,
      total: 5,
    });
    expect(getHpcClass3OverallDistribution(record).overall.total).toBe(5);
  });

  it("marks a subject profile section complete only when both Session 1 and Session 2 are completed", () => {
    const record = {
      commonPageStatuses: {
        "languageR1-term-1": "Completed",
        "languageR1-term-2": "In Progress",
        "mathematics-term-1": "Completed",
        "mathematics-term-2": "Completed",
      },
    };
    const statuses = getHpcCommonProfileStatuses(record);
    expect(statuses.languageR1).toBe("In Progress");
    expect(statuses.mathematics).toBe("Completed");
    expect(statuses.worldAroundUs).toBe("Not Started");
    expect(getHpcClass3ProfileStatuses(record).mathematics).toBe("Completed");
  });

  it("validates required fields before marking pages complete", () => {
    const pages = buildHpcCommonPages(null, createBlankHpcCommonTemplate(5), 5);
    const introPage = pages.find((p) => p.id === "student-introduction");
    expect(isHpcClass3PageComplete(introPage, {})).toBe(false);
    expect(
      isHpcClass3PageComplete(introPage, {
        studentName: "Aarav",
        schoolName: "Sanika",
        className: "पाचवी",
      })
    ).toBe(true);
    expect(buildHpcClass3Pages(null, createBlankHpcClass3Template())).toHaveLength(
      HPC_COMMON_PAGE_COUNT
    );
  });
});
