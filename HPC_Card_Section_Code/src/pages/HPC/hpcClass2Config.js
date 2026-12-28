export const HPC_CLASS2_AREAS = [
  {
    id: "physicalHealthDevelopment",
    profileSectionId: "physicalHealthDevelopment",
    title: "Physical and Health Development",
    marathiTitle: "शारीरिक आणि आरोग्य विकास",
    summaryGroup: "awareness",
  },
  {
    id: "socialEmotionalEthicalDevelopment",
    profileSectionId: "socialEmotionalEthicalDevelopment",
    title: "Social, Emotional and Ethical Development",
    marathiTitle: "सामाजिक, भावनिक आणि नैतिक विकास",
    summaryGroup: "awareness",
  },
  {
    id: "cognitiveDevelopment",
    profileSectionId: "cognitiveDevelopment",
    title: "Cognitive Development",
    marathiTitle: "बोधात्मक विकास",
    summaryGroup: "sensitivity",
  },
  {
    id: "languageLiteracyDevelopment",
    profileSectionId: "languageLiteracyDevelopment",
    title: "Language and Literacy Development",
    marathiTitle: "भाषा आणि साक्षरता विकास",
    summaryGroup: "sensitivity",
  },
  {
    id: "creativityCulturalDevelopment",
    profileSectionId: "creativityCulturalDevelopment",
    title: "Creativity and Cultural Development",
    marathiTitle: "सर्जनशीलता आणि सांस्कृतिक विकास",
    summaryGroup: "creativity",
  },
  {
    id: "positiveLearningHabits",
    profileSectionId: "positiveLearningHabits",
    title: "Positive Learning Habits",
    marathiTitle: "सकारात्मक अध्ययन सवयी",
    summaryGroup: "creativity",
  },
];

export const HPC_CLASS2_SUMMARY_GROUPS = [
  { id: "awareness", title: "Awareness", marathiTitle: "जाणिवजागृती" },
  { id: "sensitivity", title: "Sensitivity", marathiTitle: "संवेदनशीलता" },
  { id: "creativity", title: "Creativity", marathiTitle: "सर्जनशीलता" },
];

export const HPC_CLASS2_ASSESSMENT_TYPES = [
  { id: "self", title: "Student self-assessment" },
  { id: "peer", title: "Peer assessment" },
  { id: "teacher", title: "Teacher assessment" },
  { id: "parent", title: "Parent assessment" },
];

const makeBlankAssessmentArea = () => ({
  context: "",
  activity: "",
  rows: [1, 2, 3].map((number) => ({
    id: `row-${number}`,
    indicator: "",
    prompt: "",
    levels: ["Level 1", "Level 2", "Level 3"],
    assessmentTypes: [],
  })),
});

export const createBlankHpcClass2Template = () => ({
  schemaVersion: 1,
  areas: Object.fromEntries(
    HPC_CLASS2_AREAS.map((area) => [
      area.id,
      makeBlankAssessmentArea(),
    ])
  ),
});

export const HPC_CLASS2_PAGE_DEFINITIONS = [
  {
    id: "student-introduction",
    sectionId: "studentIntroduction",
    type: "introduction",
    title: "Student Introduction",
    marathiTitle: "विद्यार्थी परिचय पत्र",
  },
  {
    id: "general-information",
    sectionId: "generalInformation",
    type: "generalInformation",
    title: "General Information",
    marathiTitle: "विद्यार्थी सर्वसाधारण माहिती",
  },
  {
    id: "myself-and-surroundings",
    sectionId: "myselfAndSurroundings",
    type: "surroundings",
    title: "Myself and My Surroundings",
    marathiTitle: "मी व माझा परिसर",
  },
  ...HPC_CLASS2_AREAS.flatMap((area) =>
    ["term-1", "term-2"].map((term, termIndex) => ({
      id: `${area.id}-${term}`,
      sectionId: area.profileSectionId,
      type: "assessment",
      areaId: area.id,
      term,
      title: area.title,
      marathiTitle: area.marathiTitle,
      sessionTitle: termIndex === 0 ? "First Term" : "Second Term",
      marathiSessionTitle: termIndex === 0 ? "प्रथम सत्र" : "द्वितीय सत्र",
    }))
  ),
  {
    id: "academic-year-summary",
    sectionId: "academicYearSummary",
    type: "summary",
    title: "Academic Year Summary",
    marathiTitle: "शैक्षणिक वर्षाचा सारांश",
  },
  {
    id: "annual-comprehensive-feedback",
    sectionId: "annualComprehensiveFeedback",
    type: "feedback",
    title: "Annual Comprehensive Feedback",
    marathiTitle: "वार्षिक सर्वांगीण अभिप्राय",
  },
  {
    id: "my-records-term-1",
    sectionId: "myRecords",
    type: "records",
    term: "term-1",
    title: "My Records — First Term",
    marathiTitle: "माझ्या नोंदी : प्रथम सत्र",
    sessionTitle: "First Term",
    marathiSessionTitle: "प्रथम सत्र",
  },
  {
    id: "my-records-term-2",
    sectionId: "myRecords",
    type: "records",
    term: "term-2",
    title: "My Records — Second Term",
    marathiTitle: "माझ्या नोंदी : द्वितीय सत्र",
    sessionTitle: "Second Term",
    marathiSessionTitle: "द्वितीय सत्र",
  },
];

