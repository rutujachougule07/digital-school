import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Save, Sync } from "@mui/icons-material";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  computeStudentMonthlyStats,
  fetchAllAttendanceRecords,
  getMonthWorkingDays,
} from "../Attendance/attendanceService";
import {
  createInitialHpcProfileRecord,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
  saveHpcRecord,
} from "./hpcService";
import {
  calculateSecondaryAttendanceTotals,
  getEffectiveSecondaryRubric,
  getHpcSecondaryAcademicConfig,
  getHpcSecondaryPage,
  getHpcSecondaryPageStatus,
  getHpcSecondaryProfileStatuses,
  getHpcSecondarySubject,
  getHpcSecondaryTemplate,
  getSecondaryStoredPages,
  getSecondaryStoredPageStatuses,
  getSubjectSessionWheelLevels,
  HPC_CLASS7_TO_10_PAGE_DEFINITIONS,
  HPC_CLASS7_TO_10_PROFILE_SECTIONS,
  HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS,
  HPC_SECONDARY_ABOUT_ME_PROMPTS,
  HPC_SECONDARY_APPROACH_OPTIONS,
  HPC_SECONDARY_ASPIRATION_BOXES,
  HPC_SECONDARY_ASPIRATION_COMMITMENTS,
  HPC_SECONDARY_BARRIER_OPTIONS,
  HPC_SECONDARY_CAPABILITIES,
  HPC_SECONDARY_CREDIT_NOTES,
  HPC_SECONDARY_HOME_RESOURCES,
  HPC_SECONDARY_INTEREST_OPTIONS,
  HPC_SECONDARY_LEVELS,
  HPC_SECONDARY_MONTHS,
  HPC_SECONDARY_PARENT_QUESTIONS,
  HPC_SECONDARY_PARENT_SCALE,
  HPC_SECONDARY_PEER_REFLECTION_QUESTIONS,
  HPC_SECONDARY_PEER_REFLECTION_SCALE,
  HPC_SECONDARY_PEER_STATEMENTS,
  HPC_SECONDARY_SELF_REFLECTION_QUESTIONS,
  HPC_SECONDARY_SELF_REFLECTION_SCALE,
  HPC_SECONDARY_SELF_STATEMENTS,
  HPC_SECONDARY_STRENGTH_OPTIONS,
  HPC_SECONDARY_SUPPORT_NEEDS,
  isHpcSecondaryFormatClass,
  isHpcSecondaryPageComplete,
  saveHpcSecondaryTemplate,
} from "./hpcClass7To10Config";
import HpcProgressWheel from "./HpcProgressWheel";
import "./HpcClass2.css";
import "./HpcClass3.css";
import "./HpcClass7To10.css";

const getStudentKey = (student) =>
  String(
    student?.id ||
      student?.registerNo ||
      student?.srNo ||
      student?.serialNo ||
      student?.rollNo ||
      ""
  );

const getStudentName = (student) =>
  [student?.stdName, student?.stdFather, student?.stdSurname]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  student?.fullName ||
  student?.name ||
  student?.studentName ||
  "";

const normalizeDateInput = (value) => {
  const date = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const dayFirst = date.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!dayFirst) return "";
  return `${dayFirst[3]}-${dayFirst[2].padStart(2, "0")}-${dayFirst[1].padStart(2, "0")}`;
};

const normalizeGender = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (["female", "f", "girl", "मुलगी"].includes(normalized)) return "मुलगी";
  if (["male", "m", "boy", "मुलगा"].includes(normalized)) return "मुलगा";
  if (["other", "non-binary", "nonbinary", "इतर"].includes(normalized)) {
    return "इतर";
  }
  return "";
};

