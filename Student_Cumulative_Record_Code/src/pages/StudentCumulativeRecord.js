import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  FaArrowLeft,
  FaAward,
  FaBriefcase,
  FaBookOpen,
  FaCalendarAlt,
  FaCheck,
  FaChevronDown,
  FaDownload,
  FaEye,
  FaFileAlt,
  FaGraduationCap,
  FaHeartbeat,
  FaHome,
  FaLanguage,
  FaLayerGroup,
  FaMapMarkerAlt,
  FaPhone,
  FaPlus,
  FaSave,
  FaSearch,
  FaTint,
  FaTimes,
  FaTrash,
  FaUser,
  FaUsers,
  FaVenusMars,
} from "react-icons/fa";
import { fetchStudentAttendanceSummary } from "./result/attendanceHelper";
import "./StudentCumulativeRecord.css";

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";
const DATABASE_URL =
  (process.env.REACT_APP_FIREBASE_DATABASE_URL ||
    "https://digischoolweb-default-rtdb.firebaseio.com").replace(/\/$/, "");
const RECORD_NODE = "studentCumulativeRecords";
const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
const CLASS_OPTIONS = ["Class I", "Class II", "Class III", "Class IV", "Class V", "Class VI", "Class VII", "Class VIII"];
const DIVISION_OPTIONS = ["A", "B", "C", "D"];

const SECTION_NAMES = [
  "Cover page",
  "Personal information",
  "Family information",
  "Previous school & academic history",
  "Academic performance",
  "Attendance record",
  "Government facilities",
  "Health record",
  "Co-curricular activities",
  "Behaviour & development",
  "Teacher observations",
  "Required documents",
  "Annual progress summary",
];

const SECTION_NAMES_MR = [
  "मुखपृष्ठ",
  "वैयक्तिक माहिती",
  "कौटुंबिक माहिती",
  "मागील शाळा व शैक्षणिक इतिहास",
  "शैक्षणिक प्रगती",
  "उपस्थिती नोंद",
  "शासकीय सुविधा",
  "आरोग्य नोंद",
  "सहशालेय उपक्रम",
  "वर्तन व व्यक्तिमत्त्व विकास",
  "शिक्षक निरीक्षण",
  "आवश्यक कागदपत्रे",
  "वार्षिक प्रगती सारांश",
];

const HIDDEN_SECTION_INDEXES = new Set([6, 8, 11]);
const VISIBLE_SECTION_INDEXES = SECTION_NAMES
  .map((_, index) => index)
  .filter((index) => !HIDDEN_SECTION_INDEXES.has(index));
const visibleSectionNumber = (sectionIndex) =>
  VISIBLE_SECTION_INDEXES.indexOf(sectionIndex) + 1;

const DEFAULT_MANUAL = {
  profile: {},
  learning: {
    learningOutcomes: "",
    readingSkills: "",
    writingSkills: "",
    mathematicsSkills: "",
    teacherRemarks: "",
  },
  academicHistory: [],
  governmentFacilities: [],
  governmentFacilitiesNoData: false,
  health: {
    height: "",
    weight: "",
    vision: "",
    hearing: "",
    observations: "",
    checkupDate: "",
    remarks: "",
    noKnownConcerns: false,
  },
  activities: [],
  noActivities: false,
  documents: [],
  noRequiredDocuments: false,
  behaviour: {
    discipline: "",
    communication: "",
    leadership: "",
    confidence: "",
    teamwork: "",
    socialBehaviour: "",
    observations: "",
  },
  observations: {
    strengths: "",
    improvement: "",
    achievements: "",
    difficulties: "",
    guidance: "",
    remarks: "",
    recommendations: "",
  },
  annual: {
    academicSummary: "",
    attendanceSummary: "",
    development: "",
    achievements: "",
    teacherRemarks: "",
    classTeacher: "",
    headmasterRemarks: "",
  },
};

const SECTION_DETAILS = [
  { title: "Cover page", subtitle: "Student identity and school details" },
  { title: "Personal information", subtitle: "Student profile from the admission register" },
  { title: "Family information", subtitle: "Parent and guardian details from the profile" },
  { title: "Previous school & academic history", subtitle: "Previous-school details and class progression" },
  { title: "Academic performance", subtitle: "Examination results and teacher-entered outcomes" },
  { title: "Attendance record", subtitle: "Attendance summary from the school register" },
  { title: "Government facilities", subtitle: "Benefits and facilities received by the student" },
  { title: "Health record", subtitle: "Teacher-entered health observations" },
  { title: "Co-curricular activities", subtitle: "Activities, participation and achievements" },
  { title: "Behaviour & development", subtitle: "Personality ratings and observations" },
  { title: "Teacher observations", subtitle: "Strengths, support and recommendations" },
  { title: "Required documents", subtitle: "Document checklist and verification details" },
  { title: "Annual progress summary", subtitle: "Year-end review and remarks" },
];

const addPdfPageBreaks = (documentRoot, ownerDocument, preview = false) => {
  const rootRect = documentRoot.getBoundingClientRect();
  const contentPageWidth = 210 - 8 - 8;
  const pageHeight = rootRect.width * ((297 - 8 - 10) / contentPageWidth);
  const topInset = rootRect.width * (14 / contentPageWidth);
  if (!pageHeight) {
    throw new Error("The PDF page size could not be measured.");
  }

  const pageElements = documentRoot.querySelectorAll(
    ".scr-print-section-block, .scr-no-break, .scr-subheading, .scr-field, " +
    ".scr-check-field, .scr-detail, .scr-activity-card, " +
    ".scr-attendance-cards, .scr-table-wrap"
  );
  pageElements.forEach((element) => {
    const isSectionBlock = element.classList.contains("scr-print-section-block");
    const sectionBlock = isSectionBlock
      ? element
      : element.closest(".scr-print-section-block");
    const sectionNumber = Number(
      sectionBlock?.querySelector(".scr-print-heading")?.getAttribute("data-section")
    );
    if (!Number.isFinite(sectionNumber) || sectionNumber < 2) {
      return;
    }

    const elementRect = element.getBoundingClientRect();
    const elementTop = elementRect.top - rootRect.top;
    const pageOffset = elementTop % pageHeight;
    const crossesPage =
      elementRect.height <= pageHeight &&
      Math.floor(elementTop / pageHeight) !==
        Math.floor((elementTop + elementRect.height - 0.5) / pageHeight);
    if (!isSectionBlock && !crossesPage) {
      return;
    }

    const pageRemainder = pageHeight - pageOffset;
    const spacerHeight = isSectionBlock
      ? (pageOffset <= topInset
        ? topInset - pageOffset
        : pageRemainder + topInset)
      : pageRemainder + topInset;
    if (spacerHeight <= 0.5) {
      return;
    }

    const spacer = ownerDocument.createElement("div");
    spacer.style.height = `${spacerHeight}px`;
    spacer.style.display = "block";
    if (preview) {
      spacer.className = "scr-preview-page-break";
    }
    element.parentNode.insertBefore(spacer, element);
  });
};

const MARATHI_LABELS = {
  "Full name": "पूर्ण नाव",
  "Date of birth": "जन्मतारीख",
  Gender: "लिंग",
  "Birth place": "जन्मस्थान",
  "Mother tongue": "मातृभाषा",
  "Blood group": "रक्तगट",
  Address: "पत्ता",
  Category: "प्रवर्ग",
  "Class & division": "वर्ग व तुकडी",
  Class: "वर्ग",
  Division: "तुकडी",
  "Academic year": "शैक्षणिक वर्ष",
  "Previous school information": "मागील शाळेची माहिती",
  "Academic history": "शैक्षणिक इतिहास",
  "Father's name": "वडिलांचे नाव",
  "Mother's name": "आईचे नाव",
  "Guardian name": "पालकांचे नाव",
  "Parent occupation": "पालकांचा व्यवसाय",
  "Parent education": "पालकांचे शिक्षण",
  "Contact number": "संपर्क क्रमांक",
  "Family details": "कुटुंबाचा तपशील",
  "Family members": "कुटुंबातील सदस्य",
  "Admission date": "प्रवेश दिनांक",
  "Admission number": "प्रवेश क्रमांक",
  "Previous school": "मागील शाळा",
  "Previous class": "मागील वर्ग",
  "Previous academic history": "मागील शैक्षणिक इतिहास",
  "Class-wise progression": "वर्गनिहाय प्रगती",
  Discipline: "शिस्त",
  "Learning outcomes": "अध्ययन निष्पत्ती",
  "Reading skills": "वाचन कौशल्य",
  "Writing skills": "लेखन कौशल्य",
  "Mathematics skills": "गणित कौशल्य",
  "Teacher remarks": "शिक्षकांचे शेरे",
  "Teacher's final remarks": "शिक्षकांचे अंतिम शेरे",
  "Height (cm)": "उंची (सेमी)",
  "Weight (kg)": "वजन (कि.ग्रॅ.)",
  "Vision check-up": "दृष्टी तपासणी",
  "Hearing check-up": "श्रवण तपासणी",
  "Medical check-up date": "वैद्यकीय तपासणी दिनांक",
  "General health observations": "सामान्य आरोग्य निरीक्षण",
  "Health remarks": "आरोग्यविषयक शेरे",
  "Activity / category": "उपक्रम / प्रकार",
  Date: "दिनांक",
  "Award / achievement": "पुरस्कार / यश",
  "Participation details": "सहभागाचा तपशील",
  "Certificate / attachment (max 2 MB)": "प्रमाणपत्र / संलग्नक (कमाल २ एमबी)",
  "Communication skills": "संवाद कौशल्य",
  Leadership: "नेतृत्व",
  Confidence: "आत्मविश्वास",
  Teamwork: "संघभावना",
  "Social behaviour": "सामाजिक वर्तन",
  "Teacher observations": "शिक्षक निरीक्षण",
  "Student strengths": "विद्यार्थ्याची बलस्थाने",
  "Areas requiring improvement": "सुधारणा आवश्यक असलेली क्षेत्रे",
  "Special achievements": "विशेष यश",
  "Learning difficulties": "अध्ययनातील अडचणी",
  "Individual guidance": "वैयक्तिक मार्गदर्शन",
  "Recommendations for next academic year": "पुढील शैक्षणिक वर्षासाठी शिफारसी",
  "Academic progress summary": "शैक्षणिक प्रगतीचा सारांश",
  "Attendance summary": "उपस्थितीचा सारांश",
  "Overall development": "सर्वांगीण विकास",
  "Important achievements": "महत्त्वपूर्ण यश",
  "Class teacher name": "वर्गशिक्षकांचे नाव",
  "Headmaster remarks": "मुख्याध्यापकांचे शेरे",
  "Working days": "कार्यदिवस",
  "Present days": "उपस्थित दिवस",
  "Absent days": "अनुपस्थित दिवस",
  Attendance: "उपस्थिती",
  "Facility / scheme": "सुविधा / योजना",
  "Benefit details": "लाभाचा तपशील",
  "Class / grade": "वर्ग",
  "Subject / result": "विषय / निकाल",
  "Document name": "कागदपत्राचे नाव",
  "Verification status": "पडताळणी स्थिती",
  "Verification remarks": "पडताळणी शेरे",
  "Attachment (max 2 MB)": "संलग्नक (कमाल २ एमबी)",
};

const formatLabel = (label) => {
  const language = localStorage.getItem("language") || "English";
  return language === "English" || !MARATHI_LABELS[label]
    ? label
    : `${label} · ${MARATHI_LABELS[label]}`;
};