export const HPC_CLASS2_PAGE_COUNT = 19;
export const HPC_CLASS2_TEMPLATE_KEY_PREFIX =
  "digitalSchoolHPCClass2AssessmentConfig";

const normalizeTemplate = (template) => {
  if (!template || typeof template !== "object" || !template.areas) {
    throw new Error("The Class 2 assessment template is invalid.");
  }
  const defaults = createBlankHpcClass2Template();
  const areas = Object.fromEntries(
    HPC_CLASS2_AREAS.map((area) => {
      const savedArea = template.areas[area.id] || {};
      if (
        typeof savedArea !== "object" ||
        Array.isArray(savedArea) ||
        (savedArea.context !== undefined &&
          typeof savedArea.context !== "string") ||
        (savedArea.activity !== undefined &&
          typeof savedArea.activity !== "string") ||
        (savedArea.rows !== undefined && !Array.isArray(savedArea.rows))
      ) {
        throw new Error(`The Class 2 ${area.title} template is invalid.`);
      }
      const rows = defaults.areas[area.id].rows.map((defaultRow, index) => {
        const savedRow =
          savedArea.rows?.find((row) => row?.id === defaultRow.id) ||
          savedArea.rows?.[index] ||
          {};
        if (
          !savedRow ||
          typeof savedRow !== "object" ||
          Array.isArray(savedRow) ||
          (savedRow.indicator !== undefined &&
            typeof savedRow.indicator !== "string") ||
          (savedRow.prompt !== undefined &&
            typeof savedRow.prompt !== "string")
        ) {
          throw new Error(`The Class 2 ${area.title} template is invalid.`);
        }
        const levels = savedRow.levels || defaultRow.levels;
        const assessmentTypes = savedRow.assessmentTypes || [];
        if (
          !Array.isArray(levels) ||
          levels.length !== 3 ||
          levels.some((level) => typeof level !== "string") ||
          !Array.isArray(assessmentTypes) ||
          assessmentTypes.some(
            (type) =>
              !HPC_CLASS2_ASSESSMENT_TYPES.some(
                (validType) => validType.id === type
              )
          )
        ) {
          throw new Error(`The Class 2 ${area.title} template is invalid.`);
        }
        return {
          ...defaultRow,
          ...savedRow,
          id: defaultRow.id,
          levels,
          assessmentTypes,
        };
      });
      return [
        area.id,
        { ...defaults.areas[area.id], ...savedArea, rows },
      ];
    })
  );
  return {
    ...defaults,
    ...template,
    schemaVersion: 1,
    areas,
  };
};

export const getHpcClass2TemplateKey = (udiseNumber, academicYear) => {
  const schoolId = String(udiseNumber || "").trim();
  const yearId = String(academicYear || "").trim();
  if (!schoolId || !yearId) {
    throw new Error(
      "A school UDISE number and academic year are required for the Class 2 assessment template."
    );
  }
  return `${HPC_CLASS2_TEMPLATE_KEY_PREFIX}:${schoolId}:${yearId}:2`;
};

export const getHpcClass2Template = (udiseNumber, academicYear) => {
  const raw = localStorage.getItem(
    getHpcClass2TemplateKey(udiseNumber, academicYear)
  );
  if (!raw) return createBlankHpcClass2Template();
  const template = JSON.parse(raw);
  return normalizeTemplate(template);
};

export const saveHpcClass2Template = (
  udiseNumber,
  academicYear,
  template
) => {
  const key = getHpcClass2TemplateKey(udiseNumber, academicYear);
  const merged = normalizeTemplate(template);
  localStorage.setItem(key, JSON.stringify(merged));
  return merged;
};

export const getHpcClass2Page = (pageId) =>
  HPC_CLASS2_PAGE_DEFINITIONS.find((page) => page.id === pageId) || null;

const getPageData = (record, pageId) =>
  record?.sections?.class2Hpc?.pages?.[pageId] || {};

const getConfiguredRows = (template, areaId) =>
  (template?.areas?.[areaId]?.rows || []).filter(
    (row) => String(row?.indicator || "").trim()
  );

export const getHpcClass2SummaryDistribution = (record, groupId) => {
  const areas = HPC_CLASS2_AREAS.filter(
    (area) => area.summaryGroup === groupId
  );
  const distribution = { 1: 0, 2: 0, 3: 0 };

  areas.forEach((area) => {
    const areaDistribution = getHpcClass2AreaDistribution(record, area.id);
    [1, 2, 3].forEach((level) => {
      distribution[level] += areaDistribution.distribution[level];
    });
  });

  return {
    distribution,
    total: Object.values(distribution).reduce((total, count) => total + count, 0),
  };
};

