import {
  buildHpcClass2Pages,
  createBlankHpcClass2Template,
  getHpcClass2AreaDistribution,
  getHpcClass2Page,
  getHpcClass2PageStatus,
  getHpcClass2ProfileStatuses,
  getHpcClass2SummaryDistribution,
  getHpcClass2Template,
  getHpcClass2TemplateKey,
  HPC_CLASS2_AREAS,
  HPC_CLASS2_PAGE_COUNT,
  isHpcClass2PageComplete,
  saveHpcClass2Template,
} from "./hpcClass2Config";

describe("Class 2 HPC configuration and page structure", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("builds the 19-page Class 2 sequence with both terms kept separate", () => {
    const pages = buildHpcClass2Pages(null, createBlankHpcClass2Template());

    expect(pages).toHaveLength(HPC_CLASS2_PAGE_COUNT);
    expect(pages[0].id).toBe("student-introduction");
    expect(pages[1].id).toBe("general-information");
    expect(pages[2].id).toBe("myself-and-surroundings");
    expect(pages[3].id).toBe("physicalHealthDevelopment-term-1");
    expect(pages[4].id).toBe("physicalHealthDevelopment-term-2");
    expect(
      pages.slice(3, 15).map((page) => page.id)
    ).toEqual(
      HPC_CLASS2_AREAS.flatMap((area) => [
        `${area.id}-term-1`,
        `${area.id}-term-2`,
      ])
    );
    expect(pages[15].id).toBe("academic-year-summary");
    expect(pages[16].id).toBe("annual-comprehensive-feedback");
    expect(pages[17].id).toBe("my-records-term-1");
    expect(pages[18].id).toBe("my-records-term-2");
  });

  it("isolates editable assessment templates by school and academic year", () => {
    const template = createBlankHpcClass2Template();
    template.areas.physicalHealthDevelopment.context = "Authorized Class 2 context";
    saveHpcClass2Template("school-a", "2026-2027", template);

    expect(getHpcClass2Template("school-a", "2026-2027")
      .areas.physicalHealthDevelopment.context)
      .toBe("Authorized Class 2 context");
    expect(getHpcClass2Template("school-a", "2025-2026")
      .areas.physicalHealthDevelopment.context)
      .toBe("");
    expect(getHpcClass2Template("school-b", "2026-2027")
      .areas.physicalHealthDevelopment.context)
      .toBe("");
    expect(getHpcClass2TemplateKey("school-a", "2026-2027"))
      .toContain(":2026-2027:2");
  });

  it("uses only saved teacher ratings for the annual summary distribution", () => {
    const record = {
      sections: {
        class2Hpc: {
          pages: {
            "physicalHealthDevelopment-term-1": {
              responses: {
                "row-1": { teacher: "1", self: "3" },
                "row-2": { teacher: "3" },
              },
            },
            "socialEmotionalEthicalDevelopment-term-2": {
              responses: { "row-1": { teacher: "2" } },
            },
          },
        },
      },
    };

    expect(getHpcClass2SummaryDistribution(record, "awareness")).toEqual({
      distribution: { 1: 1, 2: 1, 3: 1 },
      total: 3,
    });
    expect(
      getHpcClass2AreaDistribution(record, "physicalHealthDevelopment")
    ).toEqual({ distribution: { 1: 1, 2: 0, 3: 1 }, total: 2 });
    expect(getHpcClass2SummaryDistribution(record, "sensitivity").total).toBe(0);
  });

  it("requires saved teacher evidence in each development area before summary completion", () => {
    const page = getHpcClass2Page("academic-year-summary");
    const pages = Object.fromEntries(
      [
        "physicalHealthDevelopment",
        "socialEmotionalEthicalDevelopment",
        "cognitiveDevelopment",
        "languageLiteracyDevelopment",
        "creativityCulturalDevelopment",
        "positiveLearningHabits",
      ].map((areaId) => [
        `${areaId}-term-1`,
        { responses: { "row-1": { teacher: "2" } } },
      ])
    );
    const record = { sections: { class2Hpc: { pages } } };

    expect(isHpcClass2PageComplete(page, {}, record)).toBe(true);
    delete pages["positiveLearningHabits-term-1"];
    expect(isHpcClass2PageComplete(page, {}, record)).toBe(false);
  });

  it("does not mark an assessment complete until every configured response is saved", () => {
    const template = createBlankHpcClass2Template();
    template.areas.physicalHealthDevelopment.rows[0] = {
      id: "row-1",
      indicator: "Authorized indicator",
      prompt: "",
      levels: ["Beginning", "Developing", "Secure"],
      assessmentTypes: ["teacher", "self"],
    };
    const page = getHpcClass2Page("physicalHealthDevelopment-term-1");

    expect(
      isHpcClass2PageComplete(page, { responses: { "row-1": { teacher: "2" } } }, null, template)
    ).toBe(false);
    expect(
      isHpcClass2PageComplete(
        page,
        { responses: { "row-1": { teacher: "2", self: "1" } } },
        null,
        template
      )
    ).toBe(true);
  });

  it("keeps incomplete attendance and measurements pending", () => {
    const page = getHpcClass2Page("general-information");
    const data = {
      studentName: "Test Student",
      schoolName: "Test School",
      attendance: Object.fromEntries(
        [
          "June", "July", "August", "September", "October", "November",
          "December", "January", "February", "March", "April", "May",
        ].map((month) => [month, "10"])
      ),
      measurements: {
        term1: { height: "120", weight: "24" },
        term2: { height: "121", weight: "25" },
      },
    };

    expect(isHpcClass2PageComplete(page, data)).toBe(true);
    expect(
      isHpcClass2PageComplete(
        page,
        { ...data, attendance: { ...data.attendance, May: "" } }
      )
    ).toBe(false);
    expect(
      isHpcClass2PageComplete(
        page,
        {
          ...data,
          measurements: { ...data.measurements, term2: { height: "0", weight: "25" } },
        }
      )
    ).toBe(false);
  });

  it("requires both feedback entries and all signature fields", () => {
    const page = getHpcClass2Page("annual-comprehensive-feedback");
    const data = {
      teacherFeedback: "Annual feedback",
      recommendations: "Next-grade guidance",
      teacherSignature: "Teacher",
      parentSignature: "Parent",
      headteacherSignature: "Headteacher",
    };

    expect(isHpcClass2PageComplete(page, data)).toBe(true);
    expect(
      isHpcClass2PageComplete(
        page,
        { ...data, parentSignature: "" }
      )
    ).toBe(false);
  });

  it("maps term page statuses into independent Class 2 profile sections", () => {
    const record = {
      status: "In Progress",
      class2PageStatuses: {
        "physicalHealthDevelopment-term-1": "Completed",
        "physicalHealthDevelopment-term-2": "In Progress",
        "my-records-term-1": "Completed",
      },
    };

    expect(getHpcClass2PageStatus(record, "physicalHealthDevelopment-term-1"))
      .toBe("Completed");
    expect(getHpcClass2PageStatus(record, "physicalHealthDevelopment-term-2"))
      .toBe("In Progress");
    expect(getHpcClass2PageStatus(record, "my-records-term-2"))
      .toBe("Pending");
    expect(getHpcClass2ProfileStatuses(record).physicalHealthDevelopment)
      .toBe("In Progress");
    expect(getHpcClass2ProfileStatuses(record).myRecords).toBe("In Progress");
  });
});