const compressPhoto = (file) =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Select an image file."));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("Choose an image smaller than 8 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("The selected image could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("The selected image is invalid."));
      image.onload = () => {
        const scale = Math.min(
          1,
          1200 / Math.max(image.width, image.height)
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Image processing is unavailable in this browser."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });

const getBlankAttendance = () =>
  Object.fromEntries(
    HPC_SECONDARY_MONTHS.map(({ id }) => [
      id,
      { workingDays: "", presentDays: "" },
    ])
  );

const syncAttendanceFromSchoolDb = async (student, academicYear, udiseNumber) => {
  if (!student || !academicYear) return null;
  const startYear = Number(String(academicYear).slice(0, 4));
  if (!Number.isFinite(startYear)) return null;
  const attendanceRecords = await fetchAllAttendanceRecords();
  if (!Array.isArray(attendanceRecords) || !attendanceRecords.length) return null;

  const monthNumbers = [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5];
  const synced = {};
  let hasAnyData = false;

  await Promise.all(
    HPC_SECONDARY_MONTHS.map(async ({ id }, idx) => {
      const monthNum = monthNumbers[idx];
      const calYear = monthNum >= 6 ? startYear : startYear + 1;
      const monthStr = `${calYear}-${String(monthNum).padStart(2, "0")}`;
      const { days } = await getMonthWorkingDays(monthStr, udiseNumber);
      const stats = computeStudentMonthlyStats(
        student,
        attendanceRecords,
        days,
        monthStr
      );
      if (stats.markedDays > 0) {
        hasAnyData = true;
        synced[id] = {
          workingDays: String(stats.markedDays),
          presentDays: String(Math.round(stats.presentDays)),
        };
      } else {
        synced[id] = { workingDays: "", presentDays: "" };
      }
    })
  );

  return hasAnyData ? synced : null;
};

const getInitialSecondaryPageData = (
  page,
  student,
  school,
  academicYear,
  udiseNumber,
  classConfig
) => {
  const studentPhoto =
    student?.stdPhoto || student?.photoUrl || student?.photo || "";
  const fullName = getStudentName(student);
  const schoolNameAndAddress = [
    school?.schoolName,
    school?.address,
    school?.taluka,
    school?.district,
  ]
    .filter(Boolean)
    .join(", ");

  if (page.type === "introduction") {
    return {
      studentName: fullName,
      rollNumber: student?.rollNo || student?.registerNo || student?.srNo || "",
      division: student?.division || "",
      grNumber:
        student?.grNo ||
        student?.grNumber ||
        student?.admissionNo ||
        student?.registerNo ||
        "",
      schoolName: school?.schoolName || "",
      className: student?.currentClass || classConfig?.classMarathiShort || "",
      academicYear: academicYear || "",
      photo: studentPhoto,
    };
  }

  if (page.type === "generalInformation") {
    return {
      schoolNameAndAddress,
      villageOrWard: school?.village || school?.taluka || "",
      brc: school?.brc || school?.taluka || "",
      crc: school?.crc || "",
      district: school?.district || school?.jilha || "",
      state: school?.state || "महाराष्ट्र",
      pinCode: school?.pinCode || "",
      udiseCode: school?.udiseNumber || udiseNumber || "",
      teacherCode: "",
      apaarId: student?.apaarId || "",
      grNumber:
        student?.grNo ||
        student?.grNumber ||
        student?.admissionNo ||
        student?.registerNo ||
        "",
      studentName: fullName,
      englishName:
        student?.nameEnglish ||
        student?.englishName ||
        student?.stdNameEnglish ||
        fullName.toUpperCase(),
      rollNumber: student?.rollNo || student?.registerNo || student?.srNo || "",
      saralId: student?.saralId || "",
      penNo: student?.penNumber || student?.penNo || "",
      classLevel: classConfig?.classMarathiTitle || "",
      division: student?.division || "",
      gender: normalizeGender(student?.gender),
      dateOfBirth: normalizeDateInput(student?.dob || student?.dateOfBirth),
      photo: studentPhoto,
      aadhaarNumber: student?.aadhaarNo || student?.aadharNo || "",
      bloodGroup: student?.bloodGroup || "",
      birthPlace: student?.birthPlace || "",
      religionCasteCategory: [student?.religion, student?.caste, student?.category]
        .filter(Boolean)
        .join(" / "),
      cwsnOrBpl: student?.cwsn ? "दिव्यांग (CWSN)" : "दिव्यांग: नाही",
      fullAddress: [
        student?.address,
        student?.taluka,
        student?.district,
        student?.state,
      ]
        .filter(Boolean)
        .join(", "),
      measurements: {
        term1: { weight: "", height: "" },
        term2: { weight: "", height: "" },
      },
      motherName: student?.motherName || student?.stdMother || "",
      motherEducationOccupation: student?.motherOccupation || "",
      motherMobile: student?.mMobile || "",
      fatherName: student?.stdFather || student?.fatherName || "",
      fatherEducationOccupation:
        student?.fatherOccupation || student?.parentsOccupation || "",
      fatherMobile:
        student?.parentMobile ||
        student?.fMobile ||
        student?.mobile ||
        student?.phone ||
        "",
      siblings: student?.siblings || "",
      motherTongue: student?.motherTongue || "मराठी",
      mediumOfInstruction: school?.medium || "मराठी",
      areaType: "ग्रामीण",
      attendance: getBlankAttendance(),
      absenceReason1: "",
      absenceReason2: "",
      interests: {},
    };
  }

  if (page.type === "allAboutMe") {
    return {
      studentBadgeName: fullName,
      liveWith: "",
      livePlace: "",
      responsibleFor: "",
      freeTime: "",
      canDoBetter: "",
      showCare: "",
      proudWhen: "",
      academicGoalReason: "",
      academicGoalStep1: "",
      academicGoalStep2: "",
      personalGoalReason: "",
      personalGoalStep1: "",
      personalGoalStep2: "",
      schoolLearn1: "",
      schoolLearn2: "",
      schoolLearn3: "",
      outsideLearn1: "",
      outsideLearn2: "",
      outsideLearn3: "",
      teacherHelpWanted: "",
      teacherShouldKnow: "",
    };
  }

  if (page.type === "aspirationSheet") {
    return {
      myAspiration: "",
      fiveSkills: "",
      waysToAchieve: "",
      requiredHabits: "",
      focusSubjects: "",
      guidanceFrom: "",
      howHelp: "",
      willLearnNew: "",
      feelOnSuccess: "",
      parentsFeel: "",
    };
  }

  if (page.type === "parentPartnership") {
    return {
      homeResources: {},
      otherResources: "",
      understandingChild: {},
      supportNeeds: {},
      otherSupportNeed: "",
      parentHomeSupportNote: "",
    };
  }

  if (page.type === "subjectAssessment") {
    return {
      framework: {
        curricularGoals: "",
        competencies: "",
        learningOutcomes: "",
        approaches: {},
        otherApproach: "",
        activityDescription: "",
        assessmentMethod: "",
      },
      teacherRatings: { awareness: "", sensitivity: "", creativity: "" },
      selfReflection: {},
      selfProgressStatements: {},
      selfLearnedText: "",
      selfInterestingPart: "",
      selfNeedPractice: "",
      selfNeedHelp: "",
      peerMyName: "",
      peerStudentName: fullName,
      peerReflection: {},
      peerProgressStatements: {},
      peerNeedPractice: "",
      peerNeedHelp: "",
      strengths: {},
      otherStrength: "",
      barriers: {},
      otherBarrier: "",
      teacherSupportPlan: "",
      teacherObservations: "",
    };
  }

  if (page.type === "summary") {
    return {
      subjects: Object.fromEntries(
        HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subj) => [
          subj.id,
          {
            capabilityLevels: {
              awareness: "",
              sensitivity: "",
              creativity: "",
            },
            observation: "",
          },
        ])
      ),
      overall: {
        capabilityLevels: { awareness: "", sensitivity: "", creativity: "" },
        observation: "",
      },
    };
  }

  if (page.type === "credits") {
    return {
      earnedCreditPoints: {},
      customCreditRows: Object.fromEntries(
        (classConfig?.subjectCreditTable || []).map((row) => [
          row.subjectId,
          {
            hpcCredits70: row.hpcCredits70 || "",
            ncfLevel: row.ncfLevel || "",
            creditPoints: row.creditPoints || "",
          },
        ])
      ),
      notes: "",
      confirmed: false,
    };
  }

  return {};
};

const LEVEL_MARATHI = {
  beginner: "प्रारंभिक",
  proficient: "प्रवीण",
  advanced: "प्रगत",
};

const SUBJECT_SUBTABS = [
  { id: "framework", label: "१. रचनात्मक आराखडा व रुब्रिक" },
  { id: "self", label: "२. विद्यार्थ्याचे स्वयं-चिंतन" },
  { id: "peer", label: "३. सहाध्यायी अभिप्राय" },
  { id: "teacher", label: "४. शिक्षकांचा अभिप्राय व प्रगती चक्र" },
];

const HpcClass7To10Page = ({ user }) => {
  const navigate = useNavigate();
  const { pageId, stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber") || "default";
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const studentNameParam = searchParams.get("studentName") || "";
  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isSupportedSecondaryClass =
    isHpcSecondaryFormatClass(parsedClassNumber);
  const classConfig = getHpcSecondaryAcademicConfig(parsedClassNumber);
  const page = getHpcSecondaryPage(pageId);

  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [template, setTemplate] = useState(() =>
    getHpcSecondaryTemplate(
      udiseNumber,
      academicYear || "2026-2027",
      parsedClassNumber || 7
    )
  );
  const [formData, setFormData] = useState({});
  const [activeSubjectSubTab, setActiveSubjectSubTab] = useState("framework");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [attendanceSyncMsg, setAttendanceSyncMsg] = useState("");
  const [photoError, setPhotoError] = useState("");

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  const resolvedYear = academicYear || record?.academicYear || "2026-2027";
  const studentName =
    getStudentName(student) ||
    record?.studentName ||
    studentNameParam ||
    "Student";
  const division = student?.division || record?.division || "";
  const className =
    student?.currentClass ||
    classConfig?.classTitle ||
    `Class ${parsedClassNumber}`;

  useEffect(() => {
    setActiveSubjectSubTab("framework");
  }, [pageId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!page || !isSupportedSecondaryClass || !classConfig) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setErrorMessage("");
      setSaveMessage("");
      try {
        const [{ students, defaultSettings }, schoolInfo] = await Promise.all([
          fetchHpcSettingsAndStudents(),
          fetchHpcSchoolInfo(udiseNumber),
        ]);
        if (cancelled) return;
        const activeYear =
          academicYear || defaultSettings.defaultYear || "2026-2027";
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedStudentKey) ||
          null;
        setStudent(matchedStudent);

        const loadedTemplate = getHpcSecondaryTemplate(
          udiseNumber,
          activeYear,
          parsedClassNumber
        );
        setTemplate(loadedTemplate);

        const savedRecord = getHpcRecord(
          udiseNumber,
          activeYear,
          parsedClassNumber,
          decodedStudentKey
        );
        setRecord(savedRecord);

        const initial = getInitialSecondaryPageData(
          page,
          matchedStudent,
          schoolInfo,
          activeYear,
          udiseNumber,
          classConfig
        );
        const stored = getSecondaryStoredPages(savedRecord)[page.id] || {};
        let mergedAttendance = stored.attendance || initial.attendance;

        if (
          page.type === "generalInformation" &&
          !stored.attendance &&
          matchedStudent
        ) {
          try {
            const dbAttendance = await syncAttendanceFromSchoolDb(
              matchedStudent,
              activeYear,
              udiseNumber
            );
            if (!cancelled && dbAttendance) {
              mergedAttendance = dbAttendance;
            }
          } catch {
            // Attendance IndexedDB store optional in isolated environments
          }
        }

        if (cancelled) return;

        setFormData({
          ...initial,
          ...stored,
          ...(page.type === "generalInformation"
            ? {
                attendance: mergedAttendance,
                measurements: {
                  term1: {
                    ...initial.measurements.term1,
                    ...(stored.measurements?.term1 || {}),
                  },
                  term2: {
                    ...initial.measurements.term2,
                    ...(stored.measurements?.term2 || {}),
                  },
                },
              }
            : {}),
          ...(page.type === "subjectAssessment"
            ? {
                framework: {
                  ...initial.framework,
                  ...(loadedTemplate.subjects?.[page.subjectId]?.[page.term] ||
                    {}),
                  ...(stored.framework || {}),
                  approaches: {
                    ...(loadedTemplate.subjects?.[page.subjectId]?.[page.term]
                      ?.approaches || {}),
                    ...(stored.framework?.approaches || {}),
                  },
                },
                teacherRatings: {
                  ...initial.teacherRatings,
                  ...(stored.teacherRatings || {}),
                },
              }
            : {}),
          ...(page.type === "summary"
            ? {
                subjects: {
                  ...initial.subjects,
                  ...(stored.subjects || {}),
                },
                overall: {
                  ...initial.overall,
                  ...(stored.overall || {}),
                  capabilityLevels: {
                    ...initial.overall.capabilityLevels,
                    ...(stored.overall?.capabilityLevels || {}),
                  },
                },
              }
            : {}),
        });
      } catch (error) {
        console.error("Unable to load Class 7–10 HPC page:", error);
        if (!cancelled) {
          setErrorMessage(
            error.message || "Unable to load this Class 7–10 HPC page."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [
    academicYear,
    classConfig,
    decodedStudentKey,
    isSupportedSecondaryClass,
    page,
    parsedClassNumber,
    udiseNumber,
  ]);

  const currentIndex = HPC_CLASS7_TO_10_PAGE_DEFINITIONS.findIndex(
    (item) => item.id === pageId
  );
  const previousPage =
    currentIndex > 0
      ? HPC_CLASS7_TO_10_PAGE_DEFINITIONS[currentIndex - 1]
      : null;
  const nextPage =
    currentIndex >= 0 &&
    currentIndex < HPC_CLASS7_TO_10_PAGE_DEFINITIONS.length - 1
      ? HPC_CLASS7_TO_10_PAGE_DEFINITIONS[currentIndex + 1]
      : null;

  const subject = useMemo(
    () =>
      page?.subjectId
        ? getHpcSecondarySubject(page.subjectId, parsedClassNumber)
        : null,
    [page, parsedClassNumber]
  );

  const sessionTemplate = useMemo(
    () =>
      page?.subjectId
        ? template?.subjects?.[page.subjectId]?.[page.term] || {}
        : {},
    [page, template]
  );

  const effectiveRubric = useMemo(
    () => getEffectiveSecondaryRubric(subject, sessionTemplate),
    [sessionTemplate, subject]
  );

  const attendanceSummary = useMemo(
    () =>
      page?.type === "generalInformation"
        ? calculateSecondaryAttendanceTotals(formData.attendance)
        : null,
    [formData.attendance, page]
  );

  const wheelData = useMemo(
    () =>
      page?.type === "subjectAssessment"
        ? getSubjectSessionWheelLevels(formData)
        : null,
    [formData, page]
  );

  const goToPage = (targetPageId) => {
    navigate(
      `/hpc-secondary/${targetPageId}/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(resolvedYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(resolvedYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  const openPreview = () => {
    navigate(
      `/hpc-secondary-preview/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(resolvedYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  const updateTemplateField = (field, value) => {
    if (!page?.subjectId || !page?.term) return;
    setTemplate((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        [page.subjectId]: {
          ...prev.subjects[page.subjectId],
          [page.term]: {
            ...(prev.subjects[page.subjectId]?.[page.term] || {}),
            [field]: value,
          },
        },
      },
    }));
  };

  const updateTemplateRubricCell = (capId, levelId, value) => {
    if (!page?.subjectId || !page?.term) return;
    setTemplate((prev) => {
      const currentSession = prev.subjects[page.subjectId]?.[page.term] || {};
      const currentRubric = currentSession.customRubric || {};
      return {
        ...prev,
        subjects: {
          ...prev.subjects,
          [page.subjectId]: {
            ...prev.subjects[page.subjectId],
            [page.term]: {
              ...currentSession,
              customRubric: {
                ...currentRubric,
                [capId]: {
                  ...(currentRubric[capId] || {}),
                  [levelId]: value,
                },
              },
            },
          },
        },
      };
    });
  };

  const handleSaveClassTemplate = () => {
    try {
      const saved = saveHpcSecondaryTemplate(
        udiseNumber,
        resolvedYear,
        parsedClassNumber,
        template
      );
      setTemplate(saved);
      setSaveMessage(
        language === "English"
          ? `Class ${parsedClassNumber} academic framework and rubric configuration saved independently.`
          : `इयत्ता ${parsedClassNumber} साठी अभ्यासक्रम व रुब्रिक स्वतंत्रपणे जतन केले.`
      );
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error.message || "Unable to save class configuration.");
    }
  };

  const handleSyncAttendance = async () => {
    if (!student) {
      setAttendanceSyncMsg(
        "Student record is not linked to IndexedDB attendance."
      );
      return;
    }
    try {
      const synced = await syncAttendanceFromSchoolDb(
        student,
        resolvedYear,
        udiseNumber
      );
      if (synced) {
        setFormData((prev) => ({ ...prev, attendance: synced }));
        setAttendanceSyncMsg(
          language === "English"
            ? "Monthly attendance synced from school attendance register."
            : "शाळेच्या उपस्थिती नोंदवहीतून मासिक उपस्थिती भरली."
        );
      } else {
        setAttendanceSyncMsg(
          language === "English"
            ? "No marked attendance records found for this student in this year; enter manually."
            : "या शैक्षणिक वर्षासाठी चिन्हांकित उपस्थिती आढळली नाही; कृपया स्वतः भरा."
        );
      }
    } catch {
      setAttendanceSyncMsg(
        "Attendance register is unavailable in this session."
      );
    }
  };

  const handleAutoFillSummary = () => {
    const derivedSubjects = {};
    let hasAnySavedRating = false;

    HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.forEach((subj) => {
      const t1 =
        getSecondaryStoredPages(record)[`${subj.id}-term-1`]?.teacherRatings ||
        {};
      const t2 =
        getSecondaryStoredPages(record)[`${subj.id}-term-2`]?.teacherRatings ||
        {};
      const capabilityLevels = {};
      HPC_SECONDARY_CAPABILITIES.forEach(({ id: capId }) => {
        const chosen = t2[capId] || t1[capId] || "";
        if (chosen) hasAnySavedRating = true;
        capabilityLevels[capId] = chosen;
      });
      derivedSubjects[subj.id] = {
        ...(formData.subjects?.[subj.id] || {}),
        capabilityLevels,
      };
    });

    if (!hasAnySavedRating) {
      setErrorMessage(
        "No saved subject teacher ratings found yet. Complete subject assessments first rather than using defaults."
      );
      return;
    }

    setErrorMessage("");
    setFormData((prev) => ({ ...prev, subjects: derivedSubjects }));
    setSaveMessage(
      "Annual summary levels updated from saved Session 1 & Session 2 teacher ratings."
    );
  };

  const persistPage = (targetStatus) => {
    if (!page || !classConfig) return;
    setErrorMessage("");
    setSaveMessage("");

    if (
      targetStatus === "Completed" &&
      !isHpcSecondaryPageComplete(page, formData)
    ) {
      setErrorMessage(
        language === "English"
          ? "Complete all required assessment fields on this page before marking it Completed, or use Save Draft."
          : "पूर्ण म्हणून चिन्हांकित करण्यापूर्वी या पानावरील सर्व आवश्यक माहिती भरा किंवा मसुदा जतन करा."
      );
      return;
    }

    try {
      const now = new Date().toISOString();
      const baseRecord =
        record ||
        createInitialHpcProfileRecord({
          udiseNumber,
          student,
          studentKey: decodedStudentKey,
          studentName,
          academicYear: resolvedYear,
          className,
          division,
          stageId,
        });

      const nextPages = {
        ...getSecondaryStoredPages(baseRecord),
        [page.id]: {
          ...formData,
          updatedAt: now,
        },
      };

      const nextPageStatuses = {
        ...getSecondaryStoredPageStatuses(baseRecord),
        [page.id]: targetStatus,
      };

      const tempRecord = {
        ...baseRecord,
        secondaryPageStatuses: nextPageStatuses,
        sections: {
          ...(baseRecord.sections || {}),
          secondaryHpc: {
            templateVersion: "class-7-to-10-reference-v1",
            pages: nextPages,
          },
        },
      };

      const sectionStatuses = getHpcSecondaryProfileStatuses(tempRecord);
      const allPagesComplete = HPC_CLASS7_TO_10_PAGE_DEFINITIONS.every(
        (item) => getHpcSecondaryPageStatus(tempRecord, item.id) === "Completed"
      );
      const completedSections = HPC_CLASS7_TO_10_PROFILE_SECTIONS.filter(
        (section) => sectionStatuses[section.id] === "Completed"
      ).length;

      const nextRecord = {
        ...tempRecord,
        studentKey: decodedStudentKey,
        studentId: decodedStudentKey,
        studentName,
        academicYear: resolvedYear,
        classNumber: parsedClassNumber,
        className,
        division,
        stageId,
        udiseNumber,
        templateVersion: "class-7-to-10-reference-v1",
        sectionStatuses,
        completedSections,
        status: allPagesComplete ? "Completed" : "In Progress",
        completed: allPagesComplete,
        isCompleted: allPagesComplete,
        inProgress: !allPagesComplete,
        updatedAt: now,
        createdAt: baseRecord.createdAt || now,
      };

      if (page.type === "subjectAssessment") {
        const savedTemplate = saveHpcSecondaryTemplate(
          udiseNumber,
          resolvedYear,
          parsedClassNumber,
          template
        );
        setTemplate(savedTemplate);
      }

      const saved = saveHpcRecord(udiseNumber, nextRecord);
      setRecord(saved);
      setSaveMessage(
        targetStatus === "Completed"
          ? `${page.marathiTitle} saved and marked Completed.`
          : `${page.marathiTitle} saved as Draft.`
      );
    } catch (error) {
      console.error("Unable to save Class 7–10 HPC page:", error);
      setErrorMessage(error.message || "Unable to save HPC progress.");
    }
  };

  const handlePhotoUpload = async (event, targetKey = "photo") => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    try {
      const encoded = await compressPhoto(file);
      setFormData((prev) => ({ ...prev, [targetKey]: encoded }));
    } catch (error) {
      setPhotoError(error.message || "Photo could not be processed.");
    }
  };

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>HPC access unavailable</h1>
        </section>
      </main>
    );
  }

  if (!isSupportedSecondaryClass || !classConfig || !page) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>
            This HPC page is available for Classes 7, 8, 9, and 10 only.
          </h1>
          <button
            type="button"
            className="hpc-back-button"
            onClick={backToProfile}
          >
            <ChevronLeft /> Back to Student Profile
          </button>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          Loading {classConfig.classTitle} HPC page…
        </section>
      </main>
    );
  }

  const pageStatus = getHpcSecondaryPageStatus(record, page.id);

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-class2-page hpc-class3-page hpc-sec-page">
      <section className="hpc-selection-toolbar hpc-class2-topbar">
        <button
          type="button"
          className="hpc-back-button"
          onClick={backToProfile}
        >
          <ChevronLeft />{" "}
          {language === "English"
            ? "Back to Student Profile"
            : "विद्यार्थी प्रोफाइलवर परत"}
        </button>
        <div className="hpc-class2-topbar-actions">
          <span className="hpc-class2-page-count">
            {classConfig.classMarathiTitle} · {page.pdfPages} ·{" "}
            {pageStatus === "Completed"
              ? "पूर्ण"
              : pageStatus === "In Progress"
                ? "मसुदा / प्रगतीत"
                : "प्रलंबित"}
          </span>
          <button
            type="button"
            className="hpc-back-button"
            onClick={openPreview}
          >
            {language === "English"
              ? "Preview / PDF (83 Pages)"
              : "पूर्वावलोकन / PDF (८३ पाने)"}
          </button>
        </div>
      </section>

      <header className="hpc-dashboard-header hpc-class2-header hpc-sec-hero">
        <div>
          <span className="hpc-kicker">
            {classConfig.classTitle.toUpperCase()} ·{" "}
            {classConfig.referenceStageMarathi} ({resolvedYear})
          </span>
          <h1>{page.marathiTitle}</h1>
          <p>
            {studentName} · {className}
            {division ? ` · ${division}` : ""} ·{" "}
            {page.marathiSessionTitle || page.title}
          </p>
        </div>
        <div className="hpc-header-actions">
          <button
            type="button"
            className="hpc-secondary-action"
            onClick={() => persistPage("In Progress")}
          >
            <Save /> Save Draft
          </button>
          <button
            type="button"
            className="hpc-primary-action"
            onClick={() => persistPage("Completed")}
          >
            <Save /> Save & Mark Complete
          </button>
        </div>
      </header>

      <nav
        className="hpc-class3-subnav"
        aria-label={`Class ${parsedClassNumber} HPC navigation`}
      >
        {HPC_CLASS7_TO_10_PAGE_DEFINITIONS.filter(
          (item) => item.type !== "subjectAssessment" && !["summary", "credits"].includes(item.type)
        ).map((item) => {
          const itemStatus = getHpcSecondaryPageStatus(record, item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`hpc-class3-nav-pill${item.id === page.id ? " active" : ""}`}
              onClick={() => goToPage(item.id)}
            >
              <span
                className={`hpc-class3-dot hpc-class3-dot-${itemStatus
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              />
              {item.marathiTitle}
            </button>
          );
        })}

        <label className="hpc-sec-subject-dropdown-wrap">
          <span>{language === "English" ? "Subject (Part B)" : "विषय (भाग ब)"}</span>
          <select
            aria-label="Subject Section"
            className={`hpc-sec-subject-select${
              page.type === "subjectAssessment" ? " active" : ""
            }`}
            value={page.type === "subjectAssessment" ? page.id : ""}
            onChange={(event) => {
              if (event.target.value) {
                goToPage(event.target.value);
              }
            }}
          >
            <option value="" disabled>
              {language === "English"
                ? "-- Select Subject & Session --"
                : "-- विषय व सत्र निवडा --"}
            </option>
            {HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subj) => (
              <optgroup key={subj.id} label={subj.marathiTitle}>
                {["term-1", "term-2"].map((term, idx) => {
                  const targetId = `${subj.id}-${term}`;
                  const itemStatus = getHpcSecondaryPageStatus(record, targetId);
                  const statusLabel =
                    itemStatus === "Completed"
                      ? "✓"
                      : itemStatus === "In Progress"
                        ? "●"
                        : "○";
                  return (
                    <option key={targetId} value={targetId}>
                      {statusLabel} {subj.marathiTitle} —{" "}
                      {idx === 0 ? "सत्र १ (Session 1)" : "सत्र २ (Session 2)"}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
        </label>

        {HPC_CLASS7_TO_10_PAGE_DEFINITIONS.filter((item) =>
          ["summary", "credits"].includes(item.type)
        ).map((item) => {
          const itemStatus = getHpcSecondaryPageStatus(record, item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`hpc-class3-nav-pill${item.id === page.id ? " active" : ""}`}
              onClick={() => goToPage(item.id)}
            >
              <span
                className={`hpc-class3-dot hpc-class3-dot-${itemStatus
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              />
              {item.marathiTitle}
            </button>
          );
        })}
      </nav>

      {errorMessage ? (
        <p className="hpc-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {saveMessage ? (
        <p className="hpc-action-message" role="status">
          {saveMessage}
        </p>
      ) : null}

      {/* PAGE 1: INTRODUCTION */}
      {page.type === "introduction" ? (
        <section className="hpc-class2-form-card">
          <h2>विद्यार्थी परिचय पत्र (PDF पान १)</h2>
          <div className="hpc-class2-form-grid">
            <label className="hpc-class2-field">
              <span>नाव (Student Name)</span>
              <input
                type="text"
                value={formData.studentName || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, studentName: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>हजेरी क्र. (Roll Number)</span>
              <input
                type="text"
                value={formData.rollNumber || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, rollNumber: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>तुकडी (Division)</span>
              <input
                type="text"
                value={formData.division || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, division: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>जन. रजि. नं. (G.R. No.)</span>
              <input
                type="text"
                value={formData.grNumber || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, grNumber: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>शाळा (School Name)</span>
              <input
                type="text"
                value={formData.schoolName || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, schoolName: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>इयत्ता (Class)</span>
              <input
                type="text"
                value={formData.className || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, className: e.target.value }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>शैक्षणिक वर्ष (Academic Year)</span>
              <input
                type="text"
                value={formData.academicYear || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, academicYear: e.target.value }))
                }
              />
            </label>
            <div className="hpc-class2-field">
              <span>विद्यार्थी फोटो</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e, "photo")}
              />
              {photoError ? <small className="hpc-error">{photoError}</small> : null}
              {formData.photo ? (
                <img
                  src={formData.photo}
                  alt={formData.studentName || "Student"}
                  className="hpc-class3-photo-preview"
                />
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* PAGE 2: GENERAL INFORMATION & ATTENDANCE */}
      {page.type === "generalInformation" ? (
        <>
          <section className="hpc-class2-form-card">
            <h2>शाळा व विद्यार्थी सर्वसाधारण माहिती (PDF पान २ / पृष्ठ १)</h2>
            <p className="hpc-class3-note-banner">
              पालकांशी चर्चा करून शिक्षकांनी भरावे. विद्यार्थी नोंदवही व शाळा माहितीतील तपशील आपोआप भरलेले आहेत.
            </p>
            <div className="hpc-class2-form-grid">
              <label className="hpc-class2-field">
                <span>शाळेचे नाव व पत्ता</span>
                <input
                  type="text"
                  value={formData.schoolNameAndAddress || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      schoolNameAndAddress: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>गाव/वॉर्ड</span>
                <input
                  type="text"
                  value={formData.villageOrWard || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, villageOrWard: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>गट साधन केंद्र (BRC)</span>
                <input
                  type="text"
                  value={formData.brc || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, brc: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>समूह साधन केंद्र (CRC)</span>
                <input
                  type="text"
                  value={formData.crc || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, crc: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>जिल्हा</span>
                <input
                  type="text"
                  value={formData.district || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, district: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>राज्य</span>
                <input
                  type="text"
                  value={formData.state || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, state: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>पिन कोड</span>
                <input
                  type="text"
                  value={formData.pinCode || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, pinCode: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>युडायस+ संकेतांक</span>
                <input
                  type="text"
                  value={formData.udiseCode || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, udiseCode: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शिक्षक संकेतांक</span>
                <input
                  type="text"
                  value={formData.teacherCode || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, teacherCode: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>अपार आय.डी. (APAAR)</span>
                <input
                  type="text"
                  value={formData.apaarId || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, apaarId: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>जन. रजि. नं. (G.R. No.)</span>
                <input
                  type="text"
                  value={formData.grNumber || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, grNumber: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>विद्यार्थ्याचे नाव</span>
                <input
                  type="text"
                  value={formData.studentName || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, studentName: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>नाव (इंग्रजी)</span>
                <input
                  type="text"
                  value={formData.englishName || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, englishName: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>हजेरी क्र.</span>
                <input
                  type="text"
                  value={formData.rollNumber || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, rollNumber: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>सरल आय. डी.</span>
                <input
                  type="text"
                  value={formData.saralId || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, saralId: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>PEN No.</span>
                <input
                  type="text"
                  value={formData.penNo || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, penNo: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>लिंग</span>
                <select
                  value={formData.gender || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, gender: e.target.value }))
                  }
                >
                  <option value="">निवडा</option>
                  <option value="मुलगा">मुलगा</option>
                  <option value="मुलगी">मुलगी</option>
                  <option value="इतर">इतर</option>
                </select>
              </label>
              <label className="hpc-class2-field">
                <span>जन्म दिनांक</span>
                <input
                  type="date"
                  value={formData.dateOfBirth || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, dateOfBirth: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>आधार क्रमांक</span>
                <input
                  type="text"
                  value={formData.aadhaarNumber || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, aadhaarNumber: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>रक्तगट</span>
                <input
                  type="text"
                  value={formData.bloodGroup || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, bloodGroup: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>जन्म ठिकाण</span>
                <input
                  type="text"
                  value={formData.birthPlace || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, birthPlace: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>धर्म, जात व प्रवर्ग</span>
                <input
                  type="text"
                  value={formData.religionCasteCategory || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      religionCasteCategory: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>दिव्यांग (CWSN) / BPL</span>
                <input
                  type="text"
                  value={formData.cwsnOrBpl || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, cwsnOrBpl: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>संपूर्ण पत्ता</span>
                <input
                  type="text"
                  value={formData.fullAddress || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, fullAddress: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शारीरिक मोजमापे: सत्र १ — वजन (kg)</span>
                <input
                  type="text"
                  value={formData.measurements?.term1?.weight || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      measurements: {
                        ...p.measurements,
                        term1: {
                          ...p.measurements?.term1,
                          weight: e.target.value,
                        },
                      },
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शारीरिक मोजमापे: सत्र १ — उंची (cm)</span>
                <input
                  type="text"
                  value={formData.measurements?.term1?.height || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      measurements: {
                        ...p.measurements,
                        term1: {
                          ...p.measurements?.term1,
                          height: e.target.value,
                        },
                      },
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शारीरिक मोजमापे: सत्र २ — वजन (kg)</span>
                <input
                  type="text"
                  value={formData.measurements?.term2?.weight || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      measurements: {
                        ...p.measurements,
                        term2: {
                          ...p.measurements?.term2,
                          weight: e.target.value,
                        },
                      },
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शारीरिक मोजमापे: सत्र २ — उंची (cm)</span>
                <input
                  type="text"
                  value={formData.measurements?.term2?.height || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      measurements: {
                        ...p.measurements,
                        term2: {
                          ...p.measurements?.term2,
                          height: e.target.value,
                        },
                      },
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>आईचे नाव</span>
                <input
                  type="text"
                  value={formData.motherName || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, motherName: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>आईचे शिक्षण व व्यवसाय</span>
                <input
                  type="text"
                  value={formData.motherEducationOccupation || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      motherEducationOccupation: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>आईचा मोबाईल क्र.</span>
                <input
                  type="text"
                  value={formData.motherMobile || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, motherMobile: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>वडिलांचे नाव</span>
                <input
                  type="text"
                  value={formData.fatherName || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, fatherName: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>वडिलांचे शिक्षण व व्यवसाय</span>
                <input
                  type="text"
                  value={formData.fatherEducationOccupation || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      fatherEducationOccupation: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>वडिलांचा मोबाईल क्र.</span>
                <input
                  type="text"
                  value={formData.fatherMobile || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, fatherMobile: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>भावंडे (संख्या/वय)</span>
                <input
                  type="text"
                  value={formData.siblings || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, siblings: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>मातृभाषा</span>
                <input
                  type="text"
                  value={formData.motherTongue || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, motherTongue: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शिक्षणाचे माध्यम</span>
                <input
                  type="text"
                  value={formData.mediumOfInstruction || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      mediumOfInstruction: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>परिसर</span>
                <select
                  value={formData.areaType || "ग्रामीण"}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, areaType: e.target.value }))
                  }
                >
                  <option value="ग्रामीण">ग्रामीण</option>
                  <option value="शहरी">शहरी</option>
                </select>
              </label>
            </div>
          </section>

          <section className="hpc-class2-form-card">
            <div className="hpc-sec-card-toolbar">
              <h2>
                उपस्थिती नोंद — वार्षिक एकूण उपस्थिती:{" "}
                {attendanceSummary?.totalPresent || 0} /{" "}
                {attendanceSummary?.totalWorking || 0} दिवस (
                {attendanceSummary?.overallPercentage || "0.0"}%)
              </h2>
              <button
                type="button"
                className="hpc-class2-button hpc-class2-button-secondary"
                onClick={handleSyncAttendance}
              >
                <Sync /> Sync from Attendance Module
              </button>
            </div>
            {attendanceSyncMsg ? (
              <p className="hpc-class3-note-banner">{attendanceSyncMsg}</p>
            ) : null}
            <div className="hpc-class3-rubric-table-wrap">
              <table className="hpc-class3-rubric-table">
                <thead>
                  <tr>
                    <th>महिने</th>
                    {HPC_SECONDARY_MONTHS.map((m) => (
                      <th key={m.id}>{m.marathi}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>कामाचे दिवस</th>
                    {HPC_SECONDARY_MONTHS.map((m) => (
                      <td key={m.id}>
                        <input
                          aria-label={`${m.marathi} कामाचे दिवस`}
                          type="number"
                          min="0"
                          className="hpc-sec-day-input"
                          value={formData.attendance?.[m.id]?.workingDays || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              attendance: {
                                ...p.attendance,
                                [m.id]: {
                                  ...p.attendance?.[m.id],
                                  workingDays: e.target.value,
                                },
                              },
                            }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>उपस्थित दिवस</th>
                    {HPC_SECONDARY_MONTHS.map((m) => (
                      <td key={m.id}>
                        <input
                          aria-label={`${m.marathi} उपस्थित दिवस`}
                          type="number"
                          min="0"
                          className="hpc-sec-day-input"
                          value={formData.attendance?.[m.id]?.presentDays || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              attendance: {
                                ...p.attendance,
                                [m.id]: {
                                  ...p.attendance?.[m.id],
                                  presentDays: e.target.value,
                                },
                              },
                            }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>उपस्थिती (% मध्ये)</th>
                    {HPC_SECONDARY_MONTHS.map((m) => (
                      <td key={m.id}>
                        {attendanceSummary?.byMonth?.[m.id]?.percentage
                          ? `${attendanceSummary.byMonth[m.id].percentage}%`
                          : "—"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="hpc-class2-form-grid">
              <label className="hpc-class2-field">
                <span>उपस्थिती कमी असल्यास त्याची कारणे — १.</span>
                <input
                  type="text"
                  value={formData.absenceReason1 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, absenceReason1: e.target.value }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>उपस्थिती कमी असल्यास त्याची कारणे — २.</span>
                <input
                  type="text"
                  value={formData.absenceReason2 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, absenceReason2: e.target.value }))
                  }
                />
              </label>
            </div>
            <h3>आवड (मला यात रस आहे)</h3>
            <div className="hpc-class3-check-grid">
              {HPC_SECONDARY_INTEREST_OPTIONS.map((opt) => (
                <label className="hpc-class3-check-card" key={opt.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.interests?.[opt.id])}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        interests: {
                          ...p.interests,
                          [opt.id]: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>{opt.marathiTitle}</span>
                </label>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {/* PAGE 3: भाग अ (२) — ALL ABOUT ME, GOALS, MY LEARNING, FOR TEACHERS */}
      {page.type === "allAboutMe" ? (
        <>
          <section className="hpc-class2-form-card">
            <h2>माझ्याबद्दल सर्व काही ! (शिक्षकांच्या मार्गदर्शनाखाली भरावे)</h2>
            <div className="hpc-class2-form-grid">
              {HPC_SECONDARY_ABOUT_ME_PROMPTS.map((prompt) => (
                <label className="hpc-class2-field" key={prompt.id}>
                  <span>
                    {prompt.prefix} _____ {prompt.suffix}
                  </span>
                  <input
                    type="text"
                    value={formData[prompt.id] || ""}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, [prompt.id]: e.target.value }))
                    }
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="hpc-class2-form-card">
            <h2>माझे ध्येय निश्चिती (शिक्षकांच्या मार्गदर्शनाखाली भरावे)</h2>
            <div className="hpc-class2-form-grid">
              <label className="hpc-class2-field">
                <span>माझे शैक्षणिक ध्येय — हे ध्येय माझ्यासाठी महत्त्वाचे आहे कारण</span>
                <input
                  type="text"
                  value={formData.academicGoalReason || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      academicGoalReason: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शैक्षणिक ध्येय साध्य करण्यासाठी कृती १</span>
                <input
                  type="text"
                  value={formData.academicGoalStep1 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      academicGoalStep1: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>शैक्षणिक ध्येय साध्य करण्यासाठी कृती २</span>
                <input
                  type="text"
                  value={formData.academicGoalStep2 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      academicGoalStep2: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>माझे वैयक्तिक ध्येय — हे ध्येय माझ्यासाठी महत्त्वाचे आहे कारण</span>
                <input
                  type="text"
                  value={formData.personalGoalReason || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      personalGoalReason: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>वैयक्तिक ध्येय साध्य करण्यासाठी कृती १</span>
                <input
                  type="text"
                  value={formData.personalGoalStep1 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      personalGoalStep1: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>वैयक्तिक ध्येय साध्य करण्यासाठी कृती २</span>
                <input
                  type="text"
                  value={formData.personalGoalStep2 || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      personalGoalStep2: e.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </section>

          <section className="hpc-class2-form-card">
            <h2>माझे शिकणे व माझ्या शिक्षकांसाठी</h2>
            <div className="hpc-class2-form-grid">
              {[1, 2, 3].map((n) => (
                <label className="hpc-class2-field" key={`schoolLearn${n}`}>
                  <span>शाळेत मी शिकलेल्या नवीन गोष्टी — {n}</span>
                  <input
                    type="text"
                    value={formData[`schoolLearn${n}`] || ""}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        [`schoolLearn${n}`]: e.target.value,
                      }))
                    }
                  />
                </label>
              ))}
              {[1, 2, 3].map((n) => (
                <label className="hpc-class2-field" key={`outsideLearn${n}`}>
                  <span>शाळेबाहेर मी शिकलेल्या नवीन गोष्टी — {n}</span>
                  <input
                    type="text"
                    value={formData[`outsideLearn${n}`] || ""}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        [`outsideLearn${n}`]: e.target.value,
                      }))
                    }
                  />
                </label>
              ))}
              <label className="hpc-class2-field">
                <span>माझ्या शिक्षकांनी मला _____ मध्ये मदत करावी असे मला वाटते</span>
                <input
                  type="text"
                  value={formData.teacherHelpWanted || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      teacherHelpWanted: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field">
                <span>माझ्या शिक्षकांना हे कळावे असे मला वाटते</span>
                <input
                  type="text"
                  value={formData.teacherShouldKnow || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      teacherShouldKnow: e.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </section>
        </>
      ) : null}

      {/* PAGE 4: भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक */}
      {page.type === "aspirationSheet" ? (
        <section className="hpc-class2-form-card">
          <h2>भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक (PDF पान ४)</h2>
          <div className="hpc-class2-form-grid">
            <label className="hpc-class2-field" style={{ gridColumn: "1 / -1" }}>
              <span>माझी महत्त्वाकांक्षा</span>
              <input
                type="text"
                value={formData.myAspiration || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, myAspiration: e.target.value }))
                }
              />
            </label>
            {HPC_SECONDARY_ASPIRATION_BOXES.map((box) => (
              <label className="hpc-class2-field" key={box.id}>
                <span>{box.marathi}</span>
                <textarea
                  rows={3}
                  value={formData[box.id] || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, [box.id]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
          <h3>मी करीन ...</h3>
          <div className="hpc-class2-form-grid">
            {HPC_SECONDARY_ASPIRATION_COMMITMENTS.map((item) => (
              <label className="hpc-class2-field" key={item.id}>
                <span>
                  {item.prefix} _____ {item.suffix}
                </span>
                <input
                  type="text"
                  value={formData[item.id] || ""}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, [item.id]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        </section>
      ) : null}

      {/* PAGE 5: भाग अ (४) — पालक-शिक्षक भागीदारी पत्रक */}
      {page.type === "parentPartnership" ? (
        <>
          <section className="hpc-class2-form-card">
            <h2>तुमच्या मुलासाठी घरी उपलब्ध असलेल्या साधनांवर खूण (✓) करा</h2>
            <div className="hpc-class3-check-grid">
              {HPC_SECONDARY_HOME_RESOURCES.map((res) => (
                <label className="hpc-class3-check-card" key={res.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.homeResources?.[res.id])}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        homeResources: {
                          ...p.homeResources,
                          [res.id]: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>{res.marathi}</span>
                </label>
              ))}
            </div>
            <label className="hpc-class2-field" style={{ marginTop: "0.75rem" }}>
              <span>इतर काही (कृपया नमूद करा)</span>
              <input
                type="text"
                value={formData.otherResources || ""}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, otherResources: e.target.value }))
                }
              />
            </label>
          </section>

          <section className="hpc-class2-form-card">
            <h2>माझ्या मुलाला समजून घेणे</h2>
            <div className="hpc-class3-question-list">
              {HPC_SECONDARY_PARENT_QUESTIONS.map((q) => (
                <div className="hpc-class3-question-row" key={q.id}>
                  <div className="hpc-class3-question-text">
                    <strong>{q.marathi}</strong>
                    <small>{q.english}</small>
                  </div>
                  <div className="hpc-class3-option-pills">
                    {HPC_SECONDARY_PARENT_SCALE.map((opt) => (
                      <label
                        key={opt.id}
                        className={`hpc-class3-radio-pill${
                          formData.understandingChild?.[q.id] === opt.id
                            ? " selected"
                            : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name={`parent-${q.id}`}
                          checked={
                            formData.understandingChild?.[q.id] === opt.id
                          }
                          onChange={() =>
                            setFormData((p) => ({
                              ...p,
                              understandingChild: {
                                ...p.understandingChild,
                                [q.id]: opt.id,
                              },
                            }))
                          }
                        />
                        <span>{opt.marathiTitle}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="hpc-class2-form-card">
            <h2>शाळेत माझ्या मुलाला यामध्ये साहाय्याची गरज आहे</h2>
            <div className="hpc-class3-check-grid">
              {HPC_SECONDARY_SUPPORT_NEEDS.map((need) => (
                <label className="hpc-class3-check-card" key={need.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.supportNeeds?.[need.id])}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        supportNeeds: {
                          ...p.supportNeeds,
                          [need.id]: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>{need.marathi}</span>
                </label>
              ))}
            </div>
            <div className="hpc-class2-form-grid" style={{ marginTop: "0.75rem" }}>
              <label className="hpc-class2-field">
                <span>इतर साहाय्य (लागू असल्यास)</span>
                <input
                  type="text"
                  value={formData.otherSupportNeed || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      otherSupportNeed: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="hpc-class2-field" style={{ gridColumn: "1 / -1" }}>
                <span>
                  शिक्षकांशी झालेल्या चर्चेनुसार, मी घरी माझ्या मुलाला पुढीलप्रकारे साहाय्य करीन
                </span>
                <textarea
                  rows={3}
                  value={formData.parentHomeSupportNote || ""}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      parentHomeSupportNote: e.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </section>
        </>
      ) : null}

      {/* PAGES 6–77: SUBJECT SESSIONS (9 SUBJECTS × 2 SESSIONS × 4 PDF PAGES) */}
      {page.type === "subjectAssessment" && subject ? (
        <>
          <div className="hpc-class3-session-bar">
            <div className="hpc-class3-session-tabs" role="tablist">
              {["term-1", "term-2"].map((term) => (
                <button
                  key={term}
                  type="button"
                  role="tab"
                  aria-selected={page.term === term}
                  className={`hpc-class3-session-tab${
                    page.term === term ? " active" : ""
                  }`}
                  onClick={() => goToPage(`${page.subjectId}-${term}`)}
                >
                  {term === "term-1" ? "सत्र १ (Session 1)" : "सत्र २ (Session 2)"}
                </button>
              ))}
            </div>
            <span className="hpc-class2-page-count">
              {subject.marathiTitle} · {page.marathiSessionTitle} ({page.pdfPages})
            </span>
          </div>

          <div
            className="hpc-sec-subtabs"
            role="tablist"
            aria-label="Subject assessment sub-pages"
          >
            {SUBJECT_SUBTABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeSubjectSubTab === tab.id}
                className={`hpc-sec-subtab${
                  activeSubjectSubTab === tab.id ? " active" : ""
                }`}
                onClick={() => setActiveSubjectSubTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* SUBTAB 1: PDF Page A — रचनात्मक मूल्यमापन आराखडा व रुब्रिक */}
          {activeSubjectSubTab === "framework" ? (
            <>
              <section className="hpc-class2-form-card">
                <div className="hpc-sec-card-toolbar">
                  <h2>
                    रचनात्मक मूल्यमापन आराखडा ({page.marathiSessionTitle}) —{" "}
                    {subject.marathiTitle}
                  </h2>
                  <button
                    type="button"
                    className="hpc-class2-button hpc-class2-button-secondary"
                    onClick={handleSaveClassTemplate}
                  >
                    <Save /> Save {classConfig.classTitle} Academic Config
                  </button>
                </div>
                <p className="hpc-class3-note-banner">
                  {classConfig.rubricPendingMessage}
                </p>
                <div className="hpc-class2-form-grid">
                  <label className="hpc-class2-field">
                    <span>अभ्यासक्रमाची ध्येये (एक किंवा अधिक निवडा)</span>
                    <textarea
                      rows={2}
                      value={sessionTemplate.curricularGoals || ""}
                      onChange={(e) =>
                        updateTemplateField("curricularGoals", e.target.value)
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>क्षमता (एक किंवा अधिक निवडा)</span>
                    <textarea
                      rows={2}
                      value={sessionTemplate.competencies || ""}
                      onChange={(e) =>
                        updateTemplateField("competencies", e.target.value)
                      }
                    />
                  </label>
                  <label className="hpc-class2-field" style={{ gridColumn: "1 / -1" }}>
                    <span>अध्ययन निष्पत्ती</span>
                    <textarea
                      rows={2}
                      value={sessionTemplate.learningOutcomes || ""}
                      onChange={(e) =>
                        updateTemplateField("learningOutcomes", e.target.value)
                      }
                    />
                  </label>
                </div>

                <h3>उपक्रमाचा दृष्टिकोन (लागू असलेल्या सर्वांवर ✓ करा)</h3>
                <div className="hpc-class3-check-grid">
                  {HPC_SECONDARY_APPROACH_OPTIONS.map((opt) => (
                    <label className="hpc-class3-check-card" key={opt.id}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.framework?.approaches?.[opt.id])}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            framework: {
                              ...p.framework,
                              approaches: {
                                ...(p.framework?.approaches || {}),
                                [opt.id]: e.target.checked,
                              },
                            },
                          }))
                        }
                      />
                      <span>{opt.marathi}</span>
                    </label>
                  ))}
                </div>
                <div className="hpc-class2-form-grid" style={{ marginTop: "0.75rem" }}>
                  <label className="hpc-class2-field">
                    <span>इतर दृष्टिकोन (असल्यास)</span>
                    <input
                      type="text"
                      value={formData.framework?.otherApproach || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          framework: {
                            ...p.framework,
                            otherApproach: e.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>उपक्रम</span>
                    <textarea
                      rows={3}
                      value={formData.framework?.activityDescription || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          framework: {
                            ...p.framework,
                            activityDescription: e.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>मूल्यमापन</span>
                    <textarea
                      rows={3}
                      value={formData.framework?.assessmentMethod || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          framework: {
                            ...p.framework,
                            assessmentMethod: e.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="hpc-class2-form-card">
                <h2>
                  मूल्यमापन रुब्रिक — {classConfig.classMarathiTitle} (संपादनयोग्य व शिक्षक कामगिरी स्तर)
                </h2>
                <div className="hpc-class3-rubric-table-wrap">
                  <table className="hpc-class3-rubric-table">
                    <thead>
                      <tr>
                        <th>क्षमता</th>
                        {HPC_SECONDARY_LEVELS.map((lvl) => (
                          <th key={lvl.id}>
                            {lvl.marathiTitle} ({lvl.title})
                          </th>
                        ))}
                        <th>शिक्षकाने निवडलेला स्तर</th>
                      </tr>
                    </thead>
                    <tbody>
                      {HPC_SECONDARY_CAPABILITIES.map((cap) => (
                        <tr key={cap.id}>
                          <th>
                            {subject.capabilityLabels?.[cap.id] || cap.marathiTitle}
                          </th>
                          {HPC_SECONDARY_LEVELS.map((lvl) => (
                            <td key={lvl.id}>
                              <textarea
                                rows={2}
                                className="hpc-sec-rubric-input"
                                aria-label={`${subject.marathiTitle} ${cap.marathiTitle} ${lvl.marathiTitle}`}
                                placeholder="प्रलंबित / संपादित करा..."
                                value={effectiveRubric?.[cap.id]?.[lvl.id] || ""}
                                onChange={(e) =>
                                  updateTemplateRubricCell(
                                    cap.id,
                                    lvl.id,
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                          ))}
                          <td>
                            <div className="hpc-sec-level-radios">
                              {HPC_SECONDARY_LEVELS.map((lvl) => (
                                <label
                                  key={lvl.id}
                                  className={`hpc-class3-radio-pill${
                                    formData.teacherRatings?.[cap.id] === lvl.id
                                      ? " selected"
                                      : ""
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`teacher-rating-${cap.id}`}
                                    checked={
                                      formData.teacherRatings?.[cap.id] === lvl.id
                                    }
                                    onChange={() =>
                                      setFormData((p) => ({
                                        ...p,
                                        teacherRatings: {
                                          ...p.teacherRatings,
                                          [cap.id]: lvl.id,
                                        },
                                      }))
                                    }
                                  />
                                  <span>{lvl.marathiTitle}</span>
                                </label>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : null}

          {/* SUBTAB 2: PDF Page B — विद्यार्थ्याचे स्वयं-चिंतन */}
          {activeSubjectSubTab === "self" ? (
            <>
              <section className="hpc-class2-form-card">
                <h2>विद्यार्थ्याचे स्वयं-चिंतन ({page.marathiSessionTitle})</h2>
                <div className="hpc-class3-question-list">
                  {HPC_SECONDARY_SELF_REFLECTION_QUESTIONS.map((q) => (
                    <div className="hpc-class3-question-row" key={q.id}>
                      <div className="hpc-class3-question-text">
                        <strong>{q.marathi}</strong>
                        <small>{q.english}</small>
                      </div>
                      <div className="hpc-class3-option-pills">
                        {HPC_SECONDARY_SELF_REFLECTION_SCALE.map((opt) => (
                          <label
                            key={opt.id}
                            className={`hpc-class3-radio-pill${
                              formData.selfReflection?.[q.id] === opt.id
                                ? " selected"
                                : ""
                            }`}
                          >
                            <input
                              type="radio"
                              name={`self-${q.id}`}
                              checked={formData.selfReflection?.[q.id] === opt.id}
                              onChange={() =>
                                setFormData((p) => ({
                                  ...p,
                                  selfReflection: {
                                    ...p.selfReflection,
                                    [q.id]: opt.id,
                                  },
                                }))
                              }
                            />
                            <span>{opt.marathiTitle}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="hpc-class2-form-card">
                <h2>माझे प्रगती कोष्टक (विद्यार्थ्यासाठी १८ विधाने)</h2>
                <div className="hpc-sec-three-col-statements">
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => {
                    const statements = HPC_SECONDARY_SELF_STATEMENTS[cap.id];
                    const count = wheelData?.studentScores?.[cap.id]?.count || 0;
                    const level = wheelData?.studentScores?.[cap.id]?.level || "";
                    return (
                      <div className="hpc-sec-statement-col" key={cap.id}>
                        <div className="hpc-sec-statement-col-head">
                          <strong>{cap.marathiTitle}</strong>
                          <span>
                            संख्या: {count} / 6{" "}
                            {level ? `(${LEVEL_MARATHI[level]})` : ""}
                          </span>
                        </div>
                        {statements.map((st) => (
                          <label className="hpc-sec-statement-item" key={st.id}>
                            <input
                              type="checkbox"
                              checked={Boolean(
                                formData.selfProgressStatements?.[st.id]
                              )}
                              onChange={(e) =>
                                setFormData((p) => ({
                                  ...p,
                                  selfProgressStatements: {
                                    ...p.selfProgressStatements,
                                    [st.id]: e.target.checked,
                                  },
                                }))
                              }
                            />
                            <span>{st.marathi}</span>
                          </label>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="hpc-class2-form-card">
                <h2>माझे शिकणे</h2>
                <div className="hpc-class2-form-grid">
                  <label className="hpc-class2-field" style={{ gridColumn: "1 / -1" }}>
                    <span>हा उपक्रम केल्याने मी शिकलो/शिकले</span>
                    <textarea
                      rows={2}
                      value={formData.selfLearnedText || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          selfLearnedText: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>या उपक्रमातील सर्वात रंजक गोष्ट</span>
                    <input
                      type="text"
                      value={formData.selfInterestingPart || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          selfInterestingPart: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>मला _____ चा सराव करण्याची गरज आहे</span>
                    <input
                      type="text"
                      value={formData.selfNeedPractice || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          selfNeedPractice: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>मला _____ मध्ये मदतीची गरज आहे</span>
                    <input
                      type="text"
                      value={formData.selfNeedHelp || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          selfNeedHelp: e.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
              </section>
            </>
          ) : null}

          {/* SUBTAB 3: PDF Page C — सहाध्यायी अभिप्राय */}
          {activeSubjectSubTab === "peer" ? (
            <>
              <section className="hpc-class2-form-card">
                <h2>सहाध्यायी अभिप्राय ({page.marathiSessionTitle})</h2>
                <div className="hpc-class2-form-grid">
                  <label className="hpc-class2-field">
                    <span>माझे नाव (अभिप्राय देणारा सहाध्यायी)</span>
                    <input
                      type="text"
                      value={formData.peerMyName || ""}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, peerMyName: e.target.value }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>माझ्या सहाध्यायाचे नाव (विद्यार्थी)</span>
                    <input
                      type="text"
                      value={formData.peerStudentName || studentName}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          peerStudentName: e.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="hpc-class3-question-list" style={{ marginTop: "0.75rem" }}>
                  {HPC_SECONDARY_PEER_REFLECTION_QUESTIONS.map((q) => (
                    <div className="hpc-class3-question-row" key={q.id}>
                      <div className="hpc-class3-question-text">
                        <strong>{q.marathi}</strong>
                        <small>{q.english}</small>
                      </div>
                      <div className="hpc-class3-option-pills">
                        {HPC_SECONDARY_PEER_REFLECTION_SCALE.map((opt) => (
                          <label
                            key={opt.id}
                            className={`hpc-class3-radio-pill${
                              formData.peerReflection?.[q.id] === opt.id
                                ? " selected"
                                : ""
                            }`}
                          >
                            <input
                              type="radio"
                              name={`peer-${q.id}`}
                              checked={formData.peerReflection?.[q.id] === opt.id}
                              onChange={() =>
                                setFormData((p) => ({
                                  ...p,
                                  peerReflection: {
                                    ...p.peerReflection,
                                    [q.id]: opt.id,
                                  },
                                }))
                              }
                            />
                            <span>{opt.marathiTitle}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="hpc-class2-form-card">
                <h2>माझ्या सहाध्यायाचे प्रगती कोष्टक (१८ विधाने)</h2>
                <div className="hpc-sec-three-col-statements">
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => {
                    const statements = HPC_SECONDARY_PEER_STATEMENTS[cap.id];
                    const count = wheelData?.peerScores?.[cap.id]?.count || 0;
                    const level = wheelData?.peerScores?.[cap.id]?.level || "";
                    return (
                      <div className="hpc-sec-statement-col" key={cap.id}>
                        <div className="hpc-sec-statement-col-head">
                          <strong>{cap.marathiTitle}</strong>
                          <span>
                            संख्या: {count} / 6{" "}
                            {level ? `(${LEVEL_MARATHI[level]})` : ""}
                          </span>
                        </div>
                        {statements.map((st) => (
                          <label className="hpc-sec-statement-item" key={st.id}>
                            <input
                              type="checkbox"
                              checked={Boolean(
                                formData.peerProgressStatements?.[st.id]
                              )}
                              onChange={(e) =>
                                setFormData((p) => ({
                                  ...p,
                                  peerProgressStatements: {
                                    ...p.peerProgressStatements,
                                    [st.id]: e.target.checked,
                                  },
                                }))
                              }
                            />
                            <span>{st.marathi}</span>
                          </label>
                        ))}
                      </div>
                    );
                  })}
                </div>
                <div className="hpc-class2-form-grid" style={{ marginTop: "0.85rem" }}>
                  <label className="hpc-class2-field">
                    <span>माझ्या सहाध्यायाला _____ चा सराव करण्याची गरज आहे</span>
                    <input
                      type="text"
                      value={formData.peerNeedPractice || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          peerNeedPractice: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>माझ्या सहाध्यायाला _____ मध्ये मदतीची गरज आहे</span>
                    <input
                      type="text"
                      value={formData.peerNeedHelp || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          peerNeedHelp: e.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
                <p className="hpc-class3-note-banner" style={{ marginTop: "0.75rem" }}>
                  <strong>गुणांकन सूची (केवळ शिक्षकांच्या वापरासाठी):</strong> प्रारंभिक – ०, १, २ | प्रवीण – ३, ४ | प्रगत – ५, ६
                </p>
              </section>
            </>
          ) : null}

          {/* SUBTAB 4: PDF Page D — शिक्षकांचा अभिप्राय व विद्यार्थ्याचे प्रगती चक्र */}
          {activeSubjectSubTab === "teacher" ? (
            <>
              <section className="hpc-class2-form-card">
                <h2>
                  शिक्षकांचा अभिप्राय व विद्यार्थ्याचे प्रगती चक्र ({page.marathiSessionTitle})
                </h2>
                <p className="hpc-class3-note-banner">
                  शिक्षक मूल्यांकन स्तर, विद्यार्थी स्वयं-चिंतन (०–६) आणि सहाध्यायी अभिप्राय (०–६) यांच्या जतन केलेल्या माहितीवरून हे प्रगती चक्र आपोआप अद्ययावत होते.
                </p>
                <HpcProgressWheel
                  levelsByCapability={wheelData?.levelsByCapability}
                  studentScores={wheelData?.studentScores}
                  peerScores={wheelData?.peerScores}
                  subjectTitle={subject.marathiTitle}
                />
              </section>

              <section className="hpc-class2-form-card">
                <h2>बलस्थाने (लागू असलेल्या सर्वांवर ✓ करा)</h2>
                <div className="hpc-class3-check-grid">
                  {HPC_SECONDARY_STRENGTH_OPTIONS.map((opt) => (
                    <label className="hpc-class3-check-card" key={opt.id}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.strengths?.[opt.id])}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            strengths: {
                              ...p.strengths,
                              [opt.id]: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>{opt.marathi}</span>
                    </label>
                  ))}
                </div>
                <label className="hpc-class2-field" style={{ marginTop: "0.65rem" }}>
                  <span>इतर बलस्थाने</span>
                  <input
                    type="text"
                    value={formData.otherStrength || ""}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        otherStrength: e.target.value,
                      }))
                    }
                  />
                </label>

                <h2 style={{ marginTop: "1rem" }}>
                  यशातील अडथळे (लागू असलेल्या सर्वांवर ✓ करा)
                </h2>
                <div className="hpc-class3-check-grid">
                  {HPC_SECONDARY_BARRIER_OPTIONS.map((opt) => (
                    <label className="hpc-class3-check-card" key={opt.id}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.barriers?.[opt.id])}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            barriers: {
                              ...p.barriers,
                              [opt.id]: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>{opt.marathi}</span>
                    </label>
                  ))}
                </div>
                <div className="hpc-class2-form-grid" style={{ marginTop: "0.75rem" }}>
                  <label className="hpc-class2-field">
                    <span>इतर अडथळे</span>
                    <input
                      type="text"
                      value={formData.otherBarrier || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          otherBarrier: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field">
                    <span>
                      विद्यार्थ्याला पुढे प्रगती करण्यासाठी मी कशी मदत करू शकतो/शकते ?
                    </span>
                    <textarea
                      rows={3}
                      value={formData.teacherSupportPlan || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          teacherSupportPlan: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field" style={{ gridColumn: "1 / -1" }}>
                    <span>शिक्षकाची निरीक्षणे व शिफारशी</span>
                    <textarea
                      rows={3}
                      value={formData.teacherObservations || ""}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          teacherObservations: e.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
              </section>
            </>
          ) : null}
        </>
      ) : null}

      {/* PAGES 78–81: भाग क — शैक्षणिक वर्षाचा सारांश */}
      {page.type === "summary" ? (
        <section className="hpc-class2-form-card">
          <div className="hpc-sec-card-toolbar">
            <h2>भाग क — शैक्षणिक वर्षाचा सारांश (PDF पाने ७८–८१)</h2>
            <button
              type="button"
              className="hpc-class2-button hpc-class2-button-secondary"
              onClick={handleAutoFillSummary}
            >
              <Sync /> Auto-fill from Saved Session Assessments
            </button>
          </div>
          <p className="hpc-class3-note-banner">
            योग्य कामगिरी स्तर वर्णकावर खूण करा आणि संपूर्ण शैक्षणिक वर्षातील कामगिरीच्या आधारे प्रत्येक प्रवर्गासाठी निरीक्षण नोंद लिहा.
          </p>

          {HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subj) => {
            const subjSummary = formData.subjects?.[subj.id] || {
              capabilityLevels: {},
              observation: "",
            };
            return (
              <div className="hpc-sec-summary-editor-block" key={subj.id}>
                <h3>{subj.marathiTitle}</h3>
                <div className="hpc-class3-rubric-table-wrap">
                  <table className="hpc-class3-rubric-table">
                    <thead>
                      <tr>
                        <th>क्षमता</th>
                        {HPC_SECONDARY_LEVELS.map((lvl) => (
                          <th key={lvl.id}>{lvl.marathiTitle}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {HPC_SECONDARY_CAPABILITIES.map((cap) => (
                        <tr key={cap.id}>
                          <th>{cap.marathiTitle}</th>
                          {HPC_SECONDARY_LEVELS.map((lvl) => (
                            <td key={lvl.id}>
                              <label className="hpc-sec-summary-radio">
                                <input
                                  type="radio"
                                  name={`summary-${subj.id}-${cap.id}`}
                                  checked={
                                    subjSummary.capabilityLevels?.[cap.id] ===
                                    lvl.id
                                  }
                                  onChange={() =>
                                    setFormData((p) => ({
                                      ...p,
                                      subjects: {
                                        ...p.subjects,
                                        [subj.id]: {
                                          ...subjSummary,
                                          capabilityLevels: {
                                            ...subjSummary.capabilityLevels,
                                            [cap.id]: lvl.id,
                                          },
                                        },
                                      },
                                    }))
                                  }
                                />
                                <span>{lvl.marathiTitle}</span>
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <label className="hpc-class2-field">
                  <span>{subj.marathiTitle} — वार्षिक निरीक्षण नोंद</span>
                  <textarea
                    rows={2}
                    value={subjSummary.observation || ""}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        subjects: {
                          ...p.subjects,
                          [subj.id]: {
                            ...subjSummary,
                            observation: e.target.value,
                          },
                        },
                      }))
                    }
                  />
                </label>
              </div>
            );
          })}

          <div className="hpc-sec-summary-editor-block">
            <h3>एकूण (Overall Annual Summary)</h3>
            <div className="hpc-class3-rubric-table-wrap">
              <table className="hpc-class3-rubric-table">
                <thead>
                  <tr>
                    <th>क्षमता</th>
                    {HPC_SECONDARY_LEVELS.map((lvl) => (
                      <th key={lvl.id}>{lvl.marathiTitle}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      {HPC_SECONDARY_LEVELS.map((lvl) => (
                        <td key={lvl.id}>
                          <label className="hpc-sec-summary-radio">
                            <input
                              type="radio"
                              name={`summary-overall-${cap.id}`}
                              checked={
                                formData.overall?.capabilityLevels?.[cap.id] ===
                                lvl.id
                              }
                              onChange={() =>
                                setFormData((p) => ({
                                  ...p,
                                  overall: {
                                    ...p.overall,
                                    capabilityLevels: {
                                      ...p.overall?.capabilityLevels,
                                      [cap.id]: lvl.id,
                                    },
                                  },
                                }))
                              }
                            />
                            <span>{lvl.marathiTitle}</span>
                          </label>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="hpc-class2-field">
              <span>एकूण वार्षिक निरीक्षण नोंद (Teachers Overall Remarks)</span>
              <textarea
                rows={4}
                value={formData.overall?.observation || ""}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    overall: { ...p.overall, observation: e.target.value },
                  }))
                }
              />
            </label>
          </div>
        </section>
      ) : null}

      {/* PAGES 82–83: HPC द्वारे मिळवलेले श्रेयांक */}
      {page.type === "credits" ? (
        <section className="hpc-class2-form-card">
          <h2>
            HPC द्वारे मिळवलेले श्रेयांक — {classConfig.classMarathiTitle} (PDF पाने ८२–८३)
          </h2>
          {classConfig.creditPendingMessage ? (
            <p className="hpc-class3-note-banner">
              {classConfig.creditPendingMessage}
            </p>
          ) : null}

          <div className="hpc-class3-rubric-table-wrap">
            <h3>
              {String(classConfig.subjectCreditTableTitle || "")
                .replace(/\s*—\s*तक्ता\s*[०-९\d]+/u, "")
                .trim()}
            </h3>
            <table className="hpc-class3-rubric-table">
              <thead>
                <tr>
                  <th>क्र.</th>
                  <th>अध्ययन मानक (स्तंभ १)</th>
                  <th>HPC पूर्ण केल्याने मिळवलेले श्रेयांक (७०%) (स्तंभ २)</th>
                  <th>राष्ट्रीय श्रेयांक आराखडा स्तर (स्तंभ ३)</th>
                  <th>श्रेयांक-गुण (स्तंभ ४: स्तंभ २ × स्तंभ ३)</th>
                  <th>विद्यार्थ्याने मिळवलेले श्रेयांक-गुण (स्तंभ ५)</th>
                </tr>
              </thead>
              <tbody>
                {(classConfig.subjectCreditTable || []).map((row) => {
                  const customRow =
                    formData.customCreditRows?.[row.subjectId] || {};
                  const isVerified = classConfig.creditStatus === "verified";
                  return (
                    <tr key={row.subjectId}>
                      <td>{row.srNo}</td>
                      <td>{row.learningStandard}</td>
                      <td>
                        {isVerified ? (
                          row.hpcCredits70
                        ) : (
                          <input
                            type="text"
                            className="hpc-sec-day-input"
                            placeholder="प्रलंबित"
                            value={customRow.hpcCredits70 || ""}
                            onChange={(e) =>
                              setFormData((p) => ({
                                ...p,
                                customCreditRows: {
                                  ...p.customCreditRows,
                                  [row.subjectId]: {
                                    ...customRow,
                                    hpcCredits70: e.target.value,
                                  },
                                },
                              }))
                            }
                          />
                        )}
                      </td>
                      <td>
                        {isVerified ? (
                          row.ncfLevel
                        ) : (
                          <input
                            type="text"
                            className="hpc-sec-day-input"
                            placeholder="प्रलंबित"
                            value={customRow.ncfLevel || ""}
                            onChange={(e) =>
                              setFormData((p) => ({
                                ...p,
                                customCreditRows: {
                                  ...p.customCreditRows,
                                  [row.subjectId]: {
                                    ...customRow,
                                    ncfLevel: e.target.value,
                                  },
                                },
                              }))
                            }
                          />
                        )}
                      </td>
                      <td>
                        {isVerified ? (
                          row.creditPoints
                        ) : (
                          <input
                            type="text"
                            className="hpc-sec-day-input"
                            placeholder="प्रलंबित"
                            value={customRow.creditPoints || ""}
                            onChange={(e) =>
                              setFormData((p) => ({
                                ...p,
                                customCreditRows: {
                                  ...p.customCreditRows,
                                  [row.subjectId]: {
                                    ...customRow,
                                    creditPoints: e.target.value,
                                  },
                                },
                              }))
                            }
                          />
                        )}
                      </td>
                      <td>
                        <input
                          type="text"
                          className="hpc-sec-day-input"
                          aria-label={`${row.learningStandard} मिळवलेले श्रेयांक-गुण`}
                          value={
                            formData.earnedCreditPoints?.[row.subjectId] || ""
                          }
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              earnedCreditPoints: {
                                ...p.earnedCreditPoints,
                                [row.subjectId]: e.target.value,
                              },
                            }))
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="hpc-sec-credit-notes">
            {HPC_SECONDARY_CREDIT_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>

          <label className="hpc-class3-check-card" style={{ marginTop: "0.75rem" }}>
            <input
              type="checkbox"
              checked={Boolean(formData.confirmed)}
              onChange={(e) =>
                setFormData((p) => ({ ...p, confirmed: e.target.checked }))
              }
            />
            <span>
              {classConfig.classMarathiTitle} चे श्रेयांक व संदर्भ माहिती तपासली आहे.
            </span>
          </label>
        </section>
      ) : null}

      <footer className="hpc-class2-footer-nav">
        <button
          type="button"
          className="hpc-class2-button hpc-class2-button-secondary"
          disabled={!previousPage}
          onClick={() => previousPage && goToPage(previousPage.id)}
        >
          <ChevronLeft /> Previous Section
        </button>
        <div className="hpc-class2-footer-actions">
          <button
            type="button"
            className="hpc-class2-button hpc-class2-button-secondary"
            onClick={() => persistPage("In Progress")}
          >
            <Save /> Save Draft
          </button>
          <button
            type="button"
            className="hpc-class2-button hpc-class2-button-primary"
            onClick={() => persistPage("Completed")}
          >
            <Save /> Save & Mark Complete
          </button>
        </div>
        <button
          type="button"
          className="hpc-class2-button hpc-class2-button-secondary"
          disabled={!nextPage}
          onClick={() => nextPage && goToPage(nextPage.id)}
        >
          Next Section <ChevronRight />
        </button>
      </footer>
    </main>
  );
};

export default HpcClass7To10Page;