export const getHpcClass2AreaDistribution = (record, areaId) => {
  const distribution = { 1: 0, 2: 0, 3: 0 };
  ["term-1", "term-2"].forEach((term) => {
    const pageData = getPageData(record, `${areaId}-${term}`);
    Object.values(pageData.responses || {}).forEach((response) => {
      const rating = Number(response?.teacher);
      if ([1, 2, 3].includes(rating)) distribution[rating] += 1;
    });
  });
  return {
    distribution,
    total: Object.values(distribution).reduce((total, count) => total + count, 0),
  };
};

export const isHpcClass2PageComplete = (page, data, record, template) => {
  if (!page || !data || typeof data !== "object") return false;
  if (page.type === "introduction") {
    return Boolean(String(data.introductionText || "").trim());
  }
  if (page.type === "generalInformation") {
    const months = data.attendance || {};
    const attendanceComplete = [
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
      "January",
      "February",
      "March",
      "April",
      "May",
    ].every((month) => {
      const days = Number(months[month]);
      return String(months[month] ?? "").trim() !== "" &&
        Number.isFinite(days) &&
        days >= 0;
    });
    const measurementsComplete = ["term1", "term2"].every(
      (term) => {
        const height = Number(data.measurements?.[term]?.height);
        const weight = Number(data.measurements?.[term]?.weight);
        return (
          String(data.measurements?.[term]?.height ?? "").trim() !== "" &&
          String(data.measurements?.[term]?.weight ?? "").trim() !== "" &&
          Number.isFinite(height) &&
          Number.isFinite(weight) &&
          height > 0 &&
          weight > 0
        );
      }
    );
    return Boolean(
      String(data.studentName || "").trim() &&
        String(data.schoolName || "").trim() &&
        attendanceComplete &&
        measurementsComplete
    );
  }
  if (page.type === "surroundings") {
    return Boolean(
      String(data.familyDescription || "").trim() &&
        String(data.interests || "").trim()
    );
  }
  if (page.type === "assessment") {
    const rows = getConfiguredRows(template, page.areaId);
    if (!rows.length) return false;
    return rows.every((row) => {
      const assessmentTypes = Array.isArray(row.assessmentTypes)
        ? row.assessmentTypes
        : [];
      const response = data.responses?.[row.id] || {};
      return (
        assessmentTypes.length > 0 &&
        assessmentTypes.every((type) =>
          [1, 2, 3].includes(Number(response[type]))
        )
      );
    });
  }
  if (page.type === "summary") {
    return HPC_CLASS2_AREAS.every(
      (area) => getHpcClass2AreaDistribution(record, area.id).total > 0
    );
  }
  if (page.type === "feedback") {
    return Boolean(
      String(data.teacherFeedback || "").trim() &&
        String(data.recommendations || "").trim() &&
        String(data.teacherSignature || "").trim() &&
        String(data.parentSignature || "").trim() &&
        String(data.headteacherSignature || "").trim()
    );
  }
  if (page.type === "records") {
    return Boolean(String(data.notes || "").trim());
  }
  return false;
};

export const getHpcClass2PageStatus = (record, pageId) => {
  const status = record?.class2PageStatuses?.[pageId];
  if (status === "Completed") return status;
  if (status === "In Progress") return status;
  return "Pending";
};

export const getHpcClass2ProfileStatuses = (record) => {
  const sectionPageIds = {
    studentIntroduction: ["student-introduction"],
    generalInformation: ["general-information"],
    myselfAndSurroundings: ["myself-and-surroundings"],
    ...Object.fromEntries(
      HPC_CLASS2_AREAS.map((area) => [
        area.profileSectionId,
        [`${area.id}-term-1`, `${area.id}-term-2`],
      ])
    ),
    academicYearSummary: ["academic-year-summary"],
    annualComprehensiveFeedback: ["annual-comprehensive-feedback"],
    myRecords: ["my-records-term-1", "my-records-term-2"],
  };
  return Object.fromEntries(
    Object.entries(sectionPageIds).map(([sectionId, pageIds]) => {
      const statuses = pageIds.map((pageId) =>
        getHpcClass2PageStatus(record, pageId)
      );
      const status = statuses.every((item) => item === "Completed")
        ? "Completed"
        : statuses.some((item) => item !== "Pending")
          ? "In Progress"
          : "Not Started";
      return [sectionId, status];
    })
  );
};

export const buildHpcClass2Pages = (record, template) =>
  HPC_CLASS2_PAGE_DEFINITIONS.map((page, index) => {
    const content = getPageData(record, page.id);
    const summary =
      page.type === "summary"
        ? HPC_CLASS2_SUMMARY_GROUPS.map((group) => ({
            ...group,
            ...getHpcClass2SummaryDistribution(record, group.id),
            areas: HPC_CLASS2_AREAS.filter(
              (area) => area.summaryGroup === group.id
            ).map((area) => ({
              ...area,
              ...getHpcClass2AreaDistribution(record, area.id),
            })),
          }))
        : null;
    return {
      ...page,
      content,
      summary,
      template:
        page.type === "assessment"
          ? template?.areas?.[page.areaId] || makeBlankAssessmentArea()
          : null,
      status: getHpcClass2PageStatus(record, page.id),
      pageNumber: index + 1,
      pageCount: HPC_CLASS2_PAGE_COUNT,
    };
  });
