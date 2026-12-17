import {
  COGNITIVE_DEVELOPMENT_RUBRIC,
  CREATIVITY_CULTURAL_RUBRIC,
  DEVELOPMENT_AREA_QUALITATIVE_GROUPS,
  HpcAcademicYearSummaryRows,
  HPC_PROFILE_SECTIONS,
  LANGUAGE_LITERACY_RUBRIC,
  PHYSICAL_HEALTH_RUBRIC,
  POSITIVE_LEARNING_HABITS_RUBRIC,
  SOCIAL_EMOTIONAL_ETHICAL_RUBRIC,
  getHpcAcademicYearSummary,
  getHpcDevelopmentAreaAssessment,
  normalizeHpcSectionStatuses,
} from "./hpcService";

const ASSESSMENT_PAGES = [
  {
    sectionId: "physicalHealthDevelopment",
    title: "क्षेत्र १: शारीरिक आणि आरोग्य विकास",
    rubric: PHYSICAL_HEALTH_RUBRIC,
  },
  {
    sectionId: "socialEmotionalEthicalDevelopment",
    title: "क्षेत्र २: सामाजिक, भावनिक आणि नैतिक विकास",
    rubric: SOCIAL_EMOTIONAL_ETHICAL_RUBRIC,
  },
  {
    sectionId: "cognitiveDevelopment",
    title: "क्षेत्र ३: बोधात्मक विकास",
    rubric: COGNITIVE_DEVELOPMENT_RUBRIC,
  },
  {
    sectionId: "languageLiteracyDevelopment",
    title: "क्षेत्र ४: भाषा आणि साक्षरता विकास",
    rubric: LANGUAGE_LITERACY_RUBRIC,
  },
  {
    sectionId: "creativityCulturalDevelopment",
    title: "क्षेत्र ५: सर्जनशीलता आणि सांस्कृतिक विकास",
    rubric: CREATIVITY_CULTURAL_RUBRIC,
  },
  {
    sectionId: "positiveLearningHabits",
    title: "क्षेत्र ५.१: सकारात्मक अध्ययन सवयी",
    rubric: POSITIVE_LEARNING_HABITS_RUBRIC,
  },
];

export const HPC_PREVIEW_PAGE_COUNT = HPC_PROFILE_SECTIONS.length;

const hasMeaningfulData = (value) => {
  if (typeof value === "string") {
    const text = value.trim();
    return Boolean(
      text &&
        text !== "—" &&
        !text.includes("अद्याप निवडलेले नाही")
    );
  }
  if (typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.some(hasMeaningfulData);
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, entry]) => key !== "updatedAt" && hasMeaningfulData(entry)
    );
  }
  return false;
};

const getSectionStatus = (record, sectionId, content) => {
  if (!hasMeaningfulData(content)) return "Pending";
  const status = normalizeHpcSectionStatuses(record)[sectionId];
  return status === "Completed" ? "Completed" : "In Progress";
};

const makePage = (title, sectionId, content, status) => ({
  title,
  sectionId,
  content,
  status,
});

export const buildHpcPreviewPages = (record) => {
  const sections = record?.sections || {};
  const introduction =
    sections.studentIntroductionAndGeneralInformation || null;
  const surroundings = sections.myselfAndMySurroundings || null;
  const pages = [
    makePage(
      "विद्यार्थ्याचा परिचय",
      "studentIntroduction",
      introduction,
      getSectionStatus(
        record,
        "studentIntroduction",
        introduction
      )
    ),
    makePage(
      "सामान्य माहिती",
      "generalInformation",
      introduction,
      getSectionStatus(record, "generalInformation", introduction)
    ),
    makePage(
      "मी आणि माझे आजूबाजूचे",
      "myselfAndSurroundings",
      surroundings,
      getSectionStatus(record, "myselfAndSurroundings", surroundings)
    ),
  ];

  ASSESSMENT_PAGES.forEach(({ sectionId, title, rubric }) => {
    const session1 = sections[sectionId]?.["Session 1"] || null;
    const session2 = sections[sectionId]?.["Session 2"] || null;
    const combinedContent = session1 || session2 ? { "Session 1": session1, "Session 2": session2 } : null;
    pages.push({
      ...makePage(
        title,
        sectionId,
        combinedContent,
        getSectionStatus(record, sectionId, combinedContent)
      ),
      sessions: {
        "Session 1": session1,
        "Session 2": session2,
      },
      rubric,
    });
  });

  const devQualitative = sections.developmentAreaAssessment
    ? getHpcDevelopmentAreaAssessment(record)
    : null;
  pages.push({
    ...makePage(
      "विकास क्षेत्र मूल्यांकन · प्रमुख कामगिरी वर्णन विधाने",
      "developmentAreaAssessment",
      devQualitative,
      getSectionStatus(record, "developmentAreaAssessment", devQualitative)
    ),
    qualitativeGroups: DEVELOPMENT_AREA_QUALITATIVE_GROUPS,
  });

  const summary = sections.academicYearSummary
    ? getHpcAcademicYearSummary(record)
    : null;
  pages.push(
    makePage(
      "शैक्षणिक वर्षाचा सारांश",
      "academicYearSummary",
      summary,
      getSectionStatus(record, "academicYearSummary", summary)
    )
  );

  const feedback = sections.annualComprehensiveFeedback || null;
  pages.push(
    makePage(
      "वार्षिक सर्वांगीण अभिप्राय",
      "annualComprehensiveFeedback",
      feedback,
      getSectionStatus(
        record,
        "annualComprehensiveFeedback",
        feedback
      )
    )
  );

  const myRecords = sections.myRecords || {};
  const myRecordsCombined =
    hasMeaningfulData(myRecords.session1) || hasMeaningfulData(myRecords.session2)
      ? { session1: myRecords.session1 || null, session2: myRecords.session2 || null }
      : null;
  pages.push({
    ...makePage(
      "माझ्या नोंदी",
      "myRecords",
      myRecordsCombined,
      getSectionStatus(record, "myRecords", myRecordsCombined)
    ),
    sessions: {
      "Session 1": myRecords.session1 || null,
      "Session 2": myRecords.session2 || null,
    },
  });

  return pages.map((page, index) => ({
    ...page,
    pageNumber: index + 1,
    pageCount: pages.length,
  }));
};

export const getPendingHpcSections = (record) => {
  const statuses = normalizeHpcSectionStatuses(record);
  return HPC_PROFILE_SECTIONS.filter(
    (section) => statuses[section.id] !== "Completed"
  );
};

export const getHpcPreviewCompletion = (record) => {
  const completed = buildHpcPreviewPages(record).filter(
    (page) => page.status === "Completed"
  ).length;
  return {
    total: HPC_PREVIEW_PAGE_COUNT,
    completed,
    pending: HPC_PREVIEW_PAGE_COUNT - completed,
    isComplete: completed === HPC_PREVIEW_PAGE_COUNT,
  };
};

export const HPC_SUMMARY_ROWS = HpcAcademicYearSummaryRows;