const currentAcademicYear = () => {
  const now = new Date();
  const start = now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${start}-${start + 1}`;
};

const previousAcademicYears = (academicYear) => {
  const start = Number(String(academicYear).match(/^\d{4}/)?.[0]);
  if (!Number.isFinite(start)) return [academicYear];
  return [0, 1, 2].map((offset) => {
    const yearStart = start - offset;
    return `${yearStart}-${yearStart + 1}`;
  });
};

const safeKey = (value) => encodeURIComponent(String(value || "").trim());

const databaseRequest = async (path, method = "GET", body) => {
  const response = await fetch(`${DATABASE_URL}/${path}.json`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Database request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
};

const createRecordIfAbsent = async (path, record) => {
  const url = `${DATABASE_URL}/${path}.json`;
  const readResponse = await fetch(url, { headers: { "X-Firebase-ETag": "true" } });
  if (!readResponse.ok) {
    throw new Error(`Could not check for an existing Sanchika (${readResponse.status})`);
  }
  const existing = await readResponse.json();
  if (existing) return { record: existing, created: false };

  const etag = readResponse.headers?.get?.("ETag");
  if (!etag) throw new Error("The database did not return an ETag for duplicate prevention.");
  const createResponse = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": etag,
    },
    body: JSON.stringify(record),
  });
  if (createResponse.status === 412) {
    const concurrentRecord = await databaseRequest(path);
    if (concurrentRecord) return { record: concurrentRecord, created: false };
    throw new Error("The Sanchika changed while it was being created. Please retry.");
  }
  if (!createResponse.ok) {
    const detail = await createResponse.text();
    throw new Error(detail || `Could not create Sanchika (${createResponse.status})`);
  }
  return { record, created: true };
};

const readLocalStore = (storeName) =>
  new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      resolve([]);
      return;
    }
    const request = window.indexedDB.open("SchoolManagementDB");
    request.onerror = () => reject(request.error || new Error("Unable to open local student data"));
    request.onsuccess = () => {
      const localDb = request.result;
      if (!localDb.objectStoreNames.contains(storeName)) {
        localDb.close();
        resolve([]);
        return;
      }
      const transaction = localDb.transaction(storeName, "readonly");
      const readRequest = transaction.objectStore(storeName).getAll();
      readRequest.onerror = () => {
        localDb.close();
        reject(readRequest.error || new Error("Unable to read local student data"));
      };
      readRequest.onsuccess = () => {
        const values = readRequest.result || [];
        localDb.close();
        resolve(values);
      };
    };
  });

const normalizeStudents = (value) => {
  const rows = Array.isArray(value) ? value.map((student, index) => [index, student]) : Object.entries(value || {});
  return rows
    .filter(([, student]) => student && student.isActive !== false)
    .map(([key, student]) => ({
      ...student,
      srNo: String(student.srNo ?? student.serialNo ?? student.studentId ?? key),
    }))
    .filter((student) => student.srNo && student.srNo !== "undefined" && student.srNo !== "null");
};

const mergeStudentRecords = (localStudent, cloudStudent) => {
  const base = { ...(localStudent || {}) };
  Object.entries(cloudStudent || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      base[key] = value;
    }
  });
  ["result", "cbseResult", "icseResult", "weightandHeight"].forEach((nestedKey) => {
    if (localStudent?.[nestedKey] || cloudStudent?.[nestedKey]) {
      base[nestedKey] = {
        ...(localStudent?.[nestedKey] || {}),
        ...(cloudStudent?.[nestedKey] || {}),
      };
    }
  });
  return base;
};

const mergeStudentLists = (cloudRows = [], localRows = []) => {
  const bySrNo = new Map();
  localRows.forEach((student) => bySrNo.set(student.srNo, student));
  cloudRows.forEach((student) => {
    const existing = bySrNo.get(student.srNo);
    bySrNo.set(student.srNo, existing ? mergeStudentRecords(existing, student) : student);
  });
  return [...bySrNo.values()];
};

const composeStudentAddress = (profile = {}) =>
  profile.address ||
  [profile.city, profile.taluka, profile.district, profile.state, profile.pincode]
    .filter(Boolean)
    .join(", ");

const composeParentOccupation = (profile = {}) =>
  profile.parentOccupation ||
  profile.fatherOccupation ||
  [
    profile.fOccupation ? `Father: ${profile.fOccupation}` : "",
    profile.mOccupation ? `Mother: ${profile.mOccupation}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

const composeParentEducation = (profile = {}) =>
  profile.parentEducation ||
  [
    profile.fEducation ? `Father: ${profile.fEducation}` : "",
    profile.mEducation ? `Mother: ${profile.mEducation}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

const composeFamilyDetails = (profile = {}) =>
  profile.familyDetails ||
  [
    profile.famIncome ? `Annual income: ${profile.famIncome}` : "",
    profile.religion ? `Religion: ${profile.religion}` : "",
    profile.nationality ? `Nationality: ${profile.nationality}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

const composePreviousAcademicHistory = (profile = {}) =>
  profile.previousAcademicHistory ||
  [
    profile.prevMarks ? `Marks: ${profile.prevMarks}` : "",
    profile.prevPercent ? `Percentage: ${profile.prevPercent}%` : "",
    profile.prevLCDate ? `LC Date: ${profile.prevLCDate}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

const extractLatestHeightWeight = (weightYearData = {}) => {
  if (!weightYearData || typeof weightYearData !== "object") return { height: "", weight: "" };
  const orderedKeys = [...MONTHS].reverse().concat(
    Object.keys(weightYearData).filter((key) => !MONTHS.includes(key))
  );
  for (const key of orderedKeys) {
    const entry = weightYearData[key];
    if (entry && typeof entry === "object" && (entry.height || entry.weight)) {
      return {
        height: entry.height ? String(entry.height) : "",
        weight: entry.weight ? String(entry.weight) : "",
      };
    }
  }
  return { height: "", weight: "" };
};

const mergeMarksMaps = (...sources) => {
  const merged = {};
  sources.forEach((source) => {
    if (!source || typeof source !== "object") return;
    Object.entries(source).forEach(([examKey, examVal]) => {
      if (examVal && typeof examVal === "object" && !Array.isArray(examVal)) {
        merged[examKey] = { ...(merged[examKey] || {}), ...examVal };
      } else if (examVal !== undefined && examVal !== null && examVal !== "") {
        merged[examKey] = examVal;
      }
    });
  });
  return Object.keys(merged).length ? merged : null;
};

const studentName = (student) =>
  [student?.stdName, student?.stdFather, student?.stdSurname].filter(Boolean).join(" ").trim() ||
  student?.name ||
  "Unnamed student";

const attendanceTotals = (summary = {}) => {
  const total = (key) =>
    MONTHS.reduce((sum, month) => sum + (Number(summary?.[key]?.[month]) || 0), 0);
  const present = total("Present");
  const absent = total("Absent");
  const working = total("Working") || present + absent;
  return {
    present,
    absent,
    working,
    percentage: working ? Math.round((present / working) * 100) : 0,
  };
};

const hasContent = (value) => {
  if (Array.isArray(value)) return value.some(hasContent);
  if (value && typeof value === "object") return Object.values(value).some(hasContent);
  if (typeof value === "boolean") return value;
  return value !== null && value !== undefined && String(value).trim() !== "";
};

const getRecordStatus = (record = {}) => {
  if (record.review?.status === "approved" || record.status === "reviewed") return "reviewed";
  if (["completed", "in-progress", "draft"].includes(record.status)) return record.status;
  return record.updatedAt || hasContent(record.manual) ? "draft" : "not-started";
};

const sumNumericFields = (obj = {}) =>
  Object.entries(obj || {}).reduce((acc, [key, val]) => {
    if (key === "Total" || key === "total") return acc;
    const num = Number(val);
    return Number.isFinite(num) ? acc + num : acc;
  }, 0);

const summarizeAcademicResults = (data) => {
  const rows = [];
  const exams = new Set();
  const nondi = {
    specialEntries: [],
    interestsAndHobbies: [],
    necessaryCorrections: [],
  };
  let totalObtained = 0;
  let totalOutOf = 0;
  let hasNumericTotals = false;

  const pushNondi = (examName, entry) => {
    if (!entry || typeof entry !== "object") return;
    if (hasContent(entry.specialEntries)) {
      nondi.specialEntries.push(`${examName}: ${String(entry.specialEntries).trim()}`);
    }
    if (hasContent(entry.interestsAndHobbies)) {
      nondi.interestsAndHobbies.push(`${examName}: ${String(entry.interestsAndHobbies).trim()}`);
    }
    if (hasContent(entry.necessaryCorrections)) {
      nondi.necessaryCorrections.push(`${examName}: ${String(entry.necessaryCorrections).trim()}`);
    }
  };

  if (data && typeof data === "object" && !Array.isArray(data)) {
    Object.entries(data).forEach(([examName, examData]) => {
      if (!examData || typeof examData !== "object") {
        if (examData !== null && examData !== undefined && String(examData).trim() !== "") {
          rows.push({
            label: examName,
            exam: examName,
            subject: "Overall",
            details: "—",
            value: String(examData),
          });
        }
        return;
      }

      if (examData.nondi) {
        pushNondi(examName, examData.nondi);
      }

      Object.entries(examData).forEach(([subjectKey, subjectVal]) => {
        if (subjectKey === "nondi" || subjectVal === null || subjectVal === undefined) return;
        const subjectName =
          (typeof subjectVal === "object" && (subjectVal.subject || subjectVal.subjectName)) ||
          subjectKey.replace(/_/g, " ");

        if (typeof subjectVal === "object" && (subjectVal.Akarik || subjectVal.Sanklik)) {
          exams.add(examName);
          const akarik =
            subjectVal.Akarik?.Total !== undefined
              ? Number(subjectVal.Akarik.Total) || 0
              : sumNumericFields(subjectVal.Akarik);
          const sanklik =
            subjectVal.Sanklik?.Total !== undefined
              ? Number(subjectVal.Sanklik.Total) || 0
              : sumNumericFields(subjectVal.Sanklik);
          const obtained = akarik + sanklik;
          totalObtained += obtained;
          hasNumericTotals = true;
          rows.push({
            label: `${examName} / ${subjectName}`,
            exam: examName,
            subject: subjectName,
            details: `Akarik: ${akarik} · Sanklik: ${sanklik}`,
            value: String(obtained),
          });
          return;
        }

        const scoreKeys = [
          "obtainMarks",
          "obtainedMarks",
          "marksObtained",
          "total",
          "marks",
          "score",
          "grade",
          "result",
        ];
        const scoreKey =
          typeof subjectVal === "object" &&
          scoreKeys.find((key) => subjectVal[key] !== undefined && typeof subjectVal[key] !== "object");

        if (scoreKey) {
          exams.add(examName);
          const rawScore = subjectVal[scoreKey];
          const numericScore = Number(rawScore);
          const outOf = Number(
            subjectVal.outOf ?? subjectVal.maxMarks ?? subjectVal.totalMarks ?? subjectVal.fullMarks
          );
          if (Number.isFinite(numericScore)) {
            totalObtained += numericScore;
            hasNumericTotals = true;
            if (Number.isFinite(outOf) && outOf > 0) totalOutOf += outOf;
          }
          const detailParts = [
            subjectVal.writtenMarks !== undefined ? `Written: ${subjectVal.writtenMarks}` : "",
            subjectVal.oralMarks !== undefined ? `Oral: ${subjectVal.oralMarks}` : "",
            subjectVal.internal !== undefined ? `Internal: ${subjectVal.internal}` : "",
            subjectVal.practical !== undefined ? `Practical: ${subjectVal.practical}` : "",
            subjectVal.graceMarks ? `Grace: ${subjectVal.graceMarks}` : "",
            subjectVal.grade && scoreKey !== "grade" ? `Grade: ${subjectVal.grade}` : "",
          ].filter(Boolean);
          const valueDisplay =
            Number.isFinite(outOf) && outOf > 0 && scoreKey !== "grade"
              ? `${rawScore} / ${outOf}`
              : String(rawScore);
          rows.push({
            label: `${examName} / ${subjectName}`,
            exam: examName,
            subject: subjectName,
            details: detailParts.length ? detailParts.join(" · ") : "—",
            value: valueDisplay,
          });
          return;
        }

        if (typeof subjectVal !== "object") {
          exams.add(examName);
          rows.push({
            label: `${examName} / ${subjectName}`,
            exam: examName,
            subject: subjectName,
            details: "—",
            value: String(subjectVal),
          });
          return;
        }

        Object.entries(subjectVal).forEach(([subKey, subVal]) => {
          if (subVal !== null && subVal !== undefined && typeof subVal !== "object" && String(subVal).trim() !== "") {
            exams.add(examName);
            rows.push({
              label: `${examName} / ${subjectName} / ${subKey}`,
              exam: examName,
              subject: `${subjectName} (${subKey})`,
              details: "—",
              value: String(subVal),
            });
          }
        });
      });
    });
  }

  return {
    rows: rows.filter((row) => row.label && row.value !== ""),
    overall: {
      examCount: exams.size,
      subjectCount: rows.length,
      totalObtained: hasNumericTotals ? totalObtained : null,
      totalOutOf: totalOutOf > 0 ? totalOutOf : null,
      percentage:
        hasNumericTotals && totalOutOf > 0 ? Math.round((totalObtained / totalOutOf) * 100) : null,
      nondi: {
        specialEntries: nondi.specialEntries.join("\n"),
        interestsAndHobbies: nondi.interestsAndHobbies.join("\n"),
        necessaryCorrections: nondi.necessaryCorrections.join("\n"),
      },
    },
  };
};

const getMarksRows = (data) => summarizeAcademicResults(data).rows;

const sectionHasData = (index, manual = DEFAULT_MANUAL, student = {}, autoData = {}) => {
  student = student || {};
  const profileName =
    [student?.stdName, student?.stdFather, student?.stdSurname].filter(Boolean).join(" ").trim() ||
    student?.name ||
    "";
  const profileValues = (fields) => fields.some((field) => hasContent(field));
  switch (index) {
    case 0:
      return Boolean(student?.srNo);
    case 1:
      return profileValues([
        profileName, student.dob, student.gender, student.birthPlace, student.motherTongue,
        student.motherTounge, student.bloodGroup, composeStudentAddress(student),
        manual.profile?.fullName, manual.profile?.dateOfBirth, manual.profile?.gender,
        manual.profile?.address, manual.profile?.bloodGroup,
      ]);
    case 2:
      return profileValues([
        student.stdFather, student.stdMother, student.guardianName, student.mobileNo,
        student.fMobile, student.mMobile, student.adharmobileNo, student.parentMobile,
        manual.profile?.fatherName, manual.profile?.motherName, manual.profile?.guardianName,
        manual.profile?.contactNumber,
      ]);
    case 3:
      return profileValues([
        student.registerNo, student.admissionDate, student.dateOfAdmission,
        student.previousSchool, student.prevSchool, student.previousClass, student.prevClass,
        student.progressionHistory, manual.profile?.admissionNumber,
        manual.profile?.previousSchool, manual.academicHistory,
      ]);
    case 4:
      return getMarksRows(autoData.marks).length > 0 || hasContent(manual.learning);
    case 5:
      return attendanceTotals(autoData.attendance || {}).working > 0;
    case 6:
      return hasContent(manual.governmentFacilities) || manual.governmentFacilitiesNoData;
    case 7:
      return hasContent(manual.health);
    case 8:
      return hasContent(manual.activities) || manual.noActivities;
    case 9:
      return hasContent(manual.behaviour);
    case 10:
      return hasContent(manual.observations);
    case 11:
      return hasContent(manual.documents) || manual.noRequiredDocuments;
    case 12:
      return hasContent(manual.annual);
    default:
      return false;
  }
};

const sectionStatus = (index, completedSections, manual, student, autoData) => {
  const hasData = sectionHasData(index, manual, student, autoData);
  if (completedSections.includes(index) && sectionCanComplete(index, manual, student, autoData)) return "completed";
  return hasData ? "draft" : "not-started";
};

const sectionCanComplete = (index, manual = DEFAULT_MANUAL, student = {}, autoData = {}) => {
  student = student || {};
  const profileName =
    [student?.stdName, student?.stdFather, student?.stdSurname].filter(Boolean).join(" ").trim() ||
    student?.name ||
    manual.profile?.fullName;
  const hasProfileValue = (source, manualValue) => hasContent(source) || hasContent(manualValue);
  const familyName =
    student.stdFather || student.fatherName || student.stdMother || student.motherName ||
    student.guardianName || manual.profile?.fatherName || manual.profile?.motherName ||
    manual.profile?.guardianName;
  const familyContact =
    student.mobileNo || student.fMobile || student.mMobile || student.adharmobileNo ||
    student.parentMobile || student.contactNo || manual.profile?.contactNumber;
  switch (index) {
    case 0:
      return Boolean(
        student.srNo &&
        profileName &&
        (student.currentClass || manual.profile?.currentClass)
      );
    case 1:
      return Boolean(
        profileName &&
        hasProfileValue(student.dob, manual.profile?.dateOfBirth) &&
        hasProfileValue(student.gender, manual.profile?.gender)
      );
    case 2:
      return Boolean(familyName && familyContact);
    case 3:
      return Boolean(student.registerNo || student.admissionNo || manual.profile?.admissionNumber);
    case 4:
      return getMarksRows(autoData.marks).length > 0 ||
        Boolean(manual.learning?.learningOutcomes && (
          manual.learning?.teacherRemarks ||
          manual.learning?.readingSkills ||
          manual.learning?.writingSkills ||
          manual.learning?.mathematicsSkills
        ));
    case 5:
      return attendanceTotals(autoData.attendance || {}).working > 0;
    case 6:
      return manual.governmentFacilitiesNoData ||
        (manual.governmentFacilities?.length > 0 &&
          manual.governmentFacilities.every((row) => hasContent(row.name)));
    case 7:
      return Boolean(
        manual.health?.noKnownConcerns ||
        manual.health?.checkupDate ||
        manual.health?.observations ||
        manual.health?.remarks
      );
    case 8:
      return manual.noActivities ||
        (manual.activities?.length > 0 &&
          manual.activities.every((activity) => hasContent(activity.name) && hasContent(activity.date)));
    case 9:
      return ["discipline", "communication", "leadership", "confidence", "teamwork", "socialBehaviour"]
        .every((field) => hasContent(manual.behaviour?.[field]));
    case 10:
      return Boolean(manual.observations?.strengths && manual.observations?.improvement);
    case 11:
      return manual.noRequiredDocuments ||
        (manual.documents?.length > 0 &&
          manual.documents.every((row) => hasContent(row.name) && hasContent(row.status)));
    case 12:
      return Boolean(
        manual.annual?.academicSummary &&
        manual.annual?.attendanceSummary &&
        manual.annual?.development &&
        manual.annual?.teacherRemarks &&
        (student.classTeacher || student.classTeacherName || student.teacherName || manual.annual?.classTeacher)
      );
    default:
      return false;
  }
};

const calculateCompletion = (completedSections = []) => {
  const completed = new Set(completedSections.map(Number));
  const visibleCompletedCount = VISIBLE_SECTION_INDEXES.filter((index) => completed.has(index)).length;
  return Math.round((visibleCompletedCount / VISIBLE_SECTION_INDEXES.length) * 100);
};

const fieldIconFor = (label) => {
  const normalized = String(label || "").toLowerCase();
  if (/(place|location)/.test(normalized)) return FaMapMarkerAlt;
  if (/(date|birth)/.test(normalized)) return FaCalendarAlt;
  if (/(gender|sex)/.test(normalized)) return FaVenusMars;
  if (/(address|home)/.test(normalized)) return FaHome;
  if (/(language|tongue)/.test(normalized)) return FaLanguage;
  if (/blood/.test(normalized)) return FaTint;
  if (/(class|grade|education|academic)/.test(normalized)) return FaGraduationCap;
  if (/(division|section|achievement|award|activity)/.test(normalized)) return FaAward;
  if (/(phone|contact|mobile)/.test(normalized)) return FaPhone;
  if (/(occupation|work|job)/.test(normalized)) return FaBriefcase;
  if (/(health|medical|height|weight|vision|hearing)/.test(normalized)) return FaHeartbeat;
  if (/(attendance|present|absent)/.test(normalized)) return FaCalendarAlt;
  if (/(name|student|guardian|parent|family|teacher)/.test(normalized)) return FaUser;
  return FaFileAlt;
};

const Field = ({ label, value, onChange, type = "text", placeholder = "", readOnly = false }) => {
  const Icon = fieldIconFor(label);
  return (
    <label className="scr-field">
      <span className="scr-field-icon"><Icon aria-hidden="true" /></span>
      <span className="scr-field-label">{formatLabel(label)}</span>
      <input
        type={type}
        value={value || ""}
        placeholder={placeholder}
        readOnly={readOnly}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </label>
  );
};

const TextField = ({ label, value, onChange, placeholder = "", rows = 3, readOnly = false }) => {
  const Icon = fieldIconFor(label);
  return (
    <label className="scr-field scr-field-wide">
      <span className="scr-field-icon"><Icon aria-hidden="true" /></span>
      <span className="scr-field-label">{formatLabel(label)}</span>
      <textarea
        value={value || ""}
        placeholder={placeholder}
        rows={rows}
        readOnly={readOnly}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </label>
  );
};

const StudentCumulativeRecord = () => {
  const language = localStorage.getItem("language") || "English";
  const isMarathi = language !== "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const status = localStorage.getItem("userStatus") || "";
  const role = (localStorage.getItem("role") || "").toLowerCase();
  const userName = localStorage.getItem("userName") || role || "Teacher";
  const isAdmin = status === ADMIN_STATUS || role === "admin";
  const hasPagePermission = (() => {
    try {
      return JSON.parse(localStorage.getItem("selectedPages") || "[]").includes(
        "/student-cumulative-record"
      );
    } catch (error) {
      console.error("Could not read the user's page permissions:", error);
      return false;
    }
  })();
  const isHeadmaster = role === "headmaster" || role === "principal" || role === "hm";
  const canView = isAdmin || isHeadmaster || hasPagePermission;
  const canEdit = isAdmin || hasPagePermission;
  const canReview = isAdmin || isHeadmaster;
  const [assignedClass] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("assignedclass") || "{}");
    } catch (error) {
      console.error("Could not read the user's class assignments:", error);
      return {};
    }
  });
  const [baseYear, setBaseYear] = useState(currentAcademicYear());

  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [school, setSchool] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [filterYear, setFilterYear] = useState(baseYear);
  const [filterClass, setFilterClass] = useState("");
  const [filterDivision, setFilterDivision] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createYear, setCreateYear] = useState(baseYear);
  const [createClass, setCreateClass] = useState("");
  const [createDivision, setCreateDivision] = useState("");
  const [createSearch, setCreateSearch] = useState("");
  const [selectedCreateStudent, setSelectedCreateStudent] = useState(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState("");
  const [activeStudent, setActiveStudent] = useState(null);
  const [viewOnlyRecord, setViewOnlyRecord] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [recordYear, setRecordYear] = useState(baseYear);
  const [manual, setManual] = useState(DEFAULT_MANUAL);
  const [completedSections, setCompletedSections] = useState([]);
  const [recordStatus, setRecordStatus] = useState("draft");
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [recordLoading, setRecordLoading] = useState(false);
  const [autoData, setAutoData] = useState({ marks: null, attendance: null });
  const [autoError, setAutoError] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMessage, setPdfMessage] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [generateOnPreview, setGenerateOnPreview] = useState(false);
  const [sectionPickerOpen, setSectionPickerOpen] = useState(false);
  const [selectedPdfSections, setSelectedPdfSections] = useState(VISIBLE_SECTION_INDEXES);
  const pdfRef = useRef(null);
  const sectionContentRef = useRef(null);
  const shouldScrollToSectionRef = useRef(false);
  const manualSnapshotRef = useRef("");

  const isAssignedStudent = useCallback(
    (student, year) => {
      if (isAdmin || isHeadmaster || !Object.keys(assignedClass || {}).length) return true;
      const assignedDivisions = assignedClass?.[year]?.[student.currentClass]?.division;
      return Boolean(
        assignedDivisions &&
          assignedDivisions[student.division] &&
          Object.keys(assignedDivisions[student.division]).length
      );
    },
    [assignedClass, isAdmin, isHeadmaster]
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        let studentProfileError = "";
        const [cloudStudents, savedRecords, schoolData, localStudents, defaultSettings] = await Promise.all([
          databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/studentData`).catch((error) => {
            console.warn("Student profiles could not be loaded from Firebase:", error);
            studentProfileError = error.message;
            return null;
          }),
          databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}`).catch((error) => {
            console.warn("Cumulative records could not be loaded from Firebase:", error);
            throw error;
          }),
          databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/schoolData`).catch((error) => {
            console.warn("School details could not be loaded from Firebase:", error);
            return null;
          }),
          readLocalStore("studentData").catch((error) => {
            console.warn("Local student profiles could not be read:", error);
            return [];
          }),
          databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/defaultSettings`).catch((error) => {
            console.warn("Default academic year could not be loaded:", error);
            return null;
          }),
        ]);
        if (!active) return;
        const academicYear = defaultSettings?.defaultYear || currentAcademicYear();
        setBaseYear(academicYear);
        setFilterYear(academicYear);
        setRecordYear(academicYear);
        setCreateYear(academicYear);
        const profileRows = normalizeStudents(cloudStudents);
        const localRows = normalizeStudents(localStudents);
        const mergedStudents = mergeStudentLists(profileRows, localRows);
        setStudents(mergedStudents);
        setRecords(savedRecords || {});
        setSchool({
          ...(schoolData || {}),
          schoolName: schoolData?.schoolName || localStorage.getItem("schoolName") || "",
        });
        if (!profileRows.length && !localRows.length && studentProfileError) {
          setLoadError(`Student profiles could not be reached: ${studentProfileError}`);
        }
      } catch (error) {
        if (active) {
          setLoadError(`Unable to load cumulative records: ${error.message}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    if (!canView) {
      setLoading(false);
    } else if (!udiseNumber) {
      setLoading(false);
      setLoadError("School account is missing. Please sign in again.");
    } else {
      load();
    }
    return () => {
      active = false;
    };
  }, [udiseNumber, canView]);

  const classes = CLASS_OPTIONS;
  const divisions = DIVISION_OPTIONS;
  const years = useMemo(() => previousAcademicYears(baseYear), [baseYear]);

  const createClasses = useMemo(
    () => [
      ...new Set(
        students
          .filter((student) => isAssignedStudent(student, createYear))
          .map((student) => student.currentClass)
          .filter(Boolean)
      ),
    ].sort(),
    [students, createYear, isAssignedStudent]
  );
  const createDivisions = useMemo(
    () => [
      ...new Set(
        students
          .filter((student) =>
            isAssignedStudent(student, createYear) &&
            (!createClass || student.currentClass === createClass)
          )
          .map((student) => student.division)
          .filter(Boolean)
      ),
    ].sort(),
    [students, createYear, createClass, isAssignedStudent]
  );
  const createStudentMatches = useMemo(
    () => {
      if (!createClass || !createDivision) return [];
      return students.filter((student) => {
        const search = createSearch.trim().toLowerCase();
        return (
          isAssignedStudent(student, createYear) &&
          student.currentClass === createClass &&
          student.division === createDivision &&
          (!search ||
            studentName(student).toLowerCase().includes(search) ||
            String(student.registerNo || student.admissionNo || "").toLowerCase().includes(search))
        );
      });
    },
    [students, createYear, createClass, createDivision, createSearch, isAssignedStudent]
  );

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const query = searchQuery.trim().toLowerCase();
        const matchesQuery =
          !query ||
          studentName(student).toLowerCase().includes(query) ||
          String(student.registerNo || student.admissionNo || "").toLowerCase().includes(query) ||
          String(student.srNo || "").toLowerCase().includes(query);
        return (
          isAssignedStudent(student, filterYear) &&
          (!filterClass || student.currentClass === filterClass) &&
          (!filterDivision || student.division === filterDivision) &&
          matchesQuery
        );
      }),
    [students, filterClass, filterDivision, filterYear, searchQuery, isAssignedStudent]
  );
  const hasClassDivisionSelection = Boolean(filterClass && filterDivision);

  const sortedStudents = useMemo(() => {
    return [...filteredStudents].sort((left, right) => {
      if (sortBy === "id") {
        return String(left.srNo || "").localeCompare(String(right.srNo || ""), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      if (sortBy === "class") {
        const leftClass = `${left.currentClass || ""} ${left.division || ""}`;
        const rightClass = `${right.currentClass || ""} ${right.division || ""}`;
        return leftClass.localeCompare(rightClass, undefined, { numeric: true });
      }
      return studentName(left).localeCompare(studentName(right), undefined, {
        sensitivity: "base",
      });
    });
  }, [filteredStudents, sortBy]);

  const pageCount = Math.max(1, Math.ceil(sortedStudents.length / pageSize));
  const pageStudents = sortedStudents.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [filterYear, filterClass, filterDivision, searchQuery, sortBy]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const loadStudentRecord = useCallback(
    async (student, year, mode = "edit", storedOverride) => {
      if (!isAssignedStudent(student, year)) {
        setNotice("This student is outside your assigned class or division.");
        return false;
      }
      setActiveStudent(student);
      setViewOnlyRecord(mode === "view");
      setRecordYear(year);
      setActiveSection(0);
      setRecordLoading(true);
      setAutoError("");
      setAutoData({ marks: null, attendance: null });
      setNotice("");
      const stored = storedOverride === undefined ? records[student.srNo]?.[year] : storedOverride;
      const baseManual = {
        ...DEFAULT_MANUAL,
        ...(stored?.manual || {}),
        profile: { ...DEFAULT_MANUAL.profile, ...(stored?.manual?.profile || {}) },
        learning: { ...DEFAULT_MANUAL.learning, ...(stored?.manual?.learning || {}) },
        health: { ...DEFAULT_MANUAL.health, ...(stored?.manual?.health || {}) },
        observations: { ...DEFAULT_MANUAL.observations, ...(stored?.manual?.observations || {}) },
        annual: { ...DEFAULT_MANUAL.annual, ...(stored?.manual?.annual || {}) },
      };
      setManual(baseManual);
      manualSnapshotRef.current = JSON.stringify(baseManual);
      const legacyCompleted =
        stored && ["completed", "reviewed"].includes(getRecordStatus(stored));
      setCompletedSections(
        Array.isArray(stored?.completedSections)
          ? stored.completedSections.map(Number).filter((index) => index >= 0 && index < SECTION_NAMES.length)
          : legacyCompleted
            ? VISIBLE_SECTION_INDEXES
            : []
      );
      setRecordStatus(getRecordStatus(stored));
      setReviewRemarks(stored?.review?.remarks || "");
      try {
        const sanitizedYear = String(year).replace(/[.#$/[\]]/g, "_");
        const [
          cloudStudent,
          localStudentsList,
          marksResult,
          cbseResult,
          icseResult,
          weightYearData,
          attendance,
        ] = await Promise.all([
          databaseRequest(
            `schoolRegister/${safeKey(udiseNumber)}/studentData/${safeKey(student.srNo)}`
          ).catch(() => null),
          readLocalStore("studentData").catch(() => []),
          databaseRequest(
            `schoolRegister/${safeKey(udiseNumber)}/studentData/${safeKey(student.srNo)}/result/${safeKey(year)}`
          ).catch(() => null),
          databaseRequest(
            `schoolRegister/${safeKey(udiseNumber)}/studentData/${safeKey(student.srNo)}/cbseResult/${safeKey(year)}`
          ).catch(() => null),
          databaseRequest(
            `schoolRegister/${safeKey(udiseNumber)}/studentData/${safeKey(student.srNo)}/icseResult/${safeKey(year)}`
          ).catch(() => null),
          databaseRequest(
            `schoolRegister/${safeKey(udiseNumber)}/studentData/${safeKey(student.srNo)}/weightandHeight/${safeKey(year)}`
          ).catch(() => null),
          fetchStudentAttendanceSummary({
            student,
            academicYear: year,
            udiseNumber,
          }).catch((error) => {
            console.warn("Student attendance summary could not be loaded:", error);
            return null;
          }),
        ]);
        const localMatch = (localStudentsList || []).find(
          (item) =>
            String(item?.srNo ?? item?.serialNo ?? item?.studentId ?? "") === String(student.srNo)
        );
        const freshStudent = mergeStudentRecords(localMatch, {
          ...student,
          ...(cloudStudent && typeof cloudStudent === "object" ? cloudStudent : {}),
        });
        setActiveStudent(freshStudent);
        setStudents((current) =>
          current.map((item) => (item.srNo === freshStudent.srNo ? freshStudent : item))
        );

        const allMarks = mergeMarksMaps(
          localMatch?.result?.[year],
          localMatch?.cbseResult?.[year],
          localMatch?.cbseResult?.[sanitizedYear],
          localMatch?.icseResult?.[year],
          freshStudent.result?.[year],
          freshStudent.cbseResult?.[year],
          freshStudent.cbseResult?.[sanitizedYear],
          freshStudent.icseResult?.[year],
          marksResult,
          cbseResult,
          icseResult
        );
        setAutoData({ marks: allMarks, attendance });

        const latestHW = extractLatestHeightWeight(
          weightYearData || freshStudent.weightandHeight?.[year] || localMatch?.weightandHeight?.[year]
        );
        const marksSummary = summarizeAcademicResults(allMarks);
        const attSummary = attendanceTotals(attendance || {});

        const hydratedManual = {
          ...baseManual,
          health: {
            ...baseManual.health,
            height: baseManual.health.height || latestHW.height,
            weight: baseManual.health.weight || latestHW.weight,
          },
          learning: {
            ...baseManual.learning,
            teacherRemarks:
              baseManual.learning.teacherRemarks || marksSummary.overall.nondi.specialEntries,
          },
          observations: {
            ...baseManual.observations,
            improvement:
              baseManual.observations.improvement || marksSummary.overall.nondi.necessaryCorrections,
            achievements:
              baseManual.observations.achievements || marksSummary.overall.nondi.interestsAndHobbies,
          },
          annual: {
            ...baseManual.annual,
            academicSummary:
              baseManual.annual.academicSummary ||
              (marksSummary.rows.length > 0
                ? `Evaluated across ${marksSummary.overall.examCount} exam(s), ${marksSummary.overall.subjectCount} subject entries${
                    marksSummary.overall.totalObtained !== null
                      ? ` (Total: ${marksSummary.overall.totalObtained}${
                          marksSummary.overall.totalOutOf ? ` / ${marksSummary.overall.totalOutOf}` : ""
                        }${marksSummary.overall.percentage !== null ? `, ${marksSummary.overall.percentage}%` : ""})`
                      : ""
                  }.`
                : ""),
            attendanceSummary:
              baseManual.annual.attendanceSummary ||
              (attSummary.working > 0
                ? `Present ${attSummary.present} of ${attSummary.working} working days (${attSummary.percentage}%).`
                : ""),
          },
        };
        setManual(hydratedManual);
        manualSnapshotRef.current = JSON.stringify(hydratedManual);
      } catch (error) {
        setAutoError(`Some linked data could not be loaded: ${error.message}`);
        setAutoData({ marks: null, attendance: null });
      } finally {
        setRecordLoading(false);
      }
      return true;
    },
    [records, udiseNumber, isAssignedStudent]
  );

  const updateManual = (section, field, value) => {
    setManual((current) => ({
      ...current,
      [section]: { ...(current[section] || {}), [field]: value },
    }));
  };

  const updateManualRow = (section, index, field, value) => {
    setManual((current) => ({
      ...current,
      [section]: (current[section] || []).map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      ),
    }));
  };

  const addManualRow = (section, row) => {
    setManual((current) => ({
      ...current,
      [section]: [...(current[section] || []), row],
      ...(section === "governmentFacilities" ? { governmentFacilitiesNoData: false } : {}),
      ...(section === "documents" ? { noRequiredDocuments: false } : {}),
    }));
  };

  const removeManualRow = (section, index) => {
    setManual((current) => ({
      ...current,
      [section]: (current[section] || []).filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const readManualRowAttachment = (section, index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice("Attachments must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateManualRow(section, index, "attachmentData", String(reader.result || ""));
      updateManualRow(section, index, "attachmentName", file.name);
    };
    reader.onerror = () => setNotice("The selected attachment could not be read.");
    reader.readAsDataURL(file);
  };

  const updateActivity = (index, field, value) => {
    setManual((current) => ({
      ...current,
      activities: current.activities.map((activity, activityIndex) =>
        activityIndex === index ? { ...activity, [field]: value } : activity
      ),
    }));
  };

  const addActivity = () => {
    setManual((current) => ({
      ...current,
      noActivities: false,
      activities: [
        ...(current.activities || []),
        { name: "", date: "", description: "", award: "", attachmentName: "", attachmentData: "" },
      ],
    }));
  };

  const removeActivity = (index) => {
    setManual((current) => ({
      ...current,
      activities: current.activities.filter((_, activityIndex) => activityIndex !== index),
    }));
  };

  const saveRecord = async (nextStatus, nextCompletedSections = completedSections) => {
    if (!activeStudent || !recordYear) {
      setNotice("Select a student and academic year before saving.");
      return false;
    }
    if (!canEdit && !isHeadmaster) {
      setNotice("You do not have permission to edit student cumulative records.");
      return false;
    }
    if (viewOnlyRecord) {
      setNotice("This Sanchika is open in view-only mode.");
      return false;
    }
    if (!isAssignedStudent(activeStudent, recordYear)) {
      setNotice("You can only update records for your assigned class and division.");
      return false;
    }
    if (recordYear !== baseYear && !isAdmin) {
      setNotice("Previous academic-year records are read-only to preserve history.");
      return false;
    }
    const preservingHeadmasterReview = isHeadmaster && !canEdit;
    if (nextStatus === "completed" && !preservingHeadmasterReview) {
      const incompleteSections = VISIBLE_SECTION_INDEXES
        .filter((index) =>
          sectionStatus(index, nextCompletedSections, manual, activeStudent, autoData) !== "completed"
        );
      if (incompleteSections.length) {
        setNotice("Mark every visible section complete before saving the Sanchika as completed.");
        moveToSection(incompleteSections[0]);
        return false;
      }
    }
    if (
      nextStatus === "completed" &&
      (manual.academicHistory || []).some(
        (row) => hasContent(row) && (!row.academicYear?.trim() || !row.class?.trim())
      )
    ) {
      setNotice("Complete the academic year and class for each academic-history row.");
      return false;
    }
    setSaveBusy(true);
    setNotice("");
    try {
      const key = safeKey(activeStudent.srNo);
      const yearKey = safeKey(recordYear);
      const existing =
        (await databaseRequest(
          `schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}/${key}/${yearKey}`
        )) || {};
      const changedAt = new Date().toISOString();
      const audit = {
        ...(existing.audit || {}),
        [String(Date.now())]: {
          action: preservingHeadmasterReview
            ? "headmaster remarks updated"
            : nextStatus === "completed"
              ? "completed"
              : "saved",
          by: userName,
          role: role || "teacher",
          at: changedAt,
        },
      };
      const updated = {
        ...existing,
        studentId: String(activeStudent.srNo),
        academicYear: recordYear,
        manual,
        status: nextStatus,
        completedSections: nextCompletedSections,
        completion: calculateCompletion(nextCompletedSections),
        updatedAt: changedAt,
        updatedBy: userName,
        audit,
        ...(nextStatus === "completed" && !preservingHeadmasterReview
          ? {
              review: {
                ...(existing.review || {}),
                status: "pending",
                by: userName,
                at: changedAt,
                remarks: "",
              },
            }
          : existing.review && preservingHeadmasterReview
            ? { review: existing.review }
            : existing.review
          ? {
              review: {
                ...existing.review,
                status: "needs-review",
                updatedAt: changedAt,
              },
            }
          : {}),
      };
      await databaseRequest(
        `schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}/${key}/${yearKey}`,
        "PUT",
        updated
      );
      setRecords((current) => ({
        ...current,
        [activeStudent.srNo]: {
          ...(current[activeStudent.srNo] || {}),
          [recordYear]: updated,
        },
      }));
      setCompletedSections(nextCompletedSections);
      setRecordStatus(nextStatus);
      manualSnapshotRef.current = JSON.stringify(manual);
      setNotice(
        preservingHeadmasterReview
          ? "Headmaster remarks saved."
          : nextStatus === "completed"
          ? "Sanchika completed and submitted for review."
          : nextStatus === "in-progress"
            ? "Section saved successfully."
            : "Draft saved successfully."
      );
      return true;
    } catch (error) {
      console.error("Unable to save student cumulative record:", error);
      setNotice(`Save failed: ${error.message}`);
      return false;
    } finally {
      setSaveBusy(false);
    }
  };

  const reviewRecord = async (approved) => {
    if (!canReview || !activeStudent) return;
    if (!approved && !reviewRemarks.trim()) {
      setNotice("Add a review remark before returning this record for correction.");
      return;
    }
    setSaveBusy(true);
    setNotice("");
    try {
      const key = safeKey(activeStudent.srNo);
      const yearKey = safeKey(recordYear);
      const existing =
        (await databaseRequest(
          `schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}/${key}/${yearKey}`
        )) || {};
      const changedAt = new Date().toISOString();
      const updated = {
        ...existing,
        status: approved ? "reviewed" : "in-progress",
        review: {
          status: approved ? "approved" : "needs-review",
          by: userName,
          at: changedAt,
          remarks: approved ? "" : reviewRemarks.trim(),
        },
        updatedAt: changedAt,
        audit: {
          ...(existing.audit || {}),
          [String(Date.now())]: {
            action: approved ? "approved" : "returned for changes",
            by: userName,
            role: role || "headmaster",
            at: changedAt,
          },
        },
      };
      await databaseRequest(
        `schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}/${key}/${yearKey}`,
        "PUT",
        updated
      );
      setRecords((current) => ({
        ...current,
        [activeStudent.srNo]: {
          ...(current[activeStudent.srNo] || {}),
          [recordYear]: updated,
        },
      }));
      setRecordStatus(updated.status);
      setReviewRemarks(updated.review.remarks);
      setNotice(approved ? "Record approved." : "Record returned for review.");
    } catch (error) {
      setNotice(`Review could not be saved: ${error.message}`);
    } finally {
      setSaveBusy(false);
    }
  };

  const showPdfPreview = (generate = false, sections = null) => {
    setSelectedPdfSections(sections || VISIBLE_SECTION_INDEXES);
    setGenerateOnPreview(generate);
    setPdfMessage("");
    setPreviewOpen(true);
    setSectionPickerOpen(false);
  };

  useLayoutEffect(() => {
    if (!previewOpen || !pdfRef.current) return undefined;
    const documentRoot = pdfRef.current;
    documentRoot.classList.add("scr-preview-paginated");
    documentRoot.querySelectorAll(".scr-preview-page-break").forEach((spacer) => spacer.remove());
    try {
      addPdfPageBreaks(documentRoot, documentRoot.ownerDocument, true);
    } catch (error) {
      console.error("PDF preview pagination failed:", error);
      setPdfMessage(`PDF preview could not be paginated: ${error.message}`);
    }

    return () => {
      documentRoot.querySelectorAll(".scr-preview-page-break").forEach((spacer) => spacer.remove());
      documentRoot.classList.remove("scr-preview-paginated");
    };
  }, [previewOpen, selectedPdfSections]);

  useEffect(() => {
    if (!previewOpen || !generateOnPreview || !pdfRef.current) return undefined;
    let cancelled = false;
    const generate = async () => {
      setPdfBusy(true);
      setPdfMessage("Preparing PDF…");
      try {
        const module = await import("html2pdf.js");
        if (cancelled || !pdfRef.current) return;
        const html2pdf = module.default || module;
        await html2pdf()
          .set({
            margin: [8, 8, 10, 8],
            filename: `${studentName(activeStudent).replace(/[\\/:*?"<>|]/g, "-")}-${recordYear}-cumulative-record.pdf`,
            image: { type: "jpeg", quality: 0.96 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              logging: false,
              onclone: (clonedDocument) => {
                const documentRoot = clonedDocument.querySelector(
                  ".html2pdf__container .scr-document"
                );
                if (!documentRoot) {
                  throw new Error("The PDF document could not be found while preparing page breaks.");
                }

                documentRoot.classList.remove("scr-preview-paginated");
                documentRoot.querySelectorAll(".scr-preview-page-break").forEach((spacer) => spacer.remove());
                addPdfPageBreaks(documentRoot, clonedDocument);
              },
            },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
            pagebreak: {
              mode: [],
            },
          })
          .from(pdfRef.current)
          .toPdf()
          .save();
        if (!cancelled) {
          setGenerateOnPreview(false);
          setPdfBusy(false);
          setPdfMessage("PDF generated successfully.");
        }
      } catch (error) {
        console.error("PDF generation failed:", error);
        setNotice(`PDF could not be generated: ${error.message}`);
        if (!cancelled) {
          setGenerateOnPreview(false);
          setPdfBusy(false);
          setPdfMessage(`PDF generation failed: ${error.message}`);
        }
      }
    };
    const timer = window.setTimeout(generate, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [previewOpen, generateOnPreview, activeStudent, recordYear]);

  const openPdfAction = async (generate = false) => {
    if (hasUnsavedChanges && !shouldReadOnly) {
      const saved = await saveRecord("in-progress");
      if (!saved) return;
    }
    showPdfPreview(generate);
  };

  const generateSelectedSections = async () => {
    if (hasUnsavedChanges && !shouldReadOnly) {
      const saved = await saveRecord("in-progress");
      if (!saved) return;
    }
    showPdfPreview(true, selectedPdfSections);
  };

  const startCreateSanchika = () => {
    setCreateYear(baseYear);
    setCreateClass("");
    setCreateDivision("");
    setCreateSearch("");
    setSelectedCreateStudent(null);
    setCreateError("");
    setCreateModalOpen(true);
  };

  const createOrOpenSanchika = async (student, targetYear, { fromModal = false } = {}) => {
    if (!student || createBusy) return false;
    setCreateBusy(true);
    if (fromModal) setCreateError("");
    else setLoadError("");
    try {
      const path = `schoolRegister/${safeKey(udiseNumber)}/${RECORD_NODE}/${safeKey(student.srNo)}/${safeKey(targetYear)}`;
      const now = new Date().toISOString();
      const initialRecord = {
        studentId: String(student.srNo),
        academicYear: targetYear,
        manual: DEFAULT_MANUAL,
        completedSections: [],
        completion: 0,
        status: "draft",
        createdAt: now,
        updatedAt: now,
        updatedBy: userName,
        audit: {
          [String(Date.now())]: {
            action: "created",
            by: userName,
            role: role || "teacher",
            at: now,
          },
        },
      };
      const { record: openedRecord, created } = await createRecordIfAbsent(path, initialRecord);
      setRecords((current) => ({
        ...current,
        [student.srNo]: {
          ...(current[student.srNo] || {}),
          [targetYear]: openedRecord,
        },
      }));
      const opened = await loadStudentRecord(student, targetYear, "edit", openedRecord);
      if (!opened) return false;
      if (fromModal) setCreateModalOpen(false);
      setNotice(
        !created
          ? "This student already has a Sanchika for the selected year. The existing record was opened."
          : "Sanchika created. Student admission details are loaded and the record is saved as a draft."
      );
      return true;
    } catch (error) {
      console.error("Could not create or open the Sanchika:", error);
      const message = `Unable to create the Sanchika: ${error.message}`;
      if (fromModal) setCreateError(message);
      else setLoadError(message);
      return false;
    } finally {
      setCreateBusy(false);
    }
  };

  const openCreateStudent = async () => {
    if (!createClass || !createDivision) {
      setCreateError("Select a class and division before choosing a student.");
      return;
    }
    if (
      !selectedCreateStudent ||
      selectedCreateStudent.currentClass !== createClass ||
      selectedCreateStudent.division !== createDivision ||
      createBusy
    ) {
      return;
    }
    await createOrOpenSanchika(selectedCreateStudent, createYear, { fromModal: true });
  };

  const selectedRecord = activeStudent ? records[activeStudent.srNo]?.[recordYear] || {} : {};
  const sectionStates = SECTION_NAMES.map((_, index) =>
    sectionStatus(index, completedSections, manual, activeStudent, autoData)
  );
  const activeVisibleSectionPosition = VISIBLE_SECTION_INDEXES.indexOf(activeSection);
  const completion = calculateCompletion(completedSections);
  const completedSectionCount = VISIBLE_SECTION_INDEXES.filter(
    (index) => sectionStates[index] === "completed"
  ).length;
  const hasUnsavedChanges = Boolean(
    activeStudent && JSON.stringify(manual) !== manualSnapshotRef.current
  );
  const historicalReadOnly = recordYear !== baseYear && !isAdmin;
  const shouldReadOnly = viewOnlyRecord || !canEdit || historicalReadOnly;
  const canSaveActiveSection = !viewOnlyRecord && !historicalReadOnly && (canEdit || (isHeadmaster && activeSection === 12));
  const createYearOptions = isAdmin ? years : [baseYear];
  const attendance = attendanceTotals(autoData.attendance || {});
  const academicSummaryData = useMemo(
    () => summarizeAcademicResults(autoData.marks),
    [autoData.marks]
  );
  const markRows = academicSummaryData.rows;

  useEffect(() => {
    if (!activeStudent || !hasUnsavedChanges) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [activeStudent, hasUnsavedChanges]);

  useEffect(() => {
    if (!shouldScrollToSectionRef.current) return;
    shouldScrollToSectionRef.current = false;
    window.requestAnimationFrame(() => {
      const top = sectionContentRef.current?.getBoundingClientRect().top + window.scrollY;
      if (Number.isFinite(top)) {
        window.scrollTo({ top: Math.max(0, top - 90), behavior: "smooth" });
      }
    });
  }, [activeSection]);

  const moveToSection = (sectionIndex) => {
    if (!VISIBLE_SECTION_INDEXES.includes(sectionIndex) || sectionIndex === activeSection) return;
    shouldScrollToSectionRef.current = true;
    setActiveSection(sectionIndex);
  };

  const moveToAdjacentSection = (offset) => {
    const currentPosition = VISIBLE_SECTION_INDEXES.indexOf(activeSection);
    const nextSection = VISIBLE_SECTION_INDEXES[currentPosition + offset];
    if (nextSection !== undefined) moveToSection(nextSection);
  };

  const saveCurrentSection = () => saveRecord("in-progress");

  const saveAndContinue = async () => {
    const nextCompletedSections = sectionCanComplete(activeSection, manual, activeStudent, autoData)
      ? [...new Set([...completedSections, activeSection])].sort((a, b) => a - b)
      : completedSections;
    const saved = await saveRecord("in-progress", nextCompletedSections);
    if (saved && VISIBLE_SECTION_INDEXES.indexOf(activeSection) < VISIBLE_SECTION_INDEXES.length - 1) {
      moveToAdjacentSection(1);
    }
  };

  const submitSanchika = () => {
    const nextCompletedSections = VISIBLE_SECTION_INDEXES.filter(
      (index) => completedSections.includes(index) || sectionCanComplete(index, manual, activeStudent, autoData)
    );
    return saveRecord("completed", nextCompletedSections);
  };

  const renderSection = (sectionIndex, printMode = false) => {
    const sectionTitle = isMarathi ? SECTION_NAMES_MR[sectionIndex] : SECTION_NAMES[sectionIndex];
    const displaySectionNumber = visibleSectionNumber(sectionIndex);
    const showHeading = !printMode;
    const editable = !printMode && !shouldReadOnly;
    const canEditField = (section, field) =>
      !printMode &&
      !viewOnlyRecord &&
      !historicalReadOnly &&
      (canEdit || (isHeadmaster && section === "annual" && field === "headmasterRemarks"));
    const profile = activeStudent || {};
    const profileName =
      [profile.stdName, profile.stdFather, profile.stdSurname].filter(Boolean).join(" ").trim() ||
      profile.name ||
      "";
    const profilePhoto = profile.stdPhoto || profile.studentPhoto || profile.photoUrl || profile.photo;
    const manualField = (section, field, label, type) => (
      <Field
        key={`${section}-${field}`}
        label={label}
        type={type || "text"}
        value={manual[section]?.[field]}
        readOnly={!canEditField(section, field)}
        onChange={(value) => updateManual(section, field, value)}
      />
    );
    const manualText = (section, field, label, placeholder) => (
      <TextField
        key={`${section}-${field}`}
        label={label}
        value={manual[section]?.[field]}
        readOnly={!canEditField(section, field)}
        placeholder={placeholder}
        onChange={(value) => updateManual(section, field, value)}
      />
    );
    const rootCheckbox = (field, label) => (
      <label className="scr-check-field">
        <input
          type="checkbox"
          checked={Boolean(manual[field])}
          disabled={!editable}
          onChange={(event) => setManual((current) => ({ ...current, [field]: event.target.checked }))}
        />
        <span>{label}</span>
      </label>
    );
    const sectionCheckbox = (section, field, label) => (
      <label className="scr-check-field">
        <input
          type="checkbox"
          checked={Boolean(manual[section]?.[field])}
          disabled={!editable}
          onChange={(event) => updateManual(section, field, event.target.checked)}
        />
        <span>{label}</span>
      </label>
    );
    const profileField = (field, label, sourceValue, type) => {
      const sourceHasValue = hasContent(sourceValue);
      return (
        <Field
          key={`profile-${field}`}
          label={label}
          type={type || "text"}
          value={sourceHasValue ? sourceValue : manual.profile?.[field]}
          readOnly={!canEditField("profile", field) || sourceHasValue}
          placeholder={
            !sourceHasValue && canEditField("profile", field) ? "Enter missing detail" : ""
          }
          onChange={(value) => updateManual("profile", field, value)}
        />
      );
    };
    const profileText = (field, label, sourceValue) => {
      const sourceHasValue = hasContent(sourceValue);
      return (
        <TextField
          key={`profile-${field}`}
          label={label}
          value={sourceHasValue ? sourceValue : manual.profile?.[field]}
          readOnly={!canEditField("profile", field) || sourceHasValue}
          placeholder={
            !sourceHasValue && canEditField("profile", field) ? "Enter missing detail" : ""
          }
          onChange={(value) => updateManual("profile", field, value)}
        />
      );
    };
    let content;

    switch (sectionIndex) {
      case 0:
        content = (
          <div className="scr-cover">
            <div className="scr-cover-school">
              {school.schoolLogo ? (
                <img src={school.schoolLogo} alt="School logo" className="scr-school-logo" />
              ) : (
                <div className="scr-school-monogram"><FaBookOpen /></div>
              )}
              <div>
                <h2>{school.schoolName || "School name"}</h2>
                <p>{school.address || "School address"}</p>
              </div>
            </div>
            <div className="scr-cover-title">
              <span>विद्यार्थी संचिका</span>
              <h1>Student Cumulative Record</h1>
              <p>Academic Year {recordYear}</p>
            </div>
            <div className="scr-cover-student">
              {profilePhoto ? (
                <img src={profilePhoto} alt={studentName(profile)} />
              ) : (
                <div className="scr-photo-placeholder">Student<br />photograph</div>
              )}
              <h2>{profileName || manual.profile?.fullName || "Unnamed student"}</h2>
              <p>Admission No. {profile.registerNo || profile.admissionNo || "—"}</p>
              <p>{profile.currentClass || "—"}{profile.division ? ` • ${profile.division}` : ""}</p>
            </div>
            <div className="scr-cover-footer">A record of learning, wellbeing and development</div>
          </div>
        );
        break;
      case 1:
        content = (
          <div className="scr-detail-grid">
            {profileField("fullName", "Full name", profileName)}
            {profileField("dateOfBirth", "Date of birth", profile.dob, "date")}
            {profileField("gender", "Gender", profile.gender)}
            {profileField("birthPlace", "Birth place", profile.birthPlace || profile.placeOfBirth)}
            {profileField("motherTongue", "Mother tongue", profile.motherTongue || profile.motherTounge)}
            {profileField("bloodGroup", "Blood group", profile.bloodGroup)}
            {profileText("address", "Address", composeStudentAddress(profile))}
            {profileField(
              "category",
              "Category",
              [profile.category, profile.caste, profile.subCaste].filter(Boolean).join(" / ")
            )}
            {profileField("currentClass", "Class", profile.currentClass)}
            {profileField("division", "Division", profile.division)}
          </div>
        );
        break;
      case 2:
        content = (
          <div className="scr-detail-grid">
            {profileField("fatherName", "Father's name", profile.stdFather || profile.fatherName)}
            {profileField("motherName", "Mother's name", profile.stdMother || profile.motherName)}
            {profileField("guardianName", "Guardian name", profile.guardianName)}
            {profileField("parentOccupation", "Parent occupation", composeParentOccupation(profile))}
            {profileField("parentEducation", "Parent education", composeParentEducation(profile))}
            {profileField(
              "contactNumber",
              "Contact number",
              profile.mobileNo ||
                profile.fMobile ||
                profile.mMobile ||
                profile.adharmobileNo ||
                profile.parentMobile ||
                profile.contactNo
            )}
            {profileText("familyDetails", "Family details", composeFamilyDetails(profile))}
            {profileField(
              "familyMembers",
              "Family members",
              profile.familyMembers || profile.numberOfFamilyMembers || profile.totalChildren,
              "number"
            )}
          </div>
        );
        break;
      case 3: {
        const history = profile.progressionHistory || profile.classHistory || profile.educationalHistory;
        content = (
          <>
            <h4 className="scr-subheading">Previous school information</h4>
            <div className="scr-detail-grid">
              {profileField("admissionDate", "Admission date", profile.admissionDate || profile.dateOfAdmission, "date")}
              {profileField("admissionNumber", "Admission number", profile.registerNo || profile.admissionNo)}
              {profileField("previousSchool", "Previous school", profile.previousSchool || profile.prevSchool || profile.lastSchool)}
              {profileField("previousClass", "Previous class", profile.previousClass || profile.prevClass)}
              {profileText("previousAcademicHistory", "Previous academic history", composePreviousAcademicHistory(profile))}
            </div>
            <h4 className="scr-subheading">Academic history from the student profile</h4>
            {Array.isArray(history) && history.length ? (
              <div className="scr-table-wrap">
                <table className="scr-table"><thead><tr><th>Academic year</th><th>Class</th><th>Result / remark</th></tr></thead>
                  <tbody>{history.map((item, index) => (
                    <tr key={`${item.academicYear || item.year || index}`}>
                      <td>{item.academicYear || item.year || "—"}</td>
                      <td>{item.currentClass || item.class || "—"}</td>
                      <td>{item.result || item.remark || "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : (
              <div className="scr-history-note">Current placement: {profile.currentClass || "—"}{profile.division ? ` / ${profile.division}` : ""}. Earlier progression is shown when present in the student profile.</div>
            )}
            <h4 className="scr-subheading">Academic history</h4>
            {editable && <button className="scr-button scr-button-light" type="button" onClick={() => addManualRow("academicHistory", { academicYear: "", class: "", result: "" })}><FaPlus /> Add academic year</button>}
            {!manual.academicHistory?.length ? <div className="scr-empty">Add previous year class and result details when available.</div> : manual.academicHistory.map((row, index) => (
              <div className="scr-activity-card" key={`academic-history-${index}`}>
                <div className="scr-activity-head"><strong>Academic year {index + 1}</strong>
                  {editable && <button className="scr-icon-button scr-danger" type="button" onClick={() => removeManualRow("academicHistory", index)} aria-label={`Remove academic year ${index + 1}`}><FaTrash /></button>}
                </div>
                <div className="scr-form-grid">
                  <Field label="Academic year" value={row.academicYear} readOnly={!editable} onChange={(value) => updateManualRow("academicHistory", index, "academicYear", value)} />
                  <Field label="Class / grade" value={row.class} readOnly={!editable} onChange={(value) => updateManualRow("academicHistory", index, "class", value)} />
                  <TextField label="Subject / result" value={row.result} readOnly={!editable} onChange={(value) => updateManualRow("academicHistory", index, "result", value)} />
                </div>
              </div>
            ))}
          </>
        );
        break;
      }
      case 4:
        content = (
          <>
            <div className="scr-auto-note"><FaCheck /> Examination results and overall performance are read from the student record for {recordYear}.</div>
            {recordLoading ? (
              <div className="scr-empty">Loading examination results…</div>
            ) : markRows.length ? (
              <>
                <div className="scr-attendance-cards">
                  <div><span>Exams recorded</span><strong>{academicSummaryData.overall.examCount}</strong></div>
                  <div><span>Subjects evaluated</span><strong>{academicSummaryData.overall.subjectCount}</strong></div>
                  <div>
                    <span>Total marks</span>
                    <strong>
                      {academicSummaryData.overall.totalObtained !== null
                        ? `${academicSummaryData.overall.totalObtained}${
                            academicSummaryData.overall.totalOutOf ? ` / ${academicSummaryData.overall.totalOutOf}` : ""
                          }`
                        : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Overall percentage</span>
                    <strong>{academicSummaryData.overall.percentage !== null ? `${academicSummaryData.overall.percentage}%` : "—"}</strong>
                  </div>
                </div>
                <div className="scr-table-wrap">
                  <table className="scr-table">
                    <thead>
                      <tr>
                        <th>Examination</th>
                        <th>Subject</th>
                        <th>Marks breakdown</th>
                        <th>Total / grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {markRows.slice(0, 100).map((row, index) => (
                        <tr key={`${row.label}-${index}`}>
                          <td>{row.exam}</td>
                          <td>{row.subject}</td>
                          <td>{row.details}</td>
                          <td><strong>{String(row.value)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {(academicSummaryData.overall.nondi.specialEntries ||
                  academicSummaryData.overall.nondi.interestsAndHobbies ||
                  academicSummaryData.overall.nondi.necessaryCorrections) && (
                  <div className="scr-detail-grid" style={{ marginTop: "1rem" }}>
                    {academicSummaryData.overall.nondi.specialEntries && (
                      <div className="scr-detail scr-field-wide">
                        <span>Special notes from Result</span>
                        <strong>{academicSummaryData.overall.nondi.specialEntries}</strong>
                      </div>
                    )}
                    {academicSummaryData.overall.nondi.interestsAndHobbies && (
                      <div className="scr-detail">
                        <span>Interests &amp; hobbies</span>
                        <strong>{academicSummaryData.overall.nondi.interestsAndHobbies}</strong>
                      </div>
                    )}
                    {academicSummaryData.overall.nondi.necessaryCorrections && (
                      <div className="scr-detail">
                        <span>Necessary corrections</span>
                        <strong>{academicSummaryData.overall.nondi.necessaryCorrections}</strong>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="scr-empty">No examination results are available for this academic year.</div>
            )}
            <h4 className="scr-subheading">Learning outcomes &amp; skills</h4>
            <div className="scr-form-grid">
              {manualText("learning", "learningOutcomes", "Learning outcomes")}
              {manualField("learning", "readingSkills", "Reading skills")}
              {manualField("learning", "writingSkills", "Writing skills")}
              {manualField("learning", "mathematicsSkills", "Mathematics skills")}
              {manualText("learning", "teacherRemarks", "Teacher remarks")}
            </div>
          </>
        );
        break;
      case 5:
        content = (
          <>
            <div className="scr-auto-note"><FaCheck /> Attendance is read from the existing attendance register.</div>
            <div className="scr-attendance-cards">
              <div><span>Working days</span><strong>{attendance.working}</strong></div>
              <div><span>Present days</span><strong>{attendance.present}</strong></div>
              <div><span>Absent days</span><strong>{attendance.absent}</strong></div>
              <div><span>Attendance</span><strong>{attendance.percentage}%</strong></div>
            </div>
            <div className="scr-table-wrap">
              <table className="scr-table"><thead><tr><th>Month</th><th>Working days</th><th>Present days</th><th>Absent days</th></tr></thead>
                <tbody>{MONTHS.map((month) => (
                  <tr key={month}><td>{month}</td><td>{autoData.attendance?.Working?.[month] || 0}</td>
                    <td>{autoData.attendance?.Present?.[month] || 0}</td><td>{autoData.attendance?.Absent?.[month] || 0}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </>
        );
        break;
      case 6:
        content = (
          <>
            {editable && <button className="scr-button scr-button-light" type="button" onClick={() => addManualRow("governmentFacilities", { name: "", details: "", remarks: "" })}><FaPlus /> Add facility</button>}
            {!manual.governmentFacilities?.length ? <div className="scr-empty">No government facilities recorded for this academic year.</div> : manual.governmentFacilities.map((row, index) => (
              <div className="scr-activity-card" key={`government-facility-${index}`}>
                <div className="scr-activity-head"><strong>Facility {index + 1}</strong>
                  {editable && <button className="scr-icon-button scr-danger" type="button" onClick={() => removeManualRow("governmentFacilities", index)} aria-label={`Remove facility ${index + 1}`}><FaTrash /></button>}
                </div>
                <div className="scr-form-grid">
                  <Field label="Facility / scheme" value={row.name} readOnly={!editable} onChange={(value) => updateManualRow("governmentFacilities", index, "name", value)} />
                  <TextField label="Benefit details" value={row.details} readOnly={!editable} onChange={(value) => updateManualRow("governmentFacilities", index, "details", value)} />
                  <TextField label="Teacher remarks" value={row.remarks} readOnly={!editable} onChange={(value) => updateManualRow("governmentFacilities", index, "remarks", value)} />
                </div>
              </div>
            ))}
            {rootCheckbox("governmentFacilitiesNoData", "Confirm no government facility or scheme was received this year")}
          </>
        );
        break;
      case 7:
        content = (
          <div className="scr-form-grid">
            {manualField("health", "height", "Height (cm)", "number")}
            {manualField("health", "weight", "Weight (kg)", "number")}
            {manualField("health", "vision", "Vision check-up")}
            {manualField("health", "hearing", "Hearing check-up")}
            {manualField("health", "checkupDate", "Medical check-up date", "date")}
            {manualText("health", "observations", "General health observations")}
            {manualText("health", "remarks", "Health remarks")}
            {sectionCheckbox("health", "noKnownConcerns", "No health concerns reported this year")}
          </div>
        );
        break;
      case 8:
        content = (
          <>
            {editable && <button className="scr-button scr-button-light" type="button" onClick={addActivity}><FaPlus /> Add activity</button>}
            {!manual.activities?.length ? <div className="scr-empty">No activities added for this academic year.</div> : manual.activities.map((activity, index) => (
              <div className="scr-activity-card" key={`activity-${index}`}>
                <div className="scr-activity-head"><strong>Activity {index + 1}</strong>
                  {editable && <button className="scr-icon-button scr-danger" type="button" onClick={() => removeActivity(index)} aria-label="Remove activity"><FaTrash /></button>}
                </div>
                <div className="scr-form-grid">
                  <Field label="Activity / category" value={activity.name} readOnly={!editable} onChange={(value) => updateActivity(index, "name", value)} />
                  <Field label="Date" type="date" value={activity.date} readOnly={!editable} onChange={(value) => updateActivity(index, "date", value)} />
                  <Field label="Award / achievement" value={activity.award} readOnly={!editable} onChange={(value) => updateActivity(index, "award", value)} />
                  <TextField label="Participation details" value={activity.description} readOnly={!editable} onChange={(value) => updateActivity(index, "description", value)} />
                  {editable && <label className="scr-field scr-field-wide"><span>Certificate / attachment (max 2 MB)</span>
                    <input type="file" accept="image/*,.pdf" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (file.size > 2 * 1024 * 1024) {
                        setNotice("Attachments must be 2 MB or smaller.");
                        event.target.value = "";
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        updateActivity(index, "attachmentData", String(reader.result || ""));
                        updateActivity(index, "attachmentName", file.name);
                      };
                      reader.onerror = () => setNotice("The selected attachment could not be read.");
                      reader.readAsDataURL(file);
                    }} />
                  </label>}
                  {activity.attachmentName && <div className="scr-attachment">{activity.attachmentName}</div>}
                </div>
              </div>
            ))}
            {rootCheckbox("noActivities", "Confirm no co-curricular activities were recorded this year")}
          </>
        );
        break;
      case 9: {
        const ratings = [
          ["discipline", "Discipline"],
          ["communication", "Communication skills"],
          ["leadership", "Leadership"],
          ["confidence", "Confidence"],
          ["teamwork", "Teamwork"],
          ["socialBehaviour", "Social behaviour"],
        ];
        content = (
          <div className="scr-form-grid">
            {ratings.map(([field, label]) => (
              <label className="scr-field" key={field}><span>{label}</span>
                <select disabled={!editable} value={manual.behaviour?.[field] || ""} onChange={(event) => updateManual("behaviour", field, event.target.value)}>
                  <option value="">Not rated</option><option>Developing</option><option>Satisfactory</option><option>Good</option><option>Very good</option><option>Excellent</option>
                </select>
              </label>
            ))}
            {manualText("behaviour", "observations", "Teacher observations")}
          </div>
        );
        break;
      }
      case 10:
        content = (
          <div className="scr-form-grid">
            {manualText("observations", "strengths", "Student strengths")}
            {manualText("observations", "improvement", "Areas requiring improvement")}
            {manualText("observations", "achievements", "Special achievements")}
            {manualText("observations", "difficulties", "Learning difficulties")}
            {manualText("observations", "guidance", "Individual guidance")}
            {manualText("observations", "remarks", "Teacher remarks")}
            {manualText("observations", "recommendations", "Recommendations for next academic year")}
          </div>
        );
        break;
      case 11:
        content = (
          <>
            {editable && <button className="scr-button scr-button-light" type="button" onClick={() => addManualRow("documents", { name: "", status: "Pending", date: "", remarks: "", attachmentName: "", attachmentData: "" })}><FaPlus /> Add document</button>}
            {!manual.documents?.length ? <div className="scr-empty">No required documents recorded for this academic year.</div> : manual.documents.map((row, index) => (
              <div className="scr-activity-card" key={`required-document-${index}`}>
                <div className="scr-activity-head"><strong>Document {index + 1}</strong>
                  {editable && <button className="scr-icon-button scr-danger" type="button" onClick={() => removeManualRow("documents", index)} aria-label={`Remove document ${index + 1}`}><FaTrash /></button>}
                </div>
                <div className="scr-form-grid">
                  <Field label="Document name" value={row.name} readOnly={!editable} onChange={(value) => updateManualRow("documents", index, "name", value)} />
                  <label className="scr-field"><span>Verification status</span>
                    <select disabled={!editable} value={row.status || "Pending"} onChange={(event) => updateManualRow("documents", index, "status", event.target.value)}>
                      <option>Pending</option><option>Received</option><option>Verified</option><option>Not applicable</option>
                    </select>
                  </label>
                  <Field label="Date" type="date" value={row.date} readOnly={!editable} onChange={(value) => updateManualRow("documents", index, "date", value)} />
                  <TextField label="Verification remarks" value={row.remarks} readOnly={!editable} onChange={(value) => updateManualRow("documents", index, "remarks", value)} />
                  {editable && <label className="scr-field scr-field-wide"><span>Attachment (max 2 MB)</span>
                    <input type="file" accept="image/*,.pdf" onChange={(event) => readManualRowAttachment("documents", index, event)} />
                  </label>}
                  {row.attachmentName && <div className="scr-attachment">{row.attachmentName}</div>}
                </div>
              </div>
            ))}
            {rootCheckbox("noRequiredDocuments", "Confirm no required documents are pending")}
          </>
        );
        break;
      case 12: {
        const classTeacherName =
          profile.classTeacher || profile.classTeacherName || profile.teacherName || "";
        content = (
          <div className="scr-form-grid">
            {manualText("annual", "academicSummary", "Academic progress summary")}
            {manualText("annual", "attendanceSummary", "Attendance summary")}
            {manualText("annual", "development", "Overall development")}
            {manualText("annual", "achievements", "Important achievements")}
            {manualText("annual", "teacherRemarks", "Teacher's final remarks")}
            <Field
              label="Class teacher name"
              value={classTeacherName || manual.annual?.classTeacher}
              readOnly={!editable || Boolean(classTeacherName)}
              onChange={(value) => updateManual("annual", "classTeacher", value)}
            />
            {manualText("annual", "headmasterRemarks", "Headmaster remarks")}
          </div>
        );
        break;
      }
      default:
        content = null;
    }

    const isFirstPrintSection =
      printMode && !selectedPdfSections.some((selectedIndex) => selectedIndex < sectionIndex);
    const section = (
      <section
        key={`section-${sectionIndex}`}
        className={`scr-record-section ${printMode ? "scr-print-section" : ""}${isFirstPrintSection ? " scr-print-section-first" : ""}`}
        data-section={displaySectionNumber}
      >
        {showHeading && (
          <div className="scr-section-heading">
            <span className="scr-section-number">{String(displaySectionNumber).padStart(2, "0")}</span>
            <div className="scr-section-title">
              <h3>{sectionTitle}</h3><p>{SECTION_DETAILS[sectionIndex].subtitle}</p>
            </div>
            <span className="scr-section-mode">
              {[1, 2, 3].includes(sectionIndex)
                ? "Auto-filled · blanks editable"
                : [4, 5].includes(sectionIndex)
                  ? "School data + teacher entry"
                  : "Teacher entry"}
            </span>
          </div>
        )}
        {content}
      </section>
    );

    if (!printMode) return section;

    return (
      <div
        key={`section-block-${sectionIndex}`}
        className={`scr-print-section-block${isFirstPrintSection ? " scr-print-section-block-first" : ""}`}
      >
        <h3 className="scr-print-heading" data-section={displaySectionNumber}>{sectionTitle}</h3>
        {section}
      </div>
    );
  };

  const renderPrintDocument = () => (
    <div className="scr-document" ref={pdfRef}>
      {VISIBLE_SECTION_INDEXES.map((index) =>
        selectedPdfSections.includes(index) ? renderSection(index, true) : null
      )}
      <div className="scr-signatures">
        <div><span>Class teacher signature</span></div>
        <div><span>Headmaster signature</span></div>
      </div>
      <div className="scr-document-footer">
        <span>विद्यार्थी संचिका | Student Cumulative Record</span><span>{recordYear}</span>
      </div>
    </div>
  );

  const closeRecord = () => {
    if (hasUnsavedChanges && !window.confirm("Discard unsaved changes and return to the dashboard?")) {
      return;
    }
    setActiveStudent(null);
    setViewOnlyRecord(false);
    setAutoData({ marks: null, attendance: null });
    manualSnapshotRef.current = "";
  };

  if (!canView) {
    return (
      <main className="scr-page main-content-of-page">
        <div className="scr-access-denied"><FaBookOpen /><h2>Access not granted</h2>
          <p>Ask your school administrator to grant access to Student Cumulative Records.</p>
        </div>
      </main>
    );
  }

  return (
    <main className={`scr-page main-content-of-page ${activeStudent ? "scr-has-record" : ""}`}>
      {!activeStudent ? (
        <>
          <header className="scr-page-header">
            <div className="scr-header-main">
              <div className="scr-heading-icon" aria-hidden="true"><FaBookOpen /></div>
              <div className="scr-page-heading">
                <div className="scr-eyebrow">STUDENT DEVELOPMENT</div>
                <h1>
                  विद्यार्थी संचिका
                  <span className="scr-title-divider" aria-hidden="true">|</span>
                  <span>Student Cumulative Record</span>
                </h1>
                <p>One year-wise record for each student, combining school data with teacher observations.</p>
              </div>
            </div>
            <div className="scr-header-actions">
              <span className="scr-header-year">
                <FaCalendarAlt aria-hidden="true" /> Academic Year: <strong>{filterYear}</strong>
              </span>
              <button type="button" className="scr-button scr-button-primary scr-create-button" disabled={!canEdit || loading} onClick={startCreateSanchika}>
                <FaPlus aria-hidden="true" /> Create New Sanchika
              </button>
            </div>
          </header>
          {loadError && <div className="scr-alert scr-alert-error">{loadError}</div>}
          {notice && <div className="scr-alert scr-alert-success" role="status">{notice}</div>}
          <section className="scr-list-card">
            <div className="scr-list-top">
              <div>
                <h2 id="scr-records-heading">Student records</h2>
                <p>Select a class and division to view, update, or export student cumulative records.</p>
              </div>
              <span className="scr-record-count">
                {loading
                  ? "Loading students…"
                  : hasClassDivisionSelection
                    ? `${filteredStudents.length} ${filteredStudents.length === 1 ? "student" : "students"}`
                    : "Select class & division"}
              </span>
            </div>
            <search className="scr-controls-panel" aria-label="Filter and sort student records">
              <div className="scr-filters">
                <label className="scr-filter">
                  <span>Academic year</span>
                  <div className="scr-select-wrap">
                    <select value={filterYear} onChange={(event) => setFilterYear(event.target.value)}>
                      {years.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                    <FaChevronDown aria-hidden="true" />
                  </div>
                </label>
                <label className="scr-filter">
                  <span>Class</span>
                  <div className="scr-select-wrap">
                    <select value={filterClass} onChange={(event) => {
                      setFilterClass(event.target.value);
                      setFilterDivision("");
                    }}>
                      <option value="">Select class</option>{classes.map((value) => <option key={value}>{value}</option>)}
                    </select>
                    <FaChevronDown aria-hidden="true" />
                  </div>
                </label>
                <label className="scr-filter">
                  <span>Division</span>
                  <div className="scr-select-wrap">
                    <select value={filterDivision} disabled={!filterClass} onChange={(event) => setFilterDivision(event.target.value)}>
                      <option value="">Select division</option>{divisions.map((value) => <option key={value}>{value}</option>)}
                    </select>
                    <FaChevronDown aria-hidden="true" />
                  </div>
                </label>
              </div>
              <div className="scr-table-toolbar">
                <label className="scr-toolbar-search">
                  <FaSearch aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search student by name or admission no."
                    aria-label="Search student by name or admission number"
                  />
                </label>
                <div className="scr-toolbar-actions">
                  <label className="scr-sort-field">
                    <span>Sort by</span>
                    <div className="scr-select-wrap">
                      <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                        <option value="name">Student name</option>
                        <option value="id">Student ID</option>
                        <option value="class">Class &amp; division</option>
                      </select>
                      <FaChevronDown aria-hidden="true" />
                    </div>
                  </label>
                  <button type="button" className="scr-button scr-button-light scr-clear-button" onClick={() => {
                    setFilterYear(baseYear);
                    setFilterClass("");
                    setFilterDivision("");
                    setSearchQuery("");
                    setSortBy("name");
                  }}>Clear filters</button>
                </div>
              </div>
            </search>
            <div className="scr-table-wrap scr-dashboard-table-wrap" tabIndex={0} role="region" aria-labelledby="scr-records-heading">
              <table className="scr-table scr-dashboard-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>ID</th>
                    <th>Class</th>
                    <th>Division</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? <tr><td colSpan="5"><div className="scr-empty"><div className="scr-empty-icon" aria-hidden="true"><FaBookOpen /></div><strong>Loading student records…</strong><span>Please wait while student data is fetched.</span></div></td></tr>
                        : !hasClassDivisionSelection ? <tr><td colSpan="5"><div className="scr-empty"><div className="scr-empty-icon" aria-hidden="true"><FaLayerGroup /></div><strong>Select a class and division</strong><span>Choose both filters above to display the students in that class.</span></div></td></tr>
                        : filteredStudents.length === 0 ? <tr><td colSpan="5"><div className="scr-empty"><div className="scr-empty-icon" aria-hidden="true"><FaUsers /></div><strong>No students found</strong><span>Try changing your filters or add students in the admission register.</span><button type="button" className="scr-button scr-button-primary" disabled={!canEdit} onClick={startCreateSanchika}><FaPlus aria-hidden="true" /> Create New Sanchika</button></div></td></tr>
                      : pageStudents.map((student) => {
                        const photo = student.stdPhoto || student.studentPhoto || student.photoUrl || student.photo;
                        return (
                          <tr key={student.srNo}>
                            <th scope="row" data-label="Student Name">
                              <div className="scr-student-cell">
                                {photo
                                  ? <img src={photo} alt="" />
                                  : <span className="scr-avatar">{studentName(student).split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
                                <div><strong>{studentName(student)}</strong></div>
                              </div>
                            </th>
                            <td data-label="ID">{student.srNo || "—"}</td>
                            <td data-label="Class">{student.currentClass || "—"}</td>
                            <td data-label="Division">{student.division || "—"}</td>
                            <td data-label="Action">
                              <div className="scr-row-actions">
                                <button
                                  className="scr-button scr-button-primary scr-row-create-button"
                                  type="button"
                                  disabled={createBusy || (!canEdit && !isHeadmaster) || (filterYear !== baseYear && !isAdmin)}
                                  aria-label={`Create Sanchika for ${studentName(student)}`}
                                  onClick={() => createOrOpenSanchika(student, filterYear)}
                                >
                                  <FaPlus aria-hidden="true" /> Create
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
            {!loading && hasClassDivisionSelection && filteredStudents.length > 0 && (
              <div className="scr-pagination">
                <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, sortedStudents.length)} of {sortedStudents.length} students</span>
                <div>
                  <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
                  <span>Page {page} of {pageCount}</span>
                  <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
                </div>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="scr-editor">
          <header className="scr-editor-header">
            <div className="scr-editor-brand">
              <button type="button" className="scr-back-button" aria-label="Back to students" onClick={closeRecord}>
                <FaArrowLeft aria-hidden="true" /> Back
              </button>
              <span className="scr-header-sep" aria-hidden="true" />
              <div className="scr-editor-student">
                {(activeStudent.stdPhoto || activeStudent.studentPhoto || activeStudent.photoUrl || activeStudent.photo)
                  ? <img src={activeStudent.stdPhoto || activeStudent.studentPhoto || activeStudent.photoUrl || activeStudent.photo} alt="" />
                  : <span className="scr-avatar">{studentName(activeStudent).split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
                <div>
                  <h1>{studentName(activeStudent)}</h1>
                  <p>{activeStudent.registerNo || activeStudent.admissionNo || `ID ${activeStudent.srNo}`} · {activeStudent.currentClass || "—"}{activeStudent.division ? ` / ${activeStudent.division}` : ""}</p>
                </div>
              </div>
            </div>
            <div className="scr-editor-actions">
              <button
                type="button"
                className="scr-button scr-button-light"
                disabled={!canSaveActiveSection || saveBusy}
                onClick={saveCurrentSection}
              >
                <FaSave aria-hidden="true" /> {saveBusy ? "Saving…" : "Save"}
              </button>
              <button type="button" className="scr-button scr-button-light" onClick={() => openPdfAction(false)}>
                <FaEye aria-hidden="true" /> Preview
              </button>
              <button type="button" className="scr-button scr-button-primary" disabled={saveBusy || pdfBusy} onClick={() => openPdfAction(true)}>
                <FaDownload aria-hidden="true" /> Download
              </button>
            </div>
          </header>
          {historicalReadOnly && <div className="scr-alert scr-alert-info">Previous academic-year record · read-only view</div>}
          {autoError && <div className="scr-alert scr-alert-error">{autoError}</div>}
          {notice && <div className="scr-alert scr-alert-success" role="status">{notice}</div>}
          <div className="scr-editor-layout">
            <div className="scr-section-content" ref={sectionContentRef}>
              <div className="scr-step-bar" aria-label={`Record progress: ${completion}% complete`}>
                <div className="scr-step-bar-top">
                  <div className="scr-step-info">
                    <span className="scr-step-pill">
                      {isMarathi
                        ? `पायरी ${activeVisibleSectionPosition + 1} / ${VISIBLE_SECTION_INDEXES.length}`
                        : `Step ${activeVisibleSectionPosition + 1} of ${VISIBLE_SECTION_INDEXES.length}`}
                    </span>
                    <label className="scr-step-jump">
                      <span className="scr-sr-only">Jump to section</span>
                      <div className="scr-select-wrap">
                        <select
                          aria-label="Jump to section"
                          value={activeSection}
                          onChange={(event) => moveToSection(Number(event.target.value))}
                        >
                          {VISIBLE_SECTION_INDEXES.map((index, position) => {
                            const done = sectionStates[index] === "completed";
                            const label = isMarathi ? SECTION_NAMES_MR[index] : SECTION_NAMES[index];
                            return (
                              <option key={SECTION_NAMES[index]} value={index}>
                                {String(position + 1).padStart(2, "0")}. {label}{done ? " ✓" : ""}
                              </option>
                            );
                          })}
                        </select>
                        <FaChevronDown aria-hidden="true" />
                      </div>
                    </label>
                  </div>
                  <div className="scr-step-summary">
                    <strong>{completion}% {isMarathi ? "पूर्ण" : "complete"}</strong>
                    <span>{completedSectionCount} of {VISIBLE_SECTION_INDEXES.length} sections completed</span>
                  </div>
                </div>
                <span className="scr-progress-track"><i style={{ width: `${completion}%` }} /></span>
              </div>
              <div className="scr-active-section">{renderSection(activeSection)}</div>
              {selectedRecord.review?.status && <div className={`scr-review-state scr-review-${selectedRecord.review.status}`}>
                Review: {selectedRecord.review.status === "approved" ? "Approved" : "Needs changes"} · {selectedRecord.review.by || ""}
              </div>}
              {selectedRecord.review?.remarks && !canReview && (
                <div className="scr-alert scr-alert-info" role="status">
                  Headmaster remarks: {selectedRecord.review.remarks}
                </div>
              )}
              {canReview && recordStatus === "completed" && !viewOnlyRecord && (
                <label className="scr-field scr-review-remarks">
                  <span>Review remarks</span>
                  <textarea rows={2} value={reviewRemarks} onChange={(event) => setReviewRemarks(event.target.value)} />
                </label>
              )}
              <div className="scr-section-footer">
                <span className="scr-footer-status">
                  {hasUnsavedChanges ? "Unsaved changes" : shouldReadOnly ? "This record is in view-only mode." : "Changes save to this academic year."}
                </span>
                <div className="scr-footer-buttons">
                  <div className="scr-footer-save">
                    <button
                      className="scr-button scr-button-light"
                      type="button"
                      disabled={activeVisibleSectionPosition === 0}
                      onClick={() => moveToAdjacentSection(-1)}
                    >
                      ← Previous
                    </button>
                    {canEdit && !viewOnlyRecord && !historicalReadOnly && (
                      <>
                        <button
                          className="scr-button scr-button-primary"
                          type="button"
                          disabled={saveBusy || activeVisibleSectionPosition === VISIBLE_SECTION_INDEXES.length - 1}
                          onClick={saveAndContinue}
                        >
                          Save &amp; Next →
                        </button>
                        <button className="scr-button scr-button-success" type="button" disabled={saveBusy} onClick={submitSanchika}>
                          <FaCheck aria-hidden="true" /> {saveBusy ? "Saving…" : "Submit"}
                        </button>
                      </>
                    )}
                    {canReview && !viewOnlyRecord && recordStatus === "completed" && (
                      <>
                        <button className="scr-button scr-button-light" type="button" disabled={saveBusy} onClick={() => reviewRecord(false)}>Return for changes</button>
                        <button className="scr-button scr-button-success" type="button" disabled={saveBusy} onClick={() => reviewRecord(true)}><FaCheck aria-hidden="true" /> Approve</button>
                      </>
                    )}
                    {isHeadmaster && !canEdit && !viewOnlyRecord && !historicalReadOnly && (
                      <button className="scr-button scr-button-primary" type="button" disabled={saveBusy} onClick={() => saveRecord(recordStatus)}>
                        <FaSave aria-hidden="true" /> {saveBusy ? "Saving…" : "Save headmaster remarks"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {createModalOpen && (
        <div className="scr-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCreateModalOpen(false);
        }}>
          <div className="scr-section-picker scr-create-picker" role="dialog" aria-modal="true" aria-labelledby="scr-create-title">
            <button className="scr-modal-close" type="button" onClick={() => setCreateModalOpen(false)} aria-label="Close"><FaTimes /></button>
            <h2 id="scr-create-title">Create New Sanchika</h2>
            <p>Select the academic year, class, division and an existing student. Admission information is fetched from the student profile.</p>
            <div className="scr-create-fields">
              <label className="scr-filter">
                <span>Academic year</span>
                <div className="scr-select-wrap">
                  <select value={createYear} onChange={(event) => {
                    setCreateYear(event.target.value);
                    setCreateClass("");
                    setCreateDivision("");
                    setSelectedCreateStudent(null);
                  }}>
                    {createYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                  <FaChevronDown aria-hidden="true" />
                </div>
              </label>
              <label className="scr-filter">
                <span>Class</span>
                <div className="scr-select-wrap">
                  <select value={createClass} onChange={(event) => {
                    setCreateClass(event.target.value);
                    setCreateDivision("");
                    setCreateSearch("");
                    setSelectedCreateStudent(null);
                  }}>
                    <option value="">Select class</option>{createClasses.map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                  <FaChevronDown aria-hidden="true" />
                </div>
              </label>
              <label className="scr-filter">
                <span>Division</span>
                <div className="scr-select-wrap">
                  <select value={createDivision} disabled={!createClass} onChange={(event) => {
                    setCreateDivision(event.target.value);
                    setCreateSearch("");
                    setSelectedCreateStudent(null);
                  }}>
                    <option value="">Select division</option>{createDivisions.map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                  <FaChevronDown aria-hidden="true" />
                </div>
              </label>
              <label className="scr-filter scr-filter-search">
                <span>Search existing student</span>
                <div className="scr-input-wrap">
                  <FaSearch aria-hidden="true" />
                  <input value={createSearch} disabled={!createClass || !createDivision} onChange={(event) => {
                    setCreateSearch(event.target.value);
                    setSelectedCreateStudent(null);
                  }} placeholder="Student name or admission number" />
                </div>
              </label>
            </div>
            <div className="scr-create-student-list">
              {!createClass || !createDivision ? (
                <div className="scr-empty"><strong>Select a class and division</strong><span>Choose both to display students.</span></div>
              ) : createStudentMatches.length ? createStudentMatches.slice(0, 100).map((student) => {
                const exists = Boolean(records[student.srNo]?.[createYear]);
                return (
                  <div className={`scr-create-student ${selectedCreateStudent?.srNo === student.srNo ? "scr-create-student-selected" : ""}`} key={student.srNo}>
                    <div className="scr-student-cell">
                      {student.stdPhoto
                        ? <img src={student.stdPhoto} alt="" />
                        : <span className="scr-avatar">{studentName(student).split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
                      <div><strong>{studentName(student)}</strong><small>{student.registerNo || student.admissionNo || `ID ${student.srNo}`} · {student.currentClass || "—"}{student.division ? ` / ${student.division}` : ""}</small></div>
                    </div>
                    <button className="scr-button scr-button-light" type="button" aria-pressed={selectedCreateStudent?.srNo === student.srNo} onClick={() => {
                      setSelectedCreateStudent(student);
                      setCreateError("");
                    }}>
                      {selectedCreateStudent?.srNo === student.srNo ? "Selected" : "Select"}
                    </button>
                    {exists && <span className="scr-create-existing">Record exists</span>}
                  </div>
                );
              }) : <div className="scr-empty"><strong>No matching students</strong><span>Check the class, division or search term.</span></div>}
            </div>
            {selectedCreateStudent && (
              <div className="scr-selected-student">
                <strong>Selected student</strong>
                <div className="scr-student-cell">
                  {selectedCreateStudent.stdPhoto
                    ? <img src={selectedCreateStudent.stdPhoto} alt="" />
                    : <span className="scr-avatar">{studentName(selectedCreateStudent).split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>}
                  <div><strong>{studentName(selectedCreateStudent)}</strong><small>
                    {selectedCreateStudent.registerNo || selectedCreateStudent.admissionNo || `ID ${selectedCreateStudent.srNo}`} · {selectedCreateStudent.currentClass || "—"}{selectedCreateStudent.division ? ` / ${selectedCreateStudent.division}` : ""}
                  </small></div>
                </div>
                {records[selectedCreateStudent.srNo]?.[createYear] && (
                  <span className="scr-existing-record-note">A Sanchika already exists for {createYear}. You can open the existing record.</span>
                )}
              </div>
            )}
            {createError && <div className="scr-alert scr-alert-error" role="alert">{createError}</div>}
            <div className="scr-create-note">Student profiles are not duplicated or changed. Each Sanchika is saved against the selected student ID and academic year.</div>
            <div className="scr-modal-actions scr-create-actions">
              <button type="button" className="scr-button scr-button-light" disabled={createBusy} onClick={() => setCreateModalOpen(false)}>Cancel</button>
              <button type="button" className="scr-button scr-button-primary" disabled={!selectedCreateStudent || !createClass || !createDivision || createBusy} onClick={openCreateStudent}>
                {createBusy ? "Creating…" : selectedCreateStudent && records[selectedCreateStudent.srNo]?.[createYear] ? "Open Existing Record" : "Create Sanchika"}
              </button>
            </div>
          </div>
        </div>
      )}

      {sectionPickerOpen && (
        <div className="scr-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSectionPickerOpen(false);
        }}>
          <div className="scr-section-picker" role="dialog" aria-modal="true" aria-labelledby="scr-picker-title">
            <button className="scr-modal-close" type="button" onClick={() => setSectionPickerOpen(false)} aria-label="Close"><FaTimes /></button>
            <h2 id="scr-picker-title">Generate selected sections</h2><p>Choose the sections to include in the student PDF.</p>
            <div className="scr-check-list">{VISIBLE_SECTION_INDEXES.map((index) => (
              <label key={SECTION_NAMES[index]}><input type="checkbox" checked={selectedPdfSections.includes(index)} onChange={(event) => setSelectedPdfSections((current) =>
                event.target.checked ? [...current, index].sort((a, b) => a - b) : current.filter((value) => value !== index)
              )} />{isMarathi ? SECTION_NAMES_MR[index] : SECTION_NAMES[index]}</label>
            ))}</div>
            <div className="scr-modal-actions"><button type="button" className="scr-button scr-button-light" onClick={() => setSectionPickerOpen(false)}>Cancel</button>
              <button type="button" className="scr-button scr-button-primary" disabled={!selectedPdfSections.length} onClick={generateSelectedSections}><FaDownload /> Preview & download</button></div>
          </div>
        </div>
      )}

      {previewOpen && (
        <div className="scr-modal-backdrop scr-preview-backdrop">
          <div className="scr-preview-modal" role="dialog" aria-modal="true" aria-label="Student record PDF preview">
            <div className="scr-preview-toolbar">
              <div><h2>PDF preview</h2><span>{studentName(activeStudent)} · {recordYear}</span></div>
              <div>
                <button className="scr-button scr-button-primary" type="button" disabled={pdfBusy} onClick={() => setGenerateOnPreview(true)}><FaDownload /> {pdfBusy ? "Generating…" : "Download PDF"}</button>
                <button className="scr-icon-button" type="button" onClick={() => { setPreviewOpen(false); setGenerateOnPreview(false); }} aria-label="Close preview"><FaTimes /></button>
              </div>
            </div>
            {pdfMessage && <div className={`scr-pdf-message ${pdfMessage.startsWith("PDF generation failed") ? "scr-pdf-error" : ""}`} role="status">{pdfMessage}</div>}
            <div className="scr-preview-scroll">{renderPrintDocument()}</div>
          </div>
        </div>
      )}
    </main>
  );
};

export default StudentCumulativeRecord;
