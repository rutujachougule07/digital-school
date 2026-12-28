import { openSchoolDB } from "../Attendance/attendanceService";
import {
  fetchHpcRecordsFromFirestore,
  syncHpcRecordToFirestore,
} from "../../services/firestoreService";

export const HPC_RECORDS_KEY_PREFIX = "digitalSchoolHPCRecords";

export const getCurrentAcademicYear = () => {
  const now = new Date();
  const start = now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${start}-${start + 1}`;
};

export const getHpcStorageKey = (udiseNumber, academicYear) =>
  `${HPC_RECORDS_KEY_PREFIX}:${udiseNumber || "default"}:${academicYear || "default"}`;

const getStoredHpcRecords = (udiseNumber, academicYear) => {
  const raw = localStorage.getItem(getHpcStorageKey(udiseNumber, academicYear));
  if (!raw) return [];
  const records = JSON.parse(raw);
  if (!Array.isArray(records)) {
    throw new Error("Stored HPC records have an invalid format.");
  }
  return records;
};

export const getHpcRecords = (udiseNumber, academicYear, className) => {
  const schoolId = String(udiseNumber || "default").trim();
  const yearId = String(academicYear || "default").trim();
  const records = getStoredHpcRecords(udiseNumber, academicYear).filter(
    (record) =>
      (!record?.udiseNumber ||
        String(record.udiseNumber).trim() === schoolId) &&
      (!record?.academicYear ||
        String(record.academicYear).trim() === yearId) &&
      (!record?.studentId ||
        !record?.studentKey ||
        String(record.studentId).trim() === String(record.studentKey).trim())
  );
  if (className === undefined) return records;
  const classNumber = getHpcClassNumber(className);
  if (!classNumber) {
    throw new Error("A valid class is required to load class-specific HPC records.");
  }
  return records.filter(
    (record) => getHpcClassNumber(record) === classNumber
  );
};

export const saveHpcRecord = (udiseNumber, record) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC record details are incomplete.");
  }
  const schoolId = String(udiseNumber || "").trim();
  if (!schoolId) {
    throw new Error("A school UDISE number is required to save HPC records.");
  }
  if (record.udiseNumber && String(record.udiseNumber).trim() !== schoolId) {
    throw new Error("The HPC record belongs to a different school.");
  }
  if (
    record.studentId &&
    String(record.studentId).trim() !== String(record.studentKey).trim()
  ) {
    throw new Error("The HPC record contains conflicting student identifiers.");
  }
  const classNumber = getHpcClassNumber(record);
  if (!classNumber) {
    throw new Error("A valid class is required to save HPC records.");
  }

  const records = getStoredHpcRecords(udiseNumber, record.academicYear);
  const studentId = String(record.studentId || record.studentKey).trim();
  const matchingIndexes = records.reduce((indexes, item, index) => {
    const itemStudentId = String(item?.studentId || item?.studentKey || "").trim();
    const identityIsConsistent =
      (!item?.udiseNumber ||
        String(item.udiseNumber).trim() === schoolId) &&
      (!item?.academicYear ||
        String(item.academicYear).trim() ===
          String(record.academicYear).trim()) &&
      (!item?.studentId ||
        !item?.studentKey ||
        String(item.studentId).trim() === String(item.studentKey).trim());
    if (
      identityIsConsistent &&
      itemStudentId === studentId &&
      getHpcClassNumber(item) === classNumber
    ) {
      indexes.push(index);
    }
    return indexes;
  }, []);
  if (matchingIndexes.length > 1) {
    throw new Error(
      "Multiple HPC records exist for this student, class, school, and academic year. Verify them before editing."
    );
  }
  const nextRecord = {
    ...record,
    studentId,
    classNumber,
    className: record.className || `Class ${classNumber}`,
    udiseNumber: schoolId,
    updatedAt: record.updatedAt || new Date().toISOString(),
  };
  if (matchingIndexes.length === 1) {
    records[matchingIndexes[0]] = nextRecord;
  } else {
    records.push(nextRecord);
  }
  localStorage.setItem(
    getHpcStorageKey(udiseNumber, record.academicYear),
    JSON.stringify(records)
  );
  syncHpcRecordToFirestore(schoolId, nextRecord);
  return nextRecord;
};

export const hydrateHpcRecordsFromFirestore = async (udiseNumber, academicYear) => {
  const schoolId = String(udiseNumber || "").trim();
  if (!schoolId) return [];
  const remote = await fetchHpcRecordsFromFirestore(schoolId, academicYear);
  if (!remote.length) return getHpcRecords(schoolId, academicYear);
  remote.forEach((rec) => {
    try {
      saveHpcRecord(schoolId, rec);
    } catch {
      // Ignore invalid remote record when merging locally.
    }
  });
  return getHpcRecords(schoolId, academicYear);
};

export const getHpcStatus = (record) => {
  if (!record) return "Not Started";
  const normalizedStatus = String(
    record.status || record.hpcStatus || record.progressStatus || ""
  ).trim().toLowerCase();
  if (["draft", "in progress", "in_progress", "started"].includes(normalizedStatus)) {
    return "In Progress";
  }
  if (record.inProgress === true) return "In Progress";
  if (["not started", "not_started", "pending"].includes(normalizedStatus)) {
    return "Not Started";
  }
  if (
    record.completed === true ||
    record.isCompleted === true ||
    normalizedStatus === "completed" ||
    normalizedStatus === "complete"
  ) return "Completed";
  if (
    normalizedStatus === "in progress" ||
    normalizedStatus === "in_progress" ||
    normalizedStatus === "started" ||
    Number(record.completedSections || 0) > 0
  ) return "In Progress";
  return "Not Started";
};

export const HPC_PROFILE_SECTIONS = [
  { id: "studentIntroduction", name: "Student Introduction", marathiName: "विद्यार्थ्याचा परिचय" },
  { id: "generalInformation", name: "General Information", marathiName: "सामान्य माहिती" },
  { id: "myselfAndSurroundings", name: "Myself and My Surroundings", marathiName: "मी आणि माझे आजूबाजूचे" },
  { id: "physicalHealthDevelopment", name: "Physical and Health Development", marathiName: "क्षेत्र क्र. १ – शारीरिक आणि आरोग्य विकास" },
  { id: "socialEmotionalEthicalDevelopment", name: "Social, Emotional and Ethical Development", marathiName: "क्षेत्र क्र. २ – सामाजिक, भावनिक आणि नैतिक विकास" },
  { id: "cognitiveDevelopment", name: "Cognitive Development", marathiName: "क्षेत्र क्र. ३ – बोधात्मक विकास" },
  { id: "languageLiteracyDevelopment", name: "Language and Literacy Development", marathiName: "क्षेत्र क्र. ४ – भाषा आणि साक्षरता विकास" },
  { id: "creativityCulturalDevelopment", name: "Creativity and Cultural Development", marathiName: "क्षेत्र क्र. ५ – सर्जनशीलता आणि सांस्कृतिक विकास" },
  { id: "positiveLearningHabits", name: "Positive Learning Habits", marathiName: "क्षेत्र क्र. ५.१ – सकारात्मक अध्ययन सवयी" },
  { id: "developmentAreaAssessment", name: "Development Area Assessment", marathiName: "विकास क्षेत्र मूल्यांकन" },
  { id: "academicYearSummary", name: "Academic Year Summary", marathiName: "शैक्षणिक वर्ष सारांश" },
  { id: "annualComprehensiveFeedback", name: "Annual Comprehensive Feedback", marathiName: "वार्षिक सर्वसमावेशक अभिप्राय" },
  { id: "myRecords", name: "My Records", marathiName: "माझ्या नोंदी" },
];

export const normalizeHpcSectionStatuses = (record) => {
  const storedStatuses =
    record?.sectionStatuses && typeof record.sectionStatuses === "object"
      ? record.sectionStatuses
      : {};
  return Object.fromEntries(
    HPC_PROFILE_SECTIONS.map((section) => [
      section.id,
      ["In Progress", "Completed"].includes(storedStatuses[section.id])
        ? storedStatuses[section.id]
        : "Not Started",
    ])
  );
};

export const createInitialHpcProfileRecord = ({
  udiseNumber,
  student,
  studentKey,
  studentName,
  academicYear,
  className,
  division,
  stageId,
}) => ({
  studentKey,
  studentName,
  academicYear,
  className,
  division,
  stageId,
  udiseNumber,
  status: "Not Started",
  sectionStatuses: normalizeHpcSectionStatuses(null),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  completedSections: 0,
});

export const fetchHpcSettingsAndStudents = async () => {
  const db = await openSchoolDB();

  const students = await new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains("studentData")) {
      resolve([]);
      return;
    }
    const transaction = db.transaction(["studentData"], "readonly");
    const request = transaction.objectStore("studentData").getAll();
    request.onsuccess = (event) => {
      resolve(
        (event.target.result || [])
          .filter((student) => student && (student.isActive === true || student.isActive === undefined))
      );
    };
    request.onerror = (event) => reject(event.target.error);
  });

  const defaultSettings = await new Promise((resolve) => {
    if (!db.objectStoreNames.contains("defaultSettings")) {
      resolve({});
      return;
    }
    const transaction = db.transaction(["defaultSettings"], "readonly");
    const request = transaction.objectStore("defaultSettings").get("defaultSettings");
    request.onsuccess = (event) => resolve(event.target.result || {});
    request.onerror = () => resolve({});
  });

  return { students, defaultSettings };
};

export const fetchHpcSchoolInfo = async (udiseNumber) => {
  const db = await openSchoolDB();
  if (!db.objectStoreNames.contains("schoolData")) {
    return {
      schoolName: localStorage.getItem("schoolName") || "",
      address: "",
      taluka: "",
      district: "",
      jilha: "",
      state: "",
      schoolCode: "",
      udiseNumber: udiseNumber || "",
      medium: "",
      language: "",
      schoolLogo: localStorage.getItem("schoolLogo") || "",
    };
  }
  return new Promise((resolve) => {
    const transaction = db.transaction(["schoolData"], "readonly");
    const request = transaction.objectStore("schoolData").get(udiseNumber);
    request.onsuccess = (event) => {
      const school = event.target.result || {};
      resolve({
        schoolName:
          school.schoolName ||
          school.department?.[localStorage.getItem("department")]?.schoolName ||
          localStorage.getItem("schoolName") ||
          "",
        address: school.address || school.addressLine || "",
        taluka: school.taluka || "",
        district: school.district || school.jilha || "",
        jilha: school.jilha || school.district || "",
        state: school.state || "",
        schoolCode: school.schoolCode || "",
        udiseNumber: school.udiseNumber || udiseNumber || "",
        medium: school.medium || school.madhyam || "",
        language: school.language || localStorage.getItem("language") || "",
        schoolLogo:
          school.schoolLogo ||
          school.logo ||
          school.logoUrl ||
          localStorage.getItem("schoolLogo") ||
          "",
      });
    };
    request.onerror = () =>
      resolve({
        schoolName: localStorage.getItem("schoolName") || "",
        address: "",
        taluka: "",
        district: "",
        jilha: "",
        state: "",
        schoolCode: "",
        udiseNumber: udiseNumber || "",
        medium: "",
        language: "",
        schoolLogo: localStorage.getItem("schoolLogo") || "",
      });
  });
};

export const getHpcStudentIntroduction = (record) =>
  record?.sections?.studentIntroductionAndGeneralInformation || null;

export const saveHpcStudentIntroduction = (
  udiseNumber,
  record,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(record.sectionStatuses || {}),
    studentIntroduction: "In Progress",
    generalInformation: "In Progress",
  };
  const nextRecord = {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses,
    sections: {
      ...(record.sections || {}),
      studentIntroductionAndGeneralInformation: {
        ...formData,
        updatedAt: now,
      },
    },
    updatedAt: now,
  };
  return saveHpcRecord(udiseNumber, nextRecord);
};

export const completeHpcStudentIntroduction = (
  udiseNumber,
  record,
  formData
) => {
  const saved = saveHpcStudentIntroduction(udiseNumber, record, formData);
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    studentIntroduction: "Completed",
    generalInformation: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const getHpcMySurroundings = (record) =>
  record?.sections?.myselfAndMySurroundings || null;

export const saveHpcMySurroundings = (udiseNumber, record, formData) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(record.sectionStatuses || {}),
    myselfAndSurroundings: "In Progress",
  };
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses,
    sections: {
      ...(record.sections || {}),
      myselfAndMySurroundings: {
        ...formData,
        updatedAt: now,
      },
    },
    updatedAt: now,
  });
};

export const completeHpcMySurroundings = (
  udiseNumber,
  record,
  formData
) => {
  const saved = saveHpcMySurroundings(udiseNumber, record, formData);
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    myselfAndSurroundings: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const PHYSICAL_HEALTH_RUBRIC = [
  {
    id: "knowledgeAwareness",
    name: "ज्ञानजागृती",
    levels: {
      सिद्ध: "अन्नघटकात टाकलेले तात्विक घटक, फळे, भाज्या आणि अन्न यांची योग्य माहिती व त्यांचा विविध सण/उत्सवांना योग्य वापर करू शकतो.",
      प्रगती: "अन्न घातक असू शकणाऱ्या घटकांची ओळख आणि त्यांचे परिणाम लक्षात घेऊन योग्य प्रकारे सांगू शकतो.",
      आरंभ: "अन्नघटक व त्यांचे आरोग्यावर होणारे परिणाम समजून घेऊ शकतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "शरीर व व्यक्तीमधील आरोग्य-संबंधित बदल लक्षात घेऊन स्वतः व इतरांना योग्य मार्गदर्शन करू शकतो.",
      प्रगती: "आरोग्य आणि सुरक्षिततेसाठी आवश्यक नियम पाळण्याची संवेदना दाखवतो.",
      आरंभ: "आरोग्याच्या ठरावीक समस्यांची ओळख करून त्यावरील उपायांसाठी मदत घेतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "शारीरिक आरोग्यासाठी योग्य क्रिया, खेळ आणि सवयी स्वतः तयार करून अंमलात आणू शकतो.",
      प्रगती: "आरोग्य-सुरक्षा संबंधित साधने व कृतींचे सर्जनशील उपयोग करू शकतो.",
      आरंभ: "आरोग्यासाठी दिलेल्या सूचना व कृतींचा मूलभूत वापर करू शकतो.",
    },
  },
];

export const getHpcPhysicalHealthAssessment = (record, session) =>
  record?.sections?.physicalHealthDevelopment?.[session] || null;

export const saveHpcPhysicalHealthAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(record.sectionStatuses || {}),
    physicalHealthDevelopment: "In Progress",
  };
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses,
    sections: {
      ...(record.sections || {}),
      physicalHealthDevelopment: {
        ...(record.sections?.physicalHealthDevelopment || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcPhysicalHealthAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcPhysicalHealthAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    physicalHealthDevelopment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const SOCIAL_EMOTIONAL_ETHICAL_RUBRIC = [
  {
    id: "knowledgeAwareness",
    name: "ज्ञानजागृती",
    levels: {
      सिद्ध: "नाव, वय, छंद, आवडते पदार्थ सांगून स्वतःची ओळख करून देणाऱ्या व्यक्तींची मर्यादित माहिती असते; दोन-तीन व्यक्तींच्या सूचनांवरून आपल्या कृत्याची योजना सांगू शकतो.",
      प्रगती: "बालक नाव, वय, छंद, आवडते पदार्थ सांगून चार-पाच गोष्टी स्पष्टपणे सांगू शकतो; कुटुंब, मित्र व शिक्षक यांच्याशी संवाद साधू शकतो.",
      आरंभ: "बालक स्वतःच्या नाव, वय, छंद व आवडी या मर्यादित माहितीच्या आधारे स्वतःची ओळख सांगू शकतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "स्वतःच्या आनंदाच्या मागची व्यक्ती व त्यांची आवड लक्षात घेऊन त्यांच्या भावना समजून घेतो.",
      प्रगती: "स्वतःच्या भावनांतील बदल व इतरांच्या भावनांविषयी संवेदनशील व सहानुभूतिपूर्ण वागतो.",
      आरंभ: "इतरांच्या भावना आणि गरजा लक्षात घेऊन त्यांना मदत करण्याचा प्रयत्न करतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "स्वतःच्या ओळखीचे वेगवेगळे चित्र काढून त्यावर कृती करतो.",
      प्रगती: "भावनात्मक संबंध आणि नैतिक मूल्यांशी संबंधित साधारण कृती व उदाहरणे सांगू शकतो.",
      आरंभ: "दिलेल्या कृती व उदाहरणांद्वारे नैतिक आणि भावनिक निर्णयांची मूलभूत ओळख दाखवतो.",
    },
  },
];

export const getHpcSocialEmotionalEthicalAssessment = (record, session) =>
  record?.sections?.socialEmotionalEthicalDevelopment?.[session] || null;

export const saveHpcSocialEmotionalEthicalAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      socialEmotionalEthicalDevelopment: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      socialEmotionalEthicalDevelopment: {
        ...(record.sections?.socialEmotionalEthicalDevelopment || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcSocialEmotionalEthicalAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcSocialEmotionalEthicalAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    socialEmotionalEthicalDevelopment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const COGNITIVE_DEVELOPMENT_RUBRIC = [
  {
    id: "knowledgeAwareness",
    name: "ज्ञानजागृती",
    levels: {
      सिद्ध: "पाने, बिया, काडे यांचा करून आठवा किंवा निगमन करून त्यावर योग्य मार्गदर्शक निरीक्षण करतो; दोन-तीन टप्प्याच्या सूचना पाळतो आणि विविध प्रकारे कृती करतो.",
      प्रगती: "बाळक पाने, बिया, काडे याच्याच माध्यमातून त्यावर पातळीचा अभ्यास करून त्याच्या निरीक्षणातून कृतिकार्ये पाडतो.",
      आरंभ: "बाळक पाने, बिया, काडे यांचा करून आठवून त्यावर पातळीनुसार माहिती व आकलन करतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "गटात वस्तू वेगवेगळ्या करताना सहजकारक करण्याची सात्त्त्विक समज व 'मला आवडते' अशी साधी प्रतिकिया देतो.",
      प्रगती: "बाळक गटात वस्तू वेगवेगळी करताना सहजकारक सहसंबंधीत होतो, सामग्रीच्या उपस्थितीसाठी अभिमान व कृती पूर्ण करतो.",
      आरंभ: "बाळक गटात वस्तू वेगवेगळी करण्याचा प्रयत्न करतो आणि इतरांच्या मदतीने काही कृती पूर्ण करतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "वेगळे करण्याचा नवा निकष सुचवतो आणि त्या कृतीचे सर्जनशील उपयोग करतो.",
      प्रगती: "वेगळे करण्याचा नवा निकष सुचवतो व दिलेल्या कृतींचा सीमित वापर करतो.",
      आरंभ: "बाळक वेगळे करण्याचा नवा निकष सुचवू शकतो.",
    },
  },
];

export const getHpcCognitiveDevelopmentAssessment = (record, session) =>
  record?.sections?.cognitiveDevelopment?.[session] || null;

export const saveHpcCognitiveDevelopmentAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      cognitiveDevelopment: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      cognitiveDevelopment: {
        ...(record.sections?.cognitiveDevelopment || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcCognitiveDevelopmentAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcCognitiveDevelopmentAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    cognitiveDevelopment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const LANGUAGE_LITERACY_RUBRIC = [
  {
    id: "knowledgeAwareness",
    name: "ज्ञानजागृती",
    levels: {
      सिद्ध: "एखाद्या अक्षरापासून सुरुवात होणारे शब्द सांगणे आणि अक्षरे ओळखून विविध शब्द सांगू शकतो.",
      प्रगती: "एखाद्या अक्षरापासून सुरुवात होणारे शब्द सांगणे आणि अक्षरे ओळखून काही शब्द उच्चारू शकतो.",
      आरंभ: "एखाद्या अक्षरापासून सुरुवात होणारे शब्द थोड्या मदतीने सांगू शकतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "शब्द सांगताना इतरांचे ऐकून खेळात सक्रिय सहभागी होतो आणि त्यांचे विचार समजून घेतो.",
      प्रगती: "शब्द सांगताना इतरांचे ऐकून सहकार्यात सहभागी होतो आणि साधी प्रतिक्रिया देतो.",
      आरंभ: "शब्द सांगताना इतरांच्या मदतीने सहभागी होतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "अक्षरांपासून नवे शब्द शोधतो आणि तयार केलेल्या शब्दांचा सर्जनशील वापर करतो.",
      प्रगती: "अक्षरांपासून नवे शब्द करण्याचा प्रयत्न करतो आणि दिलेल्या कृतींचा वापर करतो.",
      आरंभ: "अक्षर ओळखून दिलेल्या मदतीने नवे शब्द करण्याचा प्रयत्न करतो.",
    },
  },
];

export const getHpcLanguageLiteracyAssessment = (record, session) =>
  record?.sections?.languageLiteracyDevelopment?.[session] || null;

export const saveHpcLanguageLiteracyAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      languageLiteracyDevelopment: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      languageLiteracyDevelopment: {
        ...(record.sections?.languageLiteracyDevelopment || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcLanguageLiteracyAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcLanguageLiteracyAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    languageLiteracyDevelopment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const CREATIVITY_CULTURAL_RUBRIC = [
  {
    id: "awareness",
    name: "जाणिवाग्रहण",
    levels: {
      सिद्ध: "मातीची खेळणी किंवा वेळेच्या कृतीचा अनुभव करणे यावर मातीतून विविध वस्तूच्या माहितीची सवयी दर्शवतो.",
      प्रगती: "मातीची खेळणी किंवा वेळेच्या कृतीचा अनुभव करणे आणि व्यक्तीच्या उपस्थितीत सहभाग नोंदवतो.",
      आरंभ: "मातीची खेळणी किंवा कृतींचा मर्यादित वापर करतो आणि मदतीने कृती पूर्ण करतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "माती हाताळताना स्वच्छता व सहकाऱ्यांचे पाळणे व 'मला आवडते' अशी साधी प्रतिक्रिया देतो.",
      प्रगती: "माती हाताळताना स्वच्छता व सहकार्याची जाणीव ठेवतो आणि साधी प्रतिक्रिया देतो.",
      आरंभ: "माती हाताळताना मदतीने स्वच्छता आणि सहकार्याची साधी कृती करतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "मातीपासून स्वतःच्या कल्पनेनुसार वस्तू तयार करतो आणि तयार केलेली वस्तू सर्जनशीलतेने वापरतो.",
      प्रगती: "मातीपासून दिलेल्या कृतींचा उपयोग करून वस्तू तयार करतो.",
      आरंभ: "मातीपासून मदतीने वस्तू तयार करण्याचा प्रयत्न करतो.",
    },
  },
];

export const POSITIVE_LEARNING_HABITS_RUBRIC = [
  {
    id: "awareness",
    name: "जाणिवाग्रहण",
    levels: {
      सिद्ध: "दिलेल्या काम पूर्ण करण्यासाठी वेळेचे कसे संकलन करते हे जाणून विविध सवयींचे अंमलबजावणी करते.",
      प्रगती: "काम करताना वेळेचा कार्यक्रम व साधनांचे व्यवस्थापन करतो, काही सवयी सहकार्याने सुलभ करतो.",
      आरंभ: "काम पूर्ण करण्यासाठी वेळेचे मर्यादित नियोजन करतो, मदतीने कृती पूर्ण करतो.",
    },
  },
  {
    id: "sensitivity",
    name: "संवेदनशीलता",
    levels: {
      सिद्ध: "काम करताना स्वयंविश्वासाने व शिस्तीने सहकाऱ्यांची मदत घेते आणि स्वतःचे काम पूर्ण करते.",
      प्रगती: "काम करताना शिस्त व सहकाऱ्यांची मदत घेण्याची सवय दाखवतो.",
      आरंभ: "काम करताना मदतीने शिस्त व सहकार्याची साधी कृती करतो.",
    },
  },
  {
    id: "creativity",
    name: "सर्जनशीलता",
    levels: {
      सिद्ध: "काम पूर्ण करण्यासाठी स्वतःची नवी पद्धत सुचवतो आणि त्याचा सर्जनशील उपयोग करतो.",
      प्रगती: "काम पूर्ण करण्यासाठी दिलेल्या सवयींचा उपयोग करतो.",
      आरंभ: "काम पूर्ण करण्यासाठी मदतीने नवी पद्धत वापरण्याचा प्रयत्न करतो.",
    },
  },
];

export const getHpcPositiveLearningHabitsAssessment = (record, session) =>
  record?.sections?.positiveLearningHabits?.[session] || null;

export const saveHpcPositiveLearningHabitsAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      positiveLearningHabits: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      positiveLearningHabits: {
        ...(record.sections?.positiveLearningHabits || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcPositiveLearningHabitsAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcPositiveLearningHabitsAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    positiveLearningHabits: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const QUALITATIVE_PROGRESS_LEVELS = [
  { id: "आकाश", label: "आकाश", emoji: "🌤️" },
  { id: "पर्वत", label: "पर्वत", emoji: "⛰️" },
  { id: "प्रवाह", label: "प्रवाह", emoji: "🌊" },
];

export const DEVELOPMENT_AREA_QUALITATIVE_GROUPS = [
  {
    id: "awareness",
    capability: "जाणीवजागृती",
    areas: [
      { id: "physicalDevelopment", label: "क्षेत्र 1 : शारीरिक विकास" },
      {
        id: "socialEmotionalEthicalDevelopment",
        label: "क्षेत्र 2 : सामाजिक, भावनिक आणि नैतिक विकास",
      },
    ],
  },
  {
    id: "sensitivity",
    capability: "संवेदनशीलता",
    areas: [
      { id: "cognitiveDevelopment", label: "क्षेत्र 3 : बोधात्मक विकास" },
      {
        id: "languageLiteracyDevelopment",
        label: "क्षेत्र 4 : भाषा आणि साक्षरता विकास",
      },
    ],
  },
  {
    id: "creativity",
    capability: "सर्जनशीलता",
    areas: [
      {
        id: "aestheticCulturalDevelopment",
        label: "क्षेत्र 5 : सौंदर्यदृष्टी आणि सांस्कृतिक विकास",
      },
      {
        id: "positiveLearningHabits",
        label: "क्षेत्र 5.1 : सकारात्मक अध्ययन सवयी",
      },
    ],
  },
];

export const DEVELOPMENT_AREA_QUALITATIVE_NOTE =
  "टीप: बालकांचा समग्र विकासाचा सारांश शैक्षणिक वर्षाच्या शेवटी प्रत्येक विकासक्षेत्रामध्ये वर्णनात्मक पद्धतीने देणे आवश्यक आहे. प्रामुख्याने प्रत्येक सारांशामध्ये बलस्थाने तसेच सुधारणात्मक बाबींवर भर दिला पाहिजे. कामगिरीचा सारांश तीन क्षमतांतर्गत वर्णन केला पाहिजे. (जाणीवजागृती, संवेदनशीलता, सर्जनशीलता).";

export const getHpcDevelopmentAreaAssessment = (record) => {
  const stored = record?.sections?.developmentAreaAssessment;
  if (!stored || typeof stored !== "object") return null;
  return {
    levels: stored.levels || {},
    remarks: stored.remarks || {},
    updatedAt: stored.updatedAt || "",
  };
};

export const saveHpcDevelopmentAreaAssessment = (
  udiseNumber,
  record,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(record.sectionStatuses || {}),
    developmentAreaAssessment: "In Progress",
  };
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses,
    sections: {
      ...(record.sections || {}),
      developmentAreaAssessment: {
        levels: { ...(formData?.levels || {}) },
        remarks: { ...(formData?.remarks || {}) },
        updatedAt: now,
      },
    },
    updatedAt: now,
  });
};

export const completeHpcDevelopmentAreaAssessment = (
  udiseNumber,
  record,
  formData
) => {
  const saved = saveHpcDevelopmentAreaAssessment(udiseNumber, record, formData);
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    developmentAreaAssessment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const HpcAcademicYearSummaryRows = [
  { id: "awareness", name: "जाणिवजागृती" },
  { id: "physicalDevelopment", name: "क्षेत्र १: शारीरिक विकास" },
  { id: "socialEmotionalEthicalDevelopment", name: "क्षेत्र २: सामाजिक, भावनिक आणि नैतिक विकास" },
  { id: "sensitivity", name: "संवेदनशीलता" },
  { id: "cognitiveDevelopment", name: "क्षेत्र ३: बोधात्मक विकास" },
  { id: "languageLiteracyDevelopment", name: "क्षेत्र ४: भाषा आणि साक्षरता विकास" },
  { id: "creativity", name: "सर्जनशीलता" },
  { id: "creativityCulturalDevelopment", name: "क्षेत्र ५: सर्जनशीलता आणि सांस्कृतिक विकास" },
  { id: "positiveLearningHabits", name: "क्षेत्र ५.१: सकारात्मक अध्ययन सवयी" },
];

const getHighestHpcLevel = (levels) => {
  const presentLevels = (levels || []).filter((level) =>
    ["आरंभ", "आरंभात", "प्रगती", "प्रगतीत", "सिद्ध"].includes(level)
  );
  if (presentLevels.includes("सिद्ध")) return "सिद्ध";
  if (presentLevels.includes("प्रगती") || presentLevels.includes("प्रगतीत")) return "प्रगतीत";
  if (presentLevels.includes("आरंभ") || presentLevels.includes("आरंभात")) return "आरंभात";
  return "";
};

export const getHpcAcademicYearSummary = (record) => {
  const stored = record?.sections?.academicYearSummary || {};
  const rubricValues = stored.rubric || {};
  const calculated = {};

  HpcAcademicYearSummaryRows.forEach((row) => {
    calculated[row.id] = rubricValues[row.id] || "";
  });

  if (Object.keys(rubricValues).length === 0) {
    const areaMappings = [
      ["awareness", "physicalHealthDevelopment", "knowledgeAwareness"],
      ["physicalDevelopment", "physicalHealthDevelopment", "knowledgeAwareness"],
      ["socialEmotionalEthicalDevelopment", "socialEmotionalEthicalDevelopment", "knowledgeAwareness"],
      ["sensitivity", "socialEmotionalEthicalDevelopment", "sensitivity"],
      ["cognitiveDevelopment", "cognitiveDevelopment", "knowledgeAwareness"],
      ["languageLiteracyDevelopment", "languageLiteracyDevelopment", "knowledgeAwareness"],
      ["creativity", "cognitiveDevelopment", "creativity"],
      ["creativityCulturalDevelopment", "creativityCulturalDevelopment", "awareness"],
      ["positiveLearningHabits", "positiveLearningHabits", "awareness"],
    ];

    areaMappings.forEach(([summaryId, sectionId, rubricId]) => {
      const levels = ["Session 1", "Session 2"]
        .map((session) => record?.sections?.[sectionId]?.[session]?.rubric?.[rubricId])
        .filter(Boolean);
      calculated[summaryId] = getHighestHpcLevel(levels);
    });
  }

  return {
    ...stored,
    rubric: calculated,
  };
};

export const saveHpcAcademicYearSummary = (
  udiseNumber,
  record,
  summaryData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      academicYearSummary: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      academicYearSummary: {
        ...summaryData,
        updatedAt: now,
      },
    },
    updatedAt: now,
  });
};

export const completeHpcAcademicYearSummary = (
  udiseNumber,
  record,
  summaryData
) => {
  const saved = saveHpcAcademicYearSummary(udiseNumber, record, summaryData);
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    academicYearSummary: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: new Date().toISOString(),
  });
};

export const getHpcAnnualComprehensiveFeedback = (record) =>
  record?.sections?.annualComprehensiveFeedback || {
    teacherFeedback: "",
    guidanceRecommendations: "",
    classTeacherSignature: "",
    parentSignature: "",
    principalSignature: "",
  };

export const saveHpcAnnualComprehensiveFeedback = (
  udiseNumber,
  record,
  feedbackData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      annualComprehensiveFeedback: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      annualComprehensiveFeedback: {
        ...feedbackData,
        updatedAt: now,
      },
    },
    updatedAt: now,
  });
};

export const completeHpcAnnualComprehensiveFeedback = (
  udiseNumber,
  record,
  feedbackData
) => {
  const saved = saveHpcAnnualComprehensiveFeedback(
    udiseNumber,
    record,
    feedbackData
  );
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    annualComprehensiveFeedback: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: new Date().toISOString(),
  });
};

export const getHpcMyRecords = (record, session) => {
  const records = record?.sections?.myRecords || {};
  if (session === "Session 1") {
    return records.session1 || { firstTermNotes: "", updatedAt: "" };
  }
  if (session === "Session 2") {
    return records.session2 || { secondTermNotes: "", updatedAt: "" };
  }
  return records;
};

export const saveHpcMyRecords = (
  udiseNumber,
  record,
  session,
  notesData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  const existingRecords = record?.sections?.myRecords || {};
  const sessionKey = session === "Session 1" ? "session1" : "session2";
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      myRecords: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      myRecords: {
        ...existingRecords,
        [sessionKey]: {
          ...notesData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcMyRecords = (
  udiseNumber,
  record,
  session,
  notesData
) => {
  const saved = saveHpcMyRecords(
    udiseNumber,
    record,
    session,
    notesData
  );
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    myRecords: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: new Date().toISOString(),
  });
};

export const getHpcCreativityCulturalAssessment = (record, session) =>
  record?.sections?.creativityCulturalDevelopment?.[session] || null;

export const saveHpcCreativityCulturalAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  if (!record?.studentKey || !record?.academicYear) {
    throw new Error("HPC profile details are incomplete.");
  }
  if (!["Session 1", "Session 2"].includes(session)) {
    throw new Error("A valid HPC academic session is required.");
  }
  const now = new Date().toISOString();
  return saveHpcRecord(udiseNumber, {
    ...record,
    status: record.status === "Completed" ? "Completed" : "In Progress",
    inProgress: record.status !== "Completed",
    sectionStatuses: {
      ...(record.sectionStatuses || {}),
      creativityCulturalDevelopment: "In Progress",
    },
    sections: {
      ...(record.sections || {}),
      creativityCulturalDevelopment: {
        ...(record.sections?.creativityCulturalDevelopment || {}),
        [session]: {
          ...formData,
          session,
          updatedAt: now,
        },
      },
    },
    updatedAt: now,
  });
};

export const completeHpcCreativityCulturalAssessment = (
  udiseNumber,
  record,
  session,
  formData
) => {
  const saved = saveHpcCreativityCulturalAssessment(
    udiseNumber,
    record,
    session,
    formData
  );
  const now = new Date().toISOString();
  const sectionStatuses = {
    ...(saved.sectionStatuses || {}),
    creativityCulturalDevelopment: "Completed",
  };
  const completedSections = HPC_PROFILE_SECTIONS.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  return saveHpcRecord(udiseNumber, {
    ...saved,
    sectionStatuses,
    completedSections,
    updatedAt: now,
  });
};

export const getStudentAcademicYear = (student) =>
  String(student.educationalYear || student.year || "").trim();

export const filterStudentsByAcademicYear = (students, academicYear) =>
  students.filter((student) => {
    const studentYear = getStudentAcademicYear(student);
    return !studentYear || studentYear === academicYear;
  });

export const normalizeClassName = (className) => {
  const value = String(className || "").trim().toLowerCase();
  if (!value) return "";
  const romanMap = {
    i: 1,
    ii: 2,
    iii: 3,
    iv: 4,
    v: 5,
    vi: 6,
    vii: 7,
    viii: 8,
    ix: 9,
    x: 10,
  };

  const digits = value.match(/\d+/);
  if (digits) return Number(digits[0]);
  const words = value
    .replace(/class|grade|std|इयत्ता|वर्ग/g, "")
    .trim();
  if (romanMap[words]) return romanMap[words];

  const wordMap = {
    first: 1,
    second: 2,
    third: 3,
    fourth: 4,
    fifth: 5,
    sixth: 6,
    seventh: 7,
    eighth: 8,
    ninth: 9,
    tenth: 10,
  };
  return wordMap[words] || "";
};

export const getHpcClassNumber = (classOrRecord) => {
  if (!classOrRecord || typeof classOrRecord !== "object") {
    return normalizeClassName(classOrRecord);
  }
  const classNameNumber = normalizeClassName(classOrRecord.className);
  const explicitClassNumber = normalizeClassName(classOrRecord.classNumber);
  if (
    classNameNumber &&
    explicitClassNumber &&
    classNameNumber !== explicitClassNumber
  ) {
    return "";
  }
  return explicitClassNumber || classNameNumber;
};

export const getHpcStudentIdentityKey = (classOrRecord, studentKey) => {
  const classNumber = getHpcClassNumber(classOrRecord);
  const studentId =
    typeof classOrRecord === "object" && classOrRecord !== null
      ? classOrRecord.studentId || classOrRecord.studentKey
      : studentKey;
  if (!classNumber || !studentId) return "";
  return `${classNumber}:${String(studentId).trim()}`;
};

export const getHpcRecord = (
  udiseNumber,
  academicYear,
  className,
  studentKey
) => {
  const studentId = String(studentKey || "").trim();
  if (!studentId) return null;
  const matches = getHpcRecords(udiseNumber, academicYear, className).filter(
    (record) =>
      String(record?.studentId || record?.studentKey || "").trim() ===
      studentId
  );
  if (matches.length > 1) {
    throw new Error(
      "Multiple HPC records exist for this student, class, and academic year. Verify them before continuing."
    );
  }
  return matches[0] || null;
};

export const getHpcRecordsRequiringClassVerification = (
  udiseNumber,
  academicYear
) => {
  const schoolId = String(udiseNumber || "default").trim();
  const yearId = String(academicYear || "default").trim();
  const records = getStoredHpcRecords(udiseNumber, academicYear);
  const reasonsByIndex = new Map();
  const identityIndexes = new Map();

  records.forEach((record, index) => {
    const reasons = [];
    if (
      record?.udiseNumber &&
      String(record.udiseNumber).trim() !== schoolId
    ) {
      reasons.push("school-mismatch");
    }
    if (
      record?.academicYear &&
      String(record.academicYear).trim() !== yearId
    ) {
      reasons.push("academic-year-mismatch");
    }
    if (
      record?.studentId &&
      record?.studentKey &&
      String(record.studentId).trim() !== String(record.studentKey).trim()
    ) {
      reasons.push("conflicting-student-id");
    }
    if (!getHpcClassNumber(record)) {
      reasons.push(
        record?.className || record?.classNumber
          ? "conflicting-or-invalid-class"
          : "missing-class"
      );
    }
    const studentId = String(record?.studentId || record?.studentKey || "").trim();
    if (!studentId) reasons.push("missing-student-id");
    if (reasons.length) reasonsByIndex.set(index, reasons);
    if (
      studentId &&
      getHpcClassNumber(record) &&
      !reasons.includes("school-mismatch") &&
      !reasons.includes("academic-year-mismatch") &&
      !reasons.includes("conflicting-student-id")
    ) {
      const identity = getHpcStudentIdentityKey(record);
      if (!identityIndexes.has(identity)) identityIndexes.set(identity, []);
      identityIndexes.get(identity).push(index);
    }
  });

  identityIndexes.forEach((indexes) => {
    if (indexes.length > 1) {
      indexes.forEach((index) => {
        const reasons = reasonsByIndex.get(index) || [];
        reasons.push("duplicate-class-and-student");
        reasonsByIndex.set(index, reasons);
      });
    }
  });

  return Array.from(reasonsByIndex.entries()).map(([index, reasons]) => ({
    index,
    record: records[index],
    reasons,
  }));
};

export const getUnambiguousHpcRecords = (udiseNumber, academicYear) => {
  const ambiguousIdentities = new Set(
    getHpcRecordsRequiringClassVerification(udiseNumber, academicYear)
      .filter((entry) =>
        entry.reasons.includes("duplicate-class-and-student")
      )
      .map((entry) => getHpcStudentIdentityKey(entry.record))
  );
  return getHpcRecords(udiseNumber, academicYear).filter(
    (record) =>
      !ambiguousIdentities.has(getHpcStudentIdentityKey(record))
  );
};

export const EDUCATIONAL_STAGES = [
  {
    id: "foundational",
    title: "Foundational Stage",
    marathiTitle: "पायाभूत स्तर",
    range: "1st - 2nd",
    classes: [1, 2],
  },
  {
    id: "preparatory",
    title: "Preparatory Stage",
    marathiTitle: "पूर्वतयारी स्तर",
    range: "3rd - 6th",
    classes: [3, 4, 5, 6],
  },
  {
    id: "secondary",
    title: "Secondary Stage",
    marathiTitle: "माध्यमिक स्तर",
    range: "7th - 10th",
    classes: [7, 8, 9, 10],
  },
];

export const getHpcStageById = (stageId) =>
  EDUCATIONAL_STAGES.find((stage) => stage.id === stageId) || null;

export const getConfiguredClassName = (classData, number) => {
  const configured = (classData?.classes || []).find(
    (className) => normalizeClassName(className) === number
  );
  return configured || `Class ${number}`;
};

export const drawHpcPdfPageBorder = (pdf) => {
  if (
    typeof pdf?.setDrawColor !== "function" ||
    typeof pdf?.setLineWidth !== "function" ||
    typeof pdf?.rect !== "function"
  ) {
    return;
  }
  const pageWidth = 210;
  const pageHeight = 297;
  if (typeof pdf.setFillColor === "function") {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, 7, "F");
    pdf.rect(0, pageHeight - 7, pageWidth, 7, "F");
    pdf.rect(0, 0, 7, pageHeight, "F");
    pdf.rect(pageWidth - 7, 0, 7, pageHeight, "F");
  }
  pdf.setDrawColor(20, 70, 123);
  pdf.setLineWidth(0.7);
  pdf.rect(4, 4, pageWidth - 8, pageHeight - 8);

  pdf.setDrawColor(154, 183, 216);
  pdf.setLineWidth(0.3);
  pdf.rect(6.5, 6.5, pageWidth - 13, pageHeight - 13);
};

export const appendHpcCanvasToPdf = (
  pdf,
  canvas,
  isFirstSheet,
  { quality = 0.95, fitSinglePageThreshold = 1.15 } = {}
) => {
  const imgData = canvas.toDataURL("image/jpeg", quality);
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 7.5;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;
  const rawHeight = canvas.width
    ? (canvas.height * maxWidth) / canvas.width
    : maxHeight;

  if (!isFirstSheet) pdf.addPage("a4", "portrait");

  if (rawHeight <= maxHeight * fitSinglePageThreshold) {
    const fitRatio = Math.min(1, maxHeight / rawHeight);
    const drawWidth = maxWidth * fitRatio;
    const drawHeight = rawHeight * fitRatio;
    const offsetX = margin + (maxWidth - drawWidth) / 2;
    pdf.addImage(imgData, "JPEG", offsetX, margin, drawWidth, drawHeight);
    drawHpcPdfPageBorder(pdf);
    return;
  }

  let sliceOffset = 0;
  pdf.addImage(imgData, "JPEG", margin, margin, maxWidth, rawHeight);
  drawHpcPdfPageBorder(pdf);
  sliceOffset += maxHeight;

  while (rawHeight - sliceOffset > 4) {
    pdf.addPage("a4", "portrait");
    pdf.addImage(
      imgData,
      "JPEG",
      margin,
      margin - sliceOffset,
      maxWidth,
      rawHeight
    );
    drawHpcPdfPageBorder(pdf);
    sliceOffset += maxHeight;
  }
};

/** Builds html2canvas options that apply export-only CSS classes in the offscreen clone so live page borders remain visible. */
export const buildHpcHtml2CanvasOptions = (
  sheetNode,
  containerSelector,
  useVectorBorder = true
) => ({
  scale: 2,
  useCORS: true,
  backgroundColor: "#ffffff",
  logging: false,
  scrollX: 0,
  scrollY: 0,
  windowWidth: Math.max(
    document.documentElement.clientWidth,
    (sheetNode?.scrollWidth || 0) + 40
  ),
  onclone: (clonedDoc) => {
    const clonedContainer = clonedDoc.querySelector(containerSelector);
    if (!clonedContainer) return;
    clonedContainer.classList.add("hpc-preview-exporting");
    if (useVectorBorder) {
      clonedContainer.classList.add("hpc-preview-exporting-vector-border");
    }
  },
});
