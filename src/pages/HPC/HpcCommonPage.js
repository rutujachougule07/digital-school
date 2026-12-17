import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Save, Sync } from "@mui/icons-material";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  createInitialHpcProfileRecord,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
  normalizeClassName,
  saveHpcRecord,
} from "./hpcService";
import {
  calculateAttendanceTotals,
  getCommonStoredPages,
  getCommonStoredPageStatuses,
  getEffectiveSubjectRubric,
  getHpcClassAcademicConfig,
  getHpcCommonPage,
  getHpcCommonPageStatus,
  getHpcCommonProfileStatuses,
  getHpcCommonSubject,
  getHpcCommonTemplate,
  HPC_COMMON_CAPABILITIES,
  HPC_COMMON_FOUR_SCALE,
  HPC_COMMON_HOME_RESOURCES,
  HPC_COMMON_INTEREST_OPTIONS,
  HPC_COMMON_LEVELS,
  HPC_COMMON_MONTHS,
  HPC_COMMON_PAGE_DEFINITIONS,
  HPC_COMMON_PARENT_QUESTIONS,
  HPC_COMMON_PEER_FEEDBACK_QUESTIONS,
  HPC_COMMON_PROFILE_SECTIONS,
  HPC_COMMON_SCHOOL_FEELING_QUESTIONS,
  HPC_COMMON_SUBJECT_DEFINITIONS,
  HPC_COMMON_SUBJECT_SELF_QUESTIONS,
  HPC_COMMON_SUBJECT_SELF_SCALE,
  HPC_COMMON_SUPPORT_AREAS,
  isHpcCommonFormatClass,
  isHpcCommonOverallInfoComplete,
  isHpcCommonPageComplete,
  saveHpcCommonTemplate,
} from "./hpcClass3To6Config";
import "./HpcClass2.css";
import "./HpcClass3.css";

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
    HPC_COMMON_MONTHS.map(({ id }) => [
      id,
      { workingDays: "", presentDays: "" },
    ])
  );

const getInitialPageData = (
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

  if (page.type === "aboutMe") {
    return {
      myName: fullName,
      ageYears: "",
      familyPhoto: "",
      familyNote: "",
      goodAt: "",
      notSoGoodAt: "",
      wantToImprove: "",
      likeMost: "",
      dislikeMost: "",
      favoriteFood: "",
      favoriteGame: "",
      favoriteFestival: "",
      futureAmbition: "",
      roleModel: "",
      learningGoal1: "",
      learningGoal2: "",
      learningGoal3: "",
    };
  }

  if (page.type === "selfAndPeerFeedback") {
    return {
      schoolFeeling: {},
      peer1: { myName: "", friendName: fullName, responses: {} },
      peer2: { myName: "", friendName: fullName, responses: {} },
      homeResources: {},
      otherResources: "",
      parentQuestionnaire: {},
      supportAreas: {},
      otherSupportArea: "",
    };
  }

  if (page.type === "subjectAssessment") {
    return {
      framework: {
        curricularGoals: "",
        competencies: "",
        learningOutcomes: "",
        activities: "",
        assessmentMethod: "",
        responseOptionsNote: "",
      },
      capabilityRatings: {
        awareness: "",
        sensitivity: "",
        creativity: "",
      },
      observations: "",
      challenges: "",
      solutions: "",
      selfAssessment: {},
    };
  }

  if (page.type === "summary") {
    return {
      subjects: Object.fromEntries(
        HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => [
          subject.id,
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
        capabilityLevels: {
          awareness: "",
          sensitivity: "",
          creativity: "",
        },
        observation: "",
      },
    };
  }

  if (page.type === "credits") {
    return {
      earnedCredits: Object.fromEntries(
        (classConfig?.subjectCreditTable || []).map((row) => [
          row.subjectId,
          "",
        ])
      ),
      confirmed: false,
      notes: "",
    };
  }

  return {};
};

const mergePageData = (page, defaults, saved) => {
  if (!saved || typeof saved !== "object") return defaults;
  if (page.type === "generalInformation") {
    const mergedAttendance = Object.fromEntries(
      HPC_COMMON_MONTHS.map(({ id }) => [
        id,
        {
          workingDays:
            saved.attendance?.[id]?.workingDays ??
            defaults.attendance[id].workingDays,
          presentDays:
            saved.attendance?.[id]?.presentDays ??
            defaults.attendance[id].presentDays,
        },
      ])
    );
    return {
      ...defaults,
      ...saved,
      measurements: {
        term1: {
          ...defaults.measurements.term1,
          ...(saved.measurements?.term1 || {}),
        },
        term2: {
          ...defaults.measurements.term2,
          ...(saved.measurements?.term2 || {}),
        },
      },
      attendance: mergedAttendance,
      interests: { ...defaults.interests, ...(saved.interests || {}) },
    };
  }
  if (page.type === "selfAndPeerFeedback") {
    return {
      ...defaults,
      ...saved,
      schoolFeeling: { ...(saved.schoolFeeling || {}) },
      peer1: {
        ...defaults.peer1,
        ...(saved.peer1 || {}),
        responses: { ...(saved.peer1?.responses || {}) },
      },
      peer2: {
        ...defaults.peer2,
        ...(saved.peer2 || {}),
        responses: { ...(saved.peer2?.responses || {}) },
      },
      homeResources: { ...(saved.homeResources || {}) },
      parentQuestionnaire: { ...(saved.parentQuestionnaire || {}) },
      supportAreas: { ...(saved.supportAreas || {}) },
    };
  }
  if (page.type === "subjectAssessment") {
    return {
      ...defaults,
      ...saved,
      framework: { ...defaults.framework, ...(saved.framework || {}) },
      capabilityRatings: {
        ...defaults.capabilityRatings,
        ...(saved.capabilityRatings || {}),
      },
      selfAssessment: { ...(saved.selfAssessment || {}) },
    };
  }
  if (page.type === "summary") {
    const mergedSubjects = Object.fromEntries(
      HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => [
        subject.id,
        {
          capabilityLevels: {
            ...defaults.subjects[subject.id].capabilityLevels,
            ...(saved.subjects?.[subject.id]?.capabilityLevels || {}),
          },
          observation: saved.subjects?.[subject.id]?.observation || "",
        },
      ])
    );
    return {
      ...defaults,
      ...saved,
      subjects: mergedSubjects,
      overall: {
        capabilityLevels: {
          ...defaults.overall.capabilityLevels,
          ...(saved.overall?.capabilityLevels || {}),
        },
        observation: saved.overall?.observation || "",
      },
    };
  }
  if (page.type === "credits") {
    return {
      ...defaults,
      ...saved,
      earnedCredits: {
        ...defaults.earnedCredits,
        ...(saved.earnedCredits || {}),
      },
    };
  }
  return { ...defaults, ...saved };
};

const ScaleQuestionList = ({
  questions,
  options,
  values,
  onChange,
  namePrefix,
  showEnglishSubtext,
}) => (
  <div className="hpc-class3-question-list">
    {questions.map((question, index) => (
      <div className="hpc-class3-question-row" key={question.id}>
        <div className="hpc-class3-question-text">
          <strong>
            {index + 1}. {question.marathi}
          </strong>
          {showEnglishSubtext && question.english ? (
            <small>{question.english}</small>
          ) : null}
        </div>
        <div
          className="hpc-class3-option-pills"
          role="radiogroup"
          aria-label={question.marathi}
        >
          {options.map((option) => {
            const checked = values?.[question.id] === option.id;
            return (
              <label
                key={option.id}
                className={`hpc-class3-radio-pill${checked ? " selected" : ""}`}
              >
                <input
                  type="radio"
                  name={`${namePrefix}-${question.id}`}
                  value={option.id}
                  checked={checked}
                  onChange={() => onChange(question.id, option.id)}
                />
                <span>{option.marathiTitle}</span>
              </label>
            );
          })}
        </div>
      </div>
    ))}
  </div>
);

const HpcCommonPage = ({ user }) => {
  const navigate = useNavigate();
  const { pageId, stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const studentNameParam = searchParams.get("studentName") || "";
  const page = getHpcCommonPage(pageId);
  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isSupportedCommonClass = isHpcCommonFormatClass(parsedClassNumber);
  const classConfig = getHpcClassAcademicConfig(parsedClassNumber);

  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [template, setTemplate] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [templateError, setTemplateError] = useState("");

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  const pageIndex = useMemo(
    () => HPC_COMMON_PAGE_DEFINITIONS.findIndex((item) => item.id === pageId),
    [pageId]
  );

  const selectedSubject =
    page?.type === "subjectAssessment"
      ? getHpcCommonSubject(page.subjectId, parsedClassNumber)
      : null;
  const sessionTemplate =
    selectedSubject && page?.term
      ? template?.subjects?.[selectedSubject.id]?.[page.term] || {}
      : null;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLoadFailed(false);
      setErrorMessage("");
      setNotice("");
      setTemplateError("");
      try {
        if (!page) {
          throw new Error("The requested HPC page does not exist.");
        }
        if (!isSupportedCommonClass || !classConfig) {
          throw new Error(
            "This HPC format is only available for Classes 3, 4, 5, and 6."
          );
        }
        const { students } = await fetchHpcSettingsAndStudents();
        const decodedKey = decodeURIComponent(studentKey || "");
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedKey) || null;
        const schoolInfo = await fetchHpcSchoolInfo(udiseNumber);
        const savedRecord = getHpcRecord(
          udiseNumber,
          academicYear,
          parsedClassNumber,
          decodedKey
        );
        if (!matchedStudent && !savedRecord) {
          throw new Error(
            `The student record was not found. Class ${parsedClassNumber} HPC data cannot be created without an existing student.`
          );
        }
        const loadedTemplate = getHpcCommonTemplate(
          udiseNumber,
          academicYear,
          parsedClassNumber
        );
        if (cancelled) return;
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setTemplate(loadedTemplate);
        const defaults = getInitialPageData(
          page,
          matchedStudent,
          schoolInfo,
          academicYear,
          udiseNumber,
          classConfig
        );
        const savedPage = getCommonStoredPages(savedRecord)[page.id];
        setFormData(mergePageData(page, defaults, savedPage));
      } catch (error) {
        console.error("Unable to load HPC page:", error);
        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            language === "English"
              ? error.message || "The HPC page could not be loaded."
              : "HPC पृष्ठ लोड करता आले नाही."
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
    isSupportedCommonClass,
    language,
    page,
    pageId,
    parsedClassNumber,
    studentKey,
    udiseNumber,
  ]);

  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const studentName =
    getStudentName(student) ||
    record?.studentName ||
    studentNameParam ||
    "Student";
  const query = `?academicYear=${encodeURIComponent(
    academicYear
  )}&studentName=${encodeURIComponent(studentName)}`;

  const sectionStatuses = useMemo(
    () => getHpcCommonProfileStatuses(record),
    [record]
  );

  const navigateToPageId = (targetPageId) => {
    navigate(
      `/hpc-common/${targetPageId}/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}${query}`
    );
  };

  const navigateToPageIndex = (index) => {
    const target = HPC_COMMON_PAGE_DEFINITIONS[index];
    if (target) navigateToPageId(target.id);
  };

  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}${query}`
    );

  const updateField = (fieldName, value) =>
    setFormData((current) => ({ ...current, [fieldName]: value }));

  const updateNestedField = (group, fieldName, value) =>
    setFormData((current) => ({
      ...current,
      [group]: { ...(current[group] || {}), [fieldName]: value },
    }));

  const updateAttendance = (monthId, key, value) =>
    setFormData((current) => ({
      ...current,
      attendance: {
        ...(current.attendance || {}),
        [monthId]: {
          ...(current.attendance?.[monthId] || {}),
          [key]: value,
        },
      },
    }));

  const updateMeasurement = (term, fieldName, value) =>
    setFormData((current) => ({
      ...current,
      measurements: {
        ...(current.measurements || {}),
        [term]: {
          ...(current.measurements?.[term] || {}),
          [fieldName]: value,
        },
      },
    }));

  const handlePhotoUpload = async (fieldName, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await compressPhoto(file);
      updateField(fieldName, encoded);
      setErrorMessage("");
      setNotice("");
    } catch (error) {
      setErrorMessage(
        error.message || "The selected photo could not be processed."
      );
    }
    event.target.value = "";
  };

  const updateTemplateField = (fieldName, value) => {
    if (!selectedSubject || !page?.term) return;
    setTemplate((current) => ({
      ...current,
      subjects: {
        ...current.subjects,
        [selectedSubject.id]: {
          ...current.subjects[selectedSubject.id],
          [page.term]: {
            ...current.subjects[selectedSubject.id][page.term],
            [fieldName]: value,
          },
        },
      },
    }));
    setTemplateError("");
    setNotice("");
  };

  const updateTemplateRubric = (capId, levelId, value) => {
    if (!selectedSubject || !page?.term) return;
    setTemplate((current) => ({
      ...current,
      subjects: {
        ...current.subjects,
        [selectedSubject.id]: {
          ...current.subjects[selectedSubject.id],
          [page.term]: {
            ...current.subjects[selectedSubject.id][page.term],
            customRubric: {
              ...(current.subjects[selectedSubject.id][page.term]
                .customRubric || {}),
              [capId]: {
                ...(current.subjects[selectedSubject.id][page.term].customRubric?.[
                  capId
                ] || {}),
                [levelId]: value,
              },
            },
          },
        },
      },
    }));
    setTemplateError("");
    setNotice("");
  };

  const handleSaveTemplate = () => {
    setTemplateError("");
    try {
      const saved = saveHpcCommonTemplate(
        udiseNumber,
        academicYear,
        parsedClassNumber,
        template
      );
      setTemplate(saved);
      setNotice(
        language === "English"
          ? `Saved ${selectedSubject?.title} (${page?.sessionTitle}) configuration for Class ${parsedClassNumber}.`
          : `इयत्ता ${parsedClassNumber} साठी ${selectedSubject?.marathiTitle} (${page?.marathiSessionTitle}) आराखडा जतन केला.`
      );
    } catch (error) {
      console.error("Unable to save HPC template:", error);
      setTemplateError(
        error.message || "The HPC framework configuration could not be saved."
      );
    }
  };

  const savePage = (markComplete) => {
    setErrorMessage("");
    setNotice("");
    if (!isSupportedCommonClass || !classConfig) {
      setErrorMessage(
        "This HPC format is only available for Classes 3, 4, 5, and 6."
      );
      return;
    }
    if (!udiseNumber || !academicYear || !decodedStudentKey) {
      setErrorMessage(
        "School UDISE number, academic year, and student identity are required."
      );
      return;
    }
    if (loadFailed || (!student && !record)) {
      setErrorMessage(
        `The student or Class ${parsedClassNumber} HPC record could not be verified. No data was saved.`
      );
      return;
    }
    if (markComplete && !isHpcCommonPageComplete(page, formData)) {
      setErrorMessage(
        language === "English"
          ? "Required fields for this section are incomplete. Fill all required entries before marking this page complete."
          : "या विभागातील आवश्यक माहिती अपूर्ण आहे. पृष्ठ पूर्ण करण्यापूर्वी सर्व आवश्यक नोंदी भरा."
      );
      return;
    }

    const now = new Date().toISOString();
    const resolvedClassName =
      student?.currentClass &&
      normalizeClassName(student.currentClass) === parsedClassNumber
        ? student.currentClass
        : `Class ${parsedClassNumber}`;

    const baseRecord =
      record ||
      createInitialHpcProfileRecord({
        udiseNumber,
        student,
        studentKey: decodedStudentKey,
        studentName,
        academicYear,
        className: resolvedClassName,
        division: student?.division || "",
        stageId: stageId || classConfig.stageId,
      });

    const pageData = { ...formData, updatedAt: now };
    const pages = {
      ...getCommonStoredPages(baseRecord),
      [page.id]: pageData,
    };
    const commonPageStatuses = {
      ...getCommonStoredPageStatuses(baseRecord),
      [page.id]: markComplete ? "Completed" : "In Progress",
    };

    const nextCandidateRecord = {
      ...baseRecord,
      sections: {
        ...(baseRecord.sections || {}),
        commonHpc: {
          ...(baseRecord.sections?.commonHpc || {}),
          pages,
        },
        ...(parsedClassNumber === 3
          ? {
              class3Hpc: {
                ...(baseRecord.sections?.class3Hpc || {}),
                pages,
              },
            }
          : {}),
      },
      commonPageStatuses,
      ...(parsedClassNumber === 3
        ? { class3PageStatuses: commonPageStatuses }
        : {}),
    };
    const nextProfileStatuses =
      getHpcCommonProfileStatuses(nextCandidateRecord);
    const completedSections = HPC_COMMON_PROFILE_SECTIONS.filter(
      (sec) => nextProfileStatuses[sec.id] === "Completed"
    ).length;
    const allPagesComplete = HPC_COMMON_PAGE_DEFINITIONS.every(
      (def) => commonPageStatuses[def.id] === "Completed"
    );

    const nextRecord = {
      ...nextCandidateRecord,
      studentKey: decodedStudentKey,
      studentName,
      academicYear,
      className: resolvedClassName,
      classNumber: parsedClassNumber,
      division: student?.division || baseRecord.division || "",
      stageId: stageId || classConfig.stageId,
      udiseNumber,
      status: allPagesComplete ? "Completed" : "In Progress",
      completed: allPagesComplete,
      inProgress: !allPagesComplete,
      sectionStatuses: nextProfileStatuses,
      completedSections,
      updatedAt: now,
      createdAt: baseRecord.createdAt || now,
      ...(allPagesComplete ? { completedAt: now } : {}),
    };

    try {
      const saved = saveHpcRecord(udiseNumber, nextRecord);
      setRecord(saved);
      setFormData(pageData);
      setNotice(
        language === "English"
          ? `${markComplete ? "Section marked complete" : "Draft saved"} · Updated ${new Date(now).toLocaleString()}.`
          : `${markComplete ? "विभाग पूर्ण केला" : "मसुदा जतन केला"} · ${new Date(now).toLocaleString()}`
      );
    } catch (error) {
      console.error("Unable to save HPC page:", error);
      setErrorMessage(
        language === "English"
          ? error.message || "The HPC page could not be saved."
          : "HPC पृष्ठ जतन करता आले नाही."
      );
    }
  };

  const renderInputField = (name, label, type = "text", options = {}) => (
    <label
      className={`hpc-class2-field${options.wide ? " hpc-class2-field-wide" : ""}`}
      key={name}
    >
      <span>
        {label}
        {options.required ? " *" : ""}
      </span>
      {options.multiline ? (
        <textarea
          value={formData[name] || ""}
          rows={options.rows || 3}
          onChange={(event) => updateField(name, event.target.value)}
        />
      ) : type === "select" ? (
        <select
          value={formData[name] || ""}
          onChange={(event) => updateField(name, event.target.value)}
        >
          <option value="">Select</option>
          {(options.values || []).map((value) => (
            <option value={value} key={value}>
              {value}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          min={options.min}
          max={options.max}
          step={options.step}
          value={formData[name] || ""}
          onChange={(event) => updateField(name, event.target.value)}
        />
      )}
    </label>
  );

  const renderIntroduction = () => (
    <section className="hpc-class2-card">
      <h2>विद्यार्थी परिचय पत्र · Student Introduction</h2>
      <div className="hpc-class2-intro-profile">
        {formData.photo ? (
          <img src={formData.photo} alt={`${studentName} profile`} />
        ) : (
          <div className="hpc-class2-photo-empty">विद्यार्थी फोटो</div>
        )}
        <label className="hpc-class2-field">
          <span>विद्यार्थी छायाचित्र · Student photograph</span>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => handlePhotoUpload("photo", event)}
          />
        </label>
      </div>
      <div className="hpc-class2-grid">
        {renderInputField("studentName", "नाव (Student Name)", "text", {
          required: true,
        })}
        {renderInputField("rollNumber", "हजेरी क्र. (Roll No.)")}
        {renderInputField("division", "तुकडी (Division)")}
        {renderInputField("grNumber", "जन. रजि. नं. (G.R. No.)")}
        {renderInputField("schoolName", "शाळा (School Name)", "text", {
          required: true,
        })}
        {renderInputField("className", "इयत्ता (Class)", "text", {
          required: true,
        })}
        {renderInputField("academicYear", "शैक्षणिक वर्ष (Academic Year)")}
      </div>
    </section>
  );

  const renderGeneralInformation = () => {
    const attendanceTotals = calculateAttendanceTotals(formData.attendance);
    return (
      <>
        <section className="hpc-class2-card">
          <h2>शाळा व प्रशासकीय माहिती · School & Administrative Details</h2>
          <div className="hpc-class2-grid">
            {renderInputField(
              "schoolNameAndAddress",
              "शाळेचे नाव व पत्ता (School Name & Address)",
              "text",
              { wide: true, required: true }
            )}
            {renderInputField("villageOrWard", "गाव/वॉर्ड (Village / Ward)")}
            {renderInputField("brc", "गट साधन केंद्र (BRC)")}
            {renderInputField("crc", "समूह साधन केंद्र (CRC)")}
            {renderInputField("district", "जिल्हा (District)")}
            {renderInputField("state", "राज्य (State)")}
            {renderInputField("pinCode", "पिन कोड (PIN Code)")}
            {renderInputField("udiseCode", "युडायस+ संकेतांक (UDISE+ Code)")}
            {renderInputField("teacherCode", "शिक्षक संकेतांक (Teacher Code)")}
            {renderInputField("apaarId", "अपार आय.डी. (APAAR ID)")}
            {renderInputField("grNumber", "जन. रजि. नं. (G.R. No.)")}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>सर्वसाधारण माहिती · Student Personal Details</h2>
          <p className="hpc-class2-hint">
            पालकांशी चर्चा करून शिक्षकांनी भरावे. (To be filled by teachers in
            discussion with parents.)
          </p>
          <div className="hpc-class2-intro-profile">
            {formData.photo ? (
              <img src={formData.photo} alt={`${studentName} profile`} />
            ) : (
              <div className="hpc-class2-photo-empty">विद्यार्थी फोटो</div>
            )}
            <label className="hpc-class2-field">
              <span>विद्यार्थी फोटो · Student photograph</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => handlePhotoUpload("photo", event)}
              />
            </label>
          </div>
          <div className="hpc-class2-grid">
            {renderInputField(
              "studentName",
              "विद्यार्थ्याचे नाव (Student Name)",
              "text",
              { required: true }
            )}
            {renderInputField("englishName", "नाव (इंग्रजी) (Name in English)")}
            {renderInputField("rollNumber", "हजेरी क्र. (Roll No.)")}
            {renderInputField("saralId", "सरल आय. डी. (SARAL ID)")}
            {renderInputField("penNo", "PEN No.")}
            {renderInputField("classLevel", "इयत्ता (Class)", "select", {
              values: ["इयत्ता ३ री", "इयत्ता ४ थी", "इयत्ता ५ वी", "इयत्ता ६ वी"],
            })}
            {renderInputField("division", "तुकडी (Division)")}
            {renderInputField("gender", "लिंग (Gender)", "select", {
              values: ["मुलगा", "मुलगी", "इतर"],
            })}
            {renderInputField(
              "dateOfBirth",
              "जन्म दिनांक (Date of Birth)",
              "date"
            )}
            {renderInputField("aadhaarNumber", "आधार क्रमांक (Aadhaar No.)")}
            {renderInputField("bloodGroup", "रक्तगट (Blood Group)")}
            {renderInputField("birthPlace", "जन्म ठिकाण (Birth Place)")}
            {renderInputField(
              "religionCasteCategory",
              "धर्म, जात व प्रवर्ग (Religion, Caste & Category)"
            )}
            {renderInputField("cwsnOrBpl", "दिव्यांग (CWSN) / BPL")}
            {renderInputField(
              "fullAddress",
              "संपूर्ण पत्ता (Full Address)",
              "text",
              { wide: true }
            )}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>शारीरिक मोजमापे · Physical Measurements</h2>
          <div className="hpc-class2-measurements">
            {[
              ["term1", "सत्र १ (Session 1)"],
              ["term2", "सत्र २ (Session 2)"],
            ].map(([term, title]) => (
              <fieldset key={term}>
                <legend>{title}</legend>
                <label className="hpc-class2-field">
                  <span>वजन (Weight in kg)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.measurements?.[term]?.weight || ""}
                    onChange={(event) =>
                      updateMeasurement(term, "weight", event.target.value)
                    }
                  />
                </label>
                <label className="hpc-class2-field">
                  <span>उंची (Height in cm)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.measurements?.[term]?.height || ""}
                    onChange={(event) =>
                      updateMeasurement(term, "height", event.target.value)
                    }
                  />
                </label>
              </fieldset>
            ))}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>कौटुंबिक व पार्श्वभूमी माहिती · Family & Language Details</h2>
          <div className="hpc-class2-grid">
            {renderInputField("motherName", "आईचे नाव (Mother's Name)")}
            {renderInputField(
              "motherEducationOccupation",
              "आईचे शिक्षण व व्यवसाय (Education & Occupation)"
            )}
            {renderInputField(
              "motherMobile",
              "आईचा मोबाईल क्र. (Mobile No.)",
              "tel"
            )}
            {renderInputField("fatherName", "वडिलांचे नाव (Father's Name)")}
            {renderInputField(
              "fatherEducationOccupation",
              "वडिलांचे शिक्षण व व्यवसाय (Education & Occupation)"
            )}
            {renderInputField(
              "fatherMobile",
              "वडिलांचा मोबाईल क्र. (Mobile No.)",
              "tel"
            )}
            {renderInputField(
              "siblings",
              "भावंडे (संख्या/वय) (Siblings Count/Age)"
            )}
            {renderInputField("motherTongue", "मातृभाषा (Mother Tongue)")}
            {renderInputField(
              "mediumOfInstruction",
              "शिक्षणाचे माध्यम (Medium of Instruction)"
            )}
            {renderInputField("areaType", "परिसर (Locality)", "select", {
              values: ["ग्रामीण", "शहरी"],
            })}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>
            उपस्थिती नोंद · Attendance Record (वार्षिक एकूण उपस्थिती:{" "}
            {attendanceTotals.totalPresent} / {attendanceTotals.totalWorking}{" "}
            दिवस · {attendanceTotals.overallPercentage}%)
          </h2>
          <p className="hpc-class2-hint">
            किमान एका महिन्याचे कामाचे दिवस व उपस्थित दिवस भरा (उपस्थित दिवस
            कामाच्या दिवसांपेक्षा जास्त नसावेत).
          </p>
          <div className="hpc-class3-rubric-table-wrap">
            <table className="hpc-class3-attendance-table">
              <thead>
                <tr>
                  <th>महिना (Month)</th>
                  <th>कामाचे दिवस (Working Days)</th>
                  <th>उपस्थित दिवस (Present Days)</th>
                  <th>उपस्थिती (% मध्ये)</th>
                </tr>
              </thead>
              <tbody>
                {HPC_COMMON_MONTHS.map(({ id, marathi }) => {
                  const row = attendanceTotals.byMonth[id];
                  return (
                    <tr key={id}>
                      <td>
                        <strong>{marathi}</strong> ({id})
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`${id} working days`}
                          value={formData.attendance?.[id]?.workingDays || ""}
                          onChange={(event) =>
                            updateAttendance(
                              id,
                              "workingDays",
                              event.target.value
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`${id} present days`}
                          value={formData.attendance?.[id]?.presentDays || ""}
                          onChange={(event) =>
                            updateAttendance(
                              id,
                              "presentDays",
                              event.target.value
                            )
                          }
                        />
                      </td>
                      <td>{row.percentage ? `${row.percentage}%` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="hpc-class2-grid" style={{ marginTop: "0.85rem" }}>
            {renderInputField(
              "absenceReason1",
              "उपस्थिती कमी असल्यास त्याची कारणे — १",
              "text",
              { wide: true }
            )}
            {renderInputField(
              "absenceReason2",
              "उपस्थिती कमी असल्यास त्याची कारणे — २",
              "text",
              { wide: true }
            )}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>आवड (मला यात रस आहे) · Student Interests</h2>
          <div className="hpc-class3-check-grid">
            {HPC_COMMON_INTEREST_OPTIONS.map((item) => (
              <label className="hpc-class3-check-card" key={item.id}>
                <input
                  type="checkbox"
                  checked={Boolean(formData.interests?.[item.id])}
                  onChange={(event) =>
                    updateNestedField(
                      "interests",
                      item.id,
                      event.target.checked
                    )
                  }
                />
                <span>
                  {item.marathiTitle}
                  {language === "English" ? ` (${item.title})` : ""}
                </span>
              </label>
            ))}
          </div>
        </section>
      </>
    );
  };

  const renderAboutMe = () => (
    <>
      <section className="hpc-class2-card">
        <h2>भाग अ (२) — माझ्याबद्दलच्या गोष्टी · About Me</h2>
        <div className="hpc-class2-grid">
          {renderInputField("myName", "माझे नाव (My Name)", "text", {
            required: true,
          })}
          {renderInputField("ageYears", "मी ........... वर्षांचा/ची आहे. (Age)")}
        </div>
        <div className="hpc-class2-intro-profile" style={{ marginTop: "0.9rem" }}>
          {formData.familyPhoto ? (
            <img src={formData.familyPhoto} alt="माझे कुटुंब" />
          ) : (
            <div className="hpc-class2-photo-empty">माझे कुटुंब चित्र</div>
          )}
          <label className="hpc-class2-field">
            <span>
              माझे कुटुंब — चित्र चिकटवा किंवा काढा (Family Photo / Drawing)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => handlePhotoUpload("familyPhoto", event)}
            />
          </label>
        </div>
        {renderInputField(
          "familyNote",
          "माझे कुटुंब — टीप / वर्णन (Family Note)",
          "text",
          { multiline: true, rows: 2, wide: true }
        )}
      </section>

      <section className="hpc-class2-card">
        <h2>माझ्याबद्दलच्या गोष्टी ... · Self-Reflection Prompts</h2>
        <div className="hpc-class2-grid">
          {renderInputField("goodAt", "१. मला हे चांगले जमते ...", "text", {
            multiline: true,
            rows: 2,
            required: true,
          })}
          {renderInputField(
            "notSoGoodAt",
            "२. मला हे फारसे जमत नाही ...",
            "text",
            { multiline: true, rows: 2, required: true }
          )}
          {renderInputField(
            "wantToImprove",
            "३. मला हे कौशल्य सुधारायचे आहे ...",
            "text",
            { multiline: true, rows: 2, required: true }
          )}
          {renderInputField("likeMost", "४. मला हे आवडते ...", "text", {
            multiline: true,
            rows: 2,
            required: true,
          })}
          {renderInputField("dislikeMost", "५. मला हे आवडत नाही...", "text", {
            multiline: true,
            rows: 2,
            required: true,
          })}
        </div>
      </section>

      <section className="hpc-class2-card">
        <h2>
          माझ्या आवडत्या गोष्टी व ध्येये · Favourites, Ambition & Learning Goals
        </h2>
        <div className="hpc-class2-grid">
          {renderInputField("favoriteFood", "आवडते खाद्यपदार्थ (Favourite Food)")}
          {renderInputField("favoriteGame", "आवडता खेळ (Favourite Game)")}
          {renderInputField(
            "favoriteFestival",
            "आवडता सण-उत्सव (Favourite Festival)"
          )}
          {renderInputField(
            "futureAmbition",
            "मी मोठा/मोठी झाल्यावर मला व्हायचे आहे ...",
            "text",
            { wide: true }
          )}
          {renderInputField(
            "roleModel",
            "माझा आदर्श — मला प्रेरणा देणारी एक व्यक्ती"
          )}
          {renderInputField(
            "learningGoal1",
            "या शैक्षणिक वर्षात मला शिकायची गोष्ट १"
          )}
          {renderInputField(
            "learningGoal2",
            "या शैक्षणिक वर्षात मला शिकायची गोष्ट २"
          )}
          {renderInputField(
            "learningGoal3",
            "या शैक्षणिक वर्षात मला शिकायची गोष्ट ३"
          )}
        </div>
      </section>
    </>
  );

  const renderSelfAndPeerFeedback = () => (
    <>
      <section className="hpc-class2-card">
        <h2>मला शाळेत कसे वाटते ? · How I Feel at School</h2>
        <p className="hpc-class2-hint">
          प्रत्येक वाक्यासाठी सर्वाधिक योग्य पर्यायाला निवडा (हो / कधीकधी / नाही /
          खात्री नाही).
        </p>
        <ScaleQuestionList
          questions={HPC_COMMON_SCHOOL_FEELING_QUESTIONS}
          options={HPC_COMMON_FOUR_SCALE}
          values={formData.schoolFeeling}
          namePrefix="school-feeling"
          showEnglishSubtext={language === "English"}
          onChange={(qId, optionId) =>
            updateNestedField("schoolFeeling", qId, optionId)
          }
        />
      </section>

      {[
        { key: "peer1", label: "सहाध्यायी अभिप्राय — सहाध्यायी १ (Peer 1)" },
        { key: "peer2", label: "सहाध्यायी अभिप्राय — सहाध्यायी २ (Peer 2)" },
      ].map(({ key, label }) => (
        <section className="hpc-class2-card" key={key}>
          <h2>{label}</h2>
          <div className="hpc-class2-grid" style={{ marginBottom: "0.75rem" }}>
            <label className="hpc-class2-field">
              <span>माझे नाव (Peer's Name)</span>
              <input
                value={formData[key]?.myName || ""}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    [key]: {
                      ...(current[key] || {}),
                      myName: event.target.value,
                    },
                  }))
                }
              />
            </label>
            <label className="hpc-class2-field">
              <span>माझ्या मित्र/मैत्रिणीचे नाव (Friend's Name) *</span>
              <input
                value={formData[key]?.friendName || ""}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    [key]: {
                      ...(current[key] || {}),
                      friendName: event.target.value,
                    },
                  }))
                }
              />
            </label>
          </div>
          <ScaleQuestionList
            questions={HPC_COMMON_PEER_FEEDBACK_QUESTIONS}
            options={HPC_COMMON_FOUR_SCALE}
            values={formData[key]?.responses}
            namePrefix={key}
            showEnglishSubtext={language === "English"}
            onChange={(qId, optionId) =>
              setFormData((current) => ({
                ...current,
                [key]: {
                  ...(current[key] || {}),
                  responses: {
                    ...(current[key]?.responses || {}),
                    [qId]: optionId,
                  },
                },
              }))
            }
          />
        </section>
      ))}

      <section className="hpc-class2-card">
        <h2>
          तुमचे मूल महत्त्वाचे आहे ! · तुमच्या मुलासाठी घरी उपलब्ध असलेल्या
          साधनांवर खूण (✓) करा.
        </h2>
        <div className="hpc-class3-check-grid">
          {HPC_COMMON_HOME_RESOURCES.map((item) => (
            <label className="hpc-class3-check-card" key={item.id}>
              <input
                type="checkbox"
                checked={Boolean(formData.homeResources?.[item.id])}
                onChange={(event) =>
                  updateNestedField(
                    "homeResources",
                    item.id,
                    event.target.checked
                  )
                }
              />
              <span>
                {item.marathi}
                {language === "English" ? ` (${item.english})` : ""}
              </span>
            </label>
          ))}
        </div>
        <div className="hpc-class2-grid" style={{ marginTop: "0.75rem" }}>
          {renderInputField(
            "otherResources",
            "इतर काही (कृपया नमूद करा) (Other Resources)",
            "text",
            { wide: true }
          )}
        </div>
      </section>

      <section className="hpc-class2-card">
        <h2>
          मला तुमच्या मुलाला अधिक चांगले कसे जाणून घेता येईल ? · Parent
          Questionnaire
        </h2>
        <ScaleQuestionList
          questions={HPC_COMMON_PARENT_QUESTIONS}
          options={HPC_COMMON_FOUR_SCALE}
          values={formData.parentQuestionnaire}
          namePrefix="parent-questionnaire"
          showEnglishSubtext={language === "English"}
          onChange={(qId, optionId) =>
            updateNestedField("parentQuestionnaire", qId, optionId)
          }
        />
      </section>

      <section className="hpc-class2-card">
        <h2>
          माझ्या मुलाला यामध्ये साहाय्याची गरज आहे... · Learning Support Needed
        </h2>
        <div className="hpc-class3-check-grid">
          {HPC_COMMON_SUPPORT_AREAS.map((item) => (
            <label className="hpc-class3-check-card" key={item.id}>
              <input
                type="checkbox"
                checked={Boolean(formData.supportAreas?.[item.id])}
                onChange={(event) =>
                  updateNestedField(
                    "supportAreas",
                    item.id,
                    event.target.checked
                  )
                }
              />
              <span>
                {item.marathi}
                {language === "English" ? ` (${item.english})` : ""}
              </span>
            </label>
          ))}
        </div>
        <div className="hpc-class2-grid" style={{ marginTop: "0.75rem" }}>
          {renderInputField(
            "otherSupportArea",
            "इतर विषय क्षेत्रे — नमूद करा (Other Support Areas)",
            "text",
            { wide: true }
          )}
        </div>
      </section>
    </>
  );

  const renderSubjectAssessment = () => {
    if (!selectedSubject || !sessionTemplate || !classConfig) return null;
    const effectiveFramework = {
      curricularGoals:
        formData.framework?.curricularGoals ||
        sessionTemplate.curricularGoals ||
        "",
      competencies:
        formData.framework?.competencies || sessionTemplate.competencies || "",
      learningOutcomes:
        formData.framework?.learningOutcomes ||
        sessionTemplate.learningOutcomes ||
        "",
      activities:
        formData.framework?.activities || sessionTemplate.activities || "",
      assessmentMethod:
        formData.framework?.assessmentMethod ||
        sessionTemplate.assessmentMethod ||
        "",
      responseOptionsNote:
        formData.framework?.responseOptionsNote ||
        sessionTemplate.responseOptionsNote ||
        "",
    };
    const effectiveRubric = getEffectiveSubjectRubric(
      selectedSubject,
      sessionTemplate
    );

    return (
      <>
        <section className="hpc-class3-session-bar">
          <div>
            <strong>{selectedSubject.subjectDisplayLabel}</strong>
          </div>
          <div className="hpc-class3-session-tabs" role="tablist">
            {[
              { term: "term-1", label: "सत्र १ · Session 1" },
              { term: "term-2", label: "सत्र २ · Session 2" },
            ].map((item) => (
              <button
                type="button"
                key={item.term}
                role="tab"
                aria-selected={page.term === item.term}
                className={`hpc-class3-session-tab${page.term === item.term ? " active" : ""}`}
                onClick={() =>
                  navigateToPageId(`${selectedSubject.id}-${item.term}`)
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {classConfig.rubricPendingMessage ? (
          <div className="hpc-class3-note-banner" role="status">
            <strong>Pending Class {parsedClassNumber} Academic Content:</strong>{" "}
            {classConfig.rubricPendingMessage}
          </div>
        ) : null}

        {selectedSubject.standardNote ? (
          <div className="hpc-class3-note-banner">
            {selectedSubject.standardNote}
          </div>
        ) : null}

        <details className="hpc-class2-config">
          <summary>
            इयत्ता {parsedClassNumber} · रचनात्मक मूल्यमापन आराखडा (
            {page.marathiSessionTitle}) — शाळा व शैक्षणिक वर्ष स्वरूप जतन करा
          </summary>
          <p>
            इयत्ता {parsedClassNumber} साठी अभ्यासक्रमाची ध्येये, क्षमता, अध्ययन
            निष्पत्ती, उपक्रम, मूल्यमापन व रुब्रिक वर्णक येथे नोंदवा. ही
            माहिती या शाळेच्या इयत्ता {parsedClassNumber} च्या विद्यार्थ्यांसाठी
            स्वतंत्रपणे जतन होते.
          </p>
          <div className="hpc-class2-grid">
            {[
              [
                "curricularGoals",
                "अभ्यासक्रमाची ध्येये (एक किंवा अधिक निवडता येतील)",
              ],
              ["competencies", "क्षमता (एक किंवा अधिक निवडता येतील)"],
              ["learningOutcomes", "अध्ययन निष्पत्ती"],
              ["activities", "उपक्रम"],
              ["assessmentMethod", "मूल्यमापन"],
              [
                "responseOptionsNote",
                "प्रतिसाद पर्याय / विशेष सूचना (ऐच्छिक)",
              ],
            ].map(([key, label]) => (
              <label
                className="hpc-class2-field hpc-class2-field-wide"
                key={key}
              >
                <span>{label}</span>
                <textarea
                  rows="2"
                  value={sessionTemplate[key] || ""}
                  onChange={(event) =>
                    updateTemplateField(key, event.target.value)
                  }
                />
              </label>
            ))}
          </div>

          <h3>
            इयत्ता {parsedClassNumber} साठी सानुकूल रुब्रिक वर्णक (ऐच्छिक /
            प्रलंबित असल्यास भरा)
          </h3>
          <div className="hpc-class3-rubric-table-wrap">
            <table className="hpc-class3-rubric-table">
              <thead>
                <tr>
                  <th>क्षमता</th>
                  {HPC_COMMON_LEVELS.map((level) => (
                    <th key={level.id}>
                      {level.marathiTitle} ({level.title})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HPC_COMMON_CAPABILITIES.map((cap) => (
                  <tr key={cap.id}>
                    <th>{cap.marathiTitle}</th>
                    {HPC_COMMON_LEVELS.map((level) => (
                      <td key={level.id}>
                        <textarea
                          rows="2"
                          aria-label={`Class ${parsedClassNumber} ${selectedSubject.title} ${cap.title} ${level.title} descriptor`}
                          value={
                            sessionTemplate.customRubric?.[cap.id]?.[
                              level.id
                            ] || ""
                          }
                          placeholder={
                            selectedSubject.rubric?.[cap.id]?.[level.id] ||
                            "Enter class-specific descriptor"
                          }
                          onChange={(event) =>
                            updateTemplateRubric(
                              cap.id,
                              level.id,
                              event.target.value
                            )
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="hpc-class2-button"
            style={{ marginTop: "0.7rem" }}
            onClick={handleSaveTemplate}
          >
            <Save /> आराखडा जतन करा · Save Class {parsedClassNumber} Configuration
          </button>
          {templateError ? (
            <p className="hpc-class2-error" role="alert">
              {templateError}
            </p>
          ) : null}
        </details>

        <section className="hpc-class2-card">
          <h2>
            रचनात्मक मूल्यमापन आराखडा ({page.marathiSessionTitle}) · Student
            Context
          </h2>
          <p className="hpc-class2-hint">
            शाळास्तरीय आराखडा आपोआप लागू होतो; आवश्यक असल्यास विद्यार्थ्यानुसार बदल
            करता येतील.
          </p>
          <div className="hpc-class2-grid">
            {[
              [
                "curricularGoals",
                "अभ्यासक्रमाची ध्येये (Curricular Goals)",
              ],
              ["competencies", "क्षमता (Competencies)"],
              ["learningOutcomes", "अध्ययन निष्पत्ती (Learning Outcomes)"],
              ["activities", "उपक्रम (Activities)"],
              ["assessmentMethod", "मूल्यमापन (Assessment)"],
            ].map(([key, label]) => (
              <label
                className="hpc-class2-field hpc-class2-field-wide"
                key={key}
              >
                <span>{label}</span>
                <textarea
                  rows="2"
                  value={effectiveFramework[key]}
                  onChange={(event) =>
                    updateNestedField("framework", key, event.target.value)
                  }
                />
              </label>
            ))}
          </div>
          {effectiveFramework.responseOptionsNote ? (
            <p className="hpc-class2-hint">
              <strong>प्रतिसाद सूचना:</strong>{" "}
              {effectiveFramework.responseOptionsNote}
            </p>
          ) : null}
        </section>

        <section className="hpc-class2-card">
          <h2>
            मूल्यमापन रुब्रिक व शिक्षकांचा अभिप्राय ({page.marathiSessionTitle}) ·
            Rubric & Teacher Assessment
          </h2>
          <p className="hpc-class2-hint">
            प्रत्येक क्षमतेच्या कामगिरी स्तर दर्शवण्यासाठी योग्य स्तर निवडा
            (प्रारंभिक / प्रवीण / प्रगत).
          </p>
          <div className="hpc-class3-rubric-table-wrap">
            <table className="hpc-class3-rubric-table">
              <thead>
                <tr>
                  <th>क्षमता (Capability)</th>
                  {HPC_COMMON_LEVELS.map((level) => (
                    <th key={level.id}>
                      {level.marathiTitle} ({level.title})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HPC_COMMON_CAPABILITIES.map((cap) => {
                  const selectedLevel =
                    formData.capabilityRatings?.[cap.id] || "";
                  return (
                    <tr key={cap.id}>
                      <th>
                        {cap.marathiTitle}
                        <br />
                        <small>{cap.title}</small>
                      </th>
                      {HPC_COMMON_LEVELS.map((level) => {
                        const checked = selectedLevel === level.id;
                        const descriptor = effectiveRubric[cap.id]?.[level.id];
                        return (
                          <td
                            key={level.id}
                            className={`hpc-class3-rubric-cell${checked ? " selected" : ""}`}
                          >
                            <label className="hpc-class3-rubric-choice">
                              <input
                                type="radio"
                                name={`cap-${cap.id}`}
                                value={level.id}
                                checked={checked}
                                onChange={() =>
                                  updateNestedField(
                                    "capabilityRatings",
                                    cap.id,
                                    level.id
                                  )
                                }
                              />
                              <span>
                                {descriptor ||
                                  `${level.marathiTitle} (इयत्ता ${parsedClassNumber} वर्णक प्रलंबित)`}
                              </span>
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="hpc-class2-grid">
            {renderInputField(
              "observations",
              "निरीक्षण नोंदी (Teacher Observations)",
              "text",
              { multiline: true, rows: 3, wide: true }
            )}
            {renderInputField(
              "challenges",
              "विद्यार्थ्याला कोणती आव्हाने आली ? (Challenges Faced)",
              "text",
              { multiline: true, rows: 3 }
            )}
            {renderInputField(
              "solutions",
              "ती आव्हाने कशी दूर केली गेली ? (How Challenges Were Addressed)",
              "text",
              { multiline: true, rows: 3 }
            )}
          </div>
        </section>

        <section className="hpc-class2-card">
          <h2>
            स्वयं-मूल्यमापन ({page.marathiSessionTitle}) · Student
            Self-Assessment
          </h2>
          <p className="hpc-class2-hint">
            प्रत्येक विधानासाठी योग्य पर्याय निवडा (हो / नाही / माहीत नाही).
          </p>
          <ScaleQuestionList
            questions={HPC_COMMON_SUBJECT_SELF_QUESTIONS}
            options={HPC_COMMON_SUBJECT_SELF_SCALE}
            values={formData.selfAssessment}
            namePrefix={`${selectedSubject.id}-${page.term}-self`}
            showEnglishSubtext={language === "English"}
            onChange={(qId, optionId) =>
              updateNestedField("selfAssessment", qId, optionId)
            }
          />
        </section>
      </>
    );
  };

  const renderSummary = () => {
    const syncEmptyFromSavedSessions = () => {
      setFormData((current) => {
        const nextSubjects = { ...(current.subjects || {}) };
        const storedPages = getCommonStoredPages(record);
        HPC_COMMON_SUBJECT_DEFINITIONS.forEach((subject) => {
          const term2Ratings =
            storedPages[`${subject.id}-term-2`]?.capabilityRatings || {};
          const term1Ratings =
            storedPages[`${subject.id}-term-1`]?.capabilityRatings || {};
          const existing = nextSubjects[subject.id]?.capabilityLevels || {};
          nextSubjects[subject.id] = {
            ...(nextSubjects[subject.id] || {}),
            capabilityLevels: {
              awareness:
                existing.awareness ||
                term2Ratings.awareness ||
                term1Ratings.awareness ||
                "",
              sensitivity:
                existing.sensitivity ||
                term2Ratings.sensitivity ||
                term1Ratings.sensitivity ||
                "",
              creativity:
                existing.creativity ||
                term2Ratings.creativity ||
                term1Ratings.creativity ||
                "",
            },
          };
        });
        return { ...current, subjects: nextSubjects };
      });
    };

    const levelLabel = (levelId) =>
      HPC_COMMON_LEVELS.find((l) => l.id === levelId)?.marathiTitle || "—";
    const storedPages = getCommonStoredPages(record);

    return (
      <>
        <section className="hpc-class2-card">
          <div className="hpc-class3-summary-card-head">
            <div>
              <h2>भाग क — शैक्षणिक वर्षाचा सारांश · Academic Year Summary</h2>
              <p className="hpc-class2-hint">
                योग्य कामगिरी स्तर वर्णकावर खूण करा आणि संपूर्ण शैक्षणिक वर्षातील
                कामगिरीच्या आधारे प्रत्येक विषयासाठी निरीक्षण नोंद लिहा.
              </p>
            </div>
            <button
              type="button"
              className="hpc-class2-button hpc-class2-button-secondary"
              onClick={syncEmptyFromSavedSessions}
            >
              <Sync /> जतन सत्रावरून रिकामे स्तर भरा
            </button>
          </div>

          {HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => {
            const term1 =
              storedPages[`${subject.id}-term-1`]?.capabilityRatings || {};
            const term2 =
              storedPages[`${subject.id}-term-2`]?.capabilityRatings || {};
            const savedSubjectSummary = formData.subjects?.[subject.id] || {};
            return (
              <article className="hpc-class3-summary-card" key={subject.id}>
                <div className="hpc-class3-summary-card-head">
                  <h3>
                    {subject.marathiTitle} ({subject.title})
                  </h3>
                  <div className="hpc-class3-session-badges">
                    <span className="hpc-class3-session-badge">
                      सत्र १: {levelLabel(term1.awareness)} /{" "}
                      {levelLabel(term1.sensitivity)} /{" "}
                      {levelLabel(term1.creativity)}
                    </span>
                    <span className="hpc-class3-session-badge">
                      सत्र २: {levelLabel(term2.awareness)} /{" "}
                      {levelLabel(term2.sensitivity)} /{" "}
                      {levelLabel(term2.creativity)}
                    </span>
                  </div>
                </div>
                <div className="hpc-class3-question-list">
                  {HPC_COMMON_CAPABILITIES.map((cap) => (
                    <div className="hpc-class3-question-row" key={cap.id}>
                      <div className="hpc-class3-question-text">
                        <strong>
                          {cap.marathiTitle} ({cap.title})
                        </strong>
                      </div>
                      <div className="hpc-class3-option-pills">
                        {HPC_COMMON_LEVELS.map((level) => {
                          const checked =
                            savedSubjectSummary.capabilityLevels?.[cap.id] ===
                            level.id;
                          return (
                            <label
                              key={level.id}
                              className={`hpc-class3-radio-pill${checked ? " selected" : ""}`}
                            >
                              <input
                                type="radio"
                                name={`summary-${subject.id}-${cap.id}`}
                                value={level.id}
                                checked={checked}
                                onChange={() =>
                                  setFormData((current) => ({
                                    ...current,
                                    subjects: {
                                      ...(current.subjects || {}),
                                      [subject.id]: {
                                        ...(current.subjects?.[subject.id] ||
                                          {}),
                                        capabilityLevels: {
                                          ...(current.subjects?.[subject.id]
                                            ?.capabilityLevels || {}),
                                          [cap.id]: level.id,
                                        },
                                      },
                                    },
                                  }))
                                }
                              />
                              <span>{level.marathiTitle}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <label
                  className="hpc-class2-field hpc-class2-field-wide"
                  style={{ marginTop: "0.7rem" }}
                >
                  <span>निरीक्षण नोंद — {subject.marathiTitle}</span>
                  <textarea
                    rows="2"
                    value={savedSubjectSummary.observation || ""}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        subjects: {
                          ...(current.subjects || {}),
                          [subject.id]: {
                            ...(current.subjects?.[subject.id] || {}),
                            observation: event.target.value,
                          },
                        },
                      }))
                    }
                  />
                </label>
              </article>
            );
          })}
        </section>

        <section className="hpc-class2-card">
          <h2>एकूण वार्षिक कामगिरी व अभिप्राय · Overall Annual Performance</h2>
          <div className="hpc-class3-question-list">
            {HPC_COMMON_CAPABILITIES.map((cap) => (
              <div className="hpc-class3-question-row" key={cap.id}>
                <div className="hpc-class3-question-text">
                  <strong>
                    एकूण — {cap.marathiTitle} ({cap.title}) *
                  </strong>
                </div>
                <div className="hpc-class3-option-pills">
                  {HPC_COMMON_LEVELS.map((level) => {
                    const checked =
                      formData.overall?.capabilityLevels?.[cap.id] === level.id;
                    return (
                      <label
                        key={level.id}
                        className={`hpc-class3-radio-pill${checked ? " selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name={`overall-${cap.id}`}
                          value={level.id}
                          checked={checked}
                          onChange={() =>
                            setFormData((current) => ({
                              ...current,
                              overall: {
                                ...(current.overall || {}),
                                capabilityLevels: {
                                  ...(current.overall?.capabilityLevels || {}),
                                  [cap.id]: level.id,
                                },
                              },
                            }))
                          }
                        />
                        <span>{level.marathiTitle}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <label
            className="hpc-class2-field hpc-class2-field-wide"
            style={{ marginTop: "0.85rem" }}
          >
            <span>एकूण वार्षिक निरीक्षण नोंद व अभिप्राय *</span>
            <textarea
              rows="5"
              value={formData.overall?.observation || ""}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  overall: {
                    ...(current.overall || {}),
                    observation: event.target.value,
                  },
                }))
              }
            />
          </label>
        </section>
      </>
    );
  };

  const renderCredits = () => {
    if (!classConfig) return null;
    const isOverallInfoComplete = isHpcCommonOverallInfoComplete(record);
    const showStageCreditReference = Boolean(
      classConfig.stageCreditReference && isOverallInfoComplete
    );
    return (
      <>
        {classConfig.creditPendingMessage ? (
          <div className="hpc-class3-note-banner" role="status">
            <strong>Pending Class {parsedClassNumber} Credit Values:</strong>{" "}
            {classConfig.creditPendingMessage}
          </div>
        ) : null}

        {showStageCreditReference ? (
          <section className="hpc-class2-card">
            <h2>
              HPC द्वारे मिळवलेले श्रेयांक · राष्ट्रीय श्रेयांक आराखडा (NCFF) —{" "}
              {classConfig.classMarathiTitle}
            </h2>
            <div className="hpc-class3-rubric-table-wrap">
              <table className="hpc-class3-rubric-table">
                <thead>
                  <tr>
                    <th>टप्पा / गट / शैक्षणिक कार्यक्रम</th>
                    <th>उत्तीर्ण शालेय इयत्ता / दरवर्षी मिळवलेले श्रेयांक</th>
                    <th>HPC पूर्ण केल्याने मिळवलेले श्रेयांक (७०%)</th>
                    <th>
                      VET व कौशल्य पातळीच्या शैक्षणिक समतुल्यतेसाठी अतिरिक्त
                      आवश्यकता
                    </th>
                    <th>सामायिक राष्ट्रीय श्रेयांक आराखडा स्तर</th>
                    <th>मिळवलेले एकूण श्रेयांक-गुण</th>
                    <th>HPC पूर्ण केल्याने मिळवलेले श्रेयांक-गुण (७०%)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{classConfig.stageCreditReference.stageGroup}</td>
                    <td>
                      {
                        classConfig.stageCreditReference.classRow
                          .gradeAndAnnualCredits
                      }
                    </td>
                    <td>
                      {classConfig.stageCreditReference.classRow.hpcCredits70}
                    </td>
                    <td>
                      {classConfig.stageCreditReference.classRow.vetRequirement}
                    </td>
                    <td>
                      {classConfig.stageCreditReference.classRow.ncfCreditLevel}
                    </td>
                    <td>
                      {
                        classConfig.stageCreditReference.classRow
                          .totalCreditPoints
                      }
                    </td>
                    <td>
                      {
                        classConfig.stageCreditReference.classRow
                          .hpcCreditPoints70
                      }
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="hpc-class2-hint">
              {classConfig.stageCreditReference.note}
            </p>
          </section>
        ) : classConfig.stageCreditReference ? (
          <div className="hpc-class3-note-banner" role="status">
            {language === "English"
              ? `The ${classConfig.classTitle} NCFF overall earned credits section will be created once all overall HPC card sections are completed.`
              : `${classConfig.classMarathiTitle} साठी राष्ट्रीय श्रेयांक आराखडा (NCFF) विभाग संपूर्ण HPC कार्ड माहिती पूर्ण भरल्यानंतर तयार होईल.`}
          </div>
        ) : null}

        <section className="hpc-class2-card">
          <h2>{classConfig.classMarathiTitle} — विषयनिहाय श्रेयांक संदर्भ तक्ता</h2>
          <div className="hpc-class3-rubric-table-wrap">
            <table className="hpc-class3-rubric-table">
              <thead>
                <tr>
                  <th>क्र.</th>
                  <th>अध्ययन मानक (स्तंभ १)</th>
                  <th>HPC पूर्ण केल्याने मिळवलेले श्रेयांक (७०%) (स्तंभ २)</th>
                  <th>राष्ट्रीय श्रेयांक आराखडा स्तर (स्तंभ ३)</th>
                  <th>श्रेयांक-गुण (स्तंभ ४ = स्तंभ २ × स्तंभ ३)</th>
                  <th>विद्यार्थ्याने मिळवलेले श्रेयांक-गुण (स्तंभ ५)</th>
                </tr>
              </thead>
              <tbody>
                {classConfig.subjectCreditTable.map((row) => (
                  <tr key={row.subjectId}>
                    <td>{row.srNo}</td>
                    <td>{row.learningStandard}</td>
                    <td>{row.hpcCredits70}</td>
                    <td>{row.ncfLevel}</td>
                    <td>{row.creditPoints}</td>
                    <td>
                      <input
                        type="text"
                        className="hpc-class3-credit-input"
                        aria-label={`${row.learningStandard} earned credits`}
                        value={formData.earnedCredits?.[row.subjectId] || ""}
                        onChange={(event) =>
                          updateNestedField(
                            "earnedCredits",
                            row.subjectId,
                            event.target.value
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="hpc-class2-permission">
            <input
              type="checkbox"
              checked={Boolean(formData.confirmed)}
              onChange={(event) =>
                updateField("confirmed", event.target.checked)
              }
            />
            {classConfig.classMarathiTitle} च्या श्रेयांक संदर्भ तक्त्याची पडताळणी
            पूर्ण झाली आहे (Class {parsedClassNumber} credit reference verified) *
          </label>
        </section>
      </>
    );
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
  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          Loading Class {parsedClassNumber || ""} HPC page…
        </section>
      </main>
    );
  }
  if (loadFailed) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>HPC could not be loaded</h1>
          <p>{errorMessage}</p>
        </section>
      </main>
    );
  }
  if (!page || !isSupportedCommonClass || !classConfig) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>
            {!isSupportedCommonClass
              ? "This HPC format is only available for Classes 3, 4, 5, and 6"
              : "HPC page not found"}
          </h1>
        </section>
      </main>
    );
  }

  const pageStatus = getHpcCommonPageStatus(record, page.id);
  const pageTitle = language === "English" ? page.title : page.marathiTitle;
  const sessionTitle =
    language === "English" ? page.sessionTitle : page.marathiSessionTitle;
  const pageDescription = [
    studentName,
    `${student?.currentClass || classConfig.classTitle}${student?.division ? ` · ${student.division}` : ""}`,
    academicYear,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-class2-page hpc-class3-page">
      <section className="hpc-selection-toolbar">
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
      </section>

      <nav
        className="hpc-class3-subnav"
        aria-label={`Class ${parsedClassNumber} HPC sections`}
      >
        {HPC_COMMON_PROFILE_SECTIONS.map((sec) => {
          const secStatus = sectionStatuses[sec.id] || "Not Started";
          const isActive = page.sectionId === sec.id;
          return (
            <button
              type="button"
              key={sec.id}
              className={`hpc-class3-nav-pill${isActive ? " active" : ""}`}
              onClick={() => navigateToPageId(sec.defaultPageId)}
            >
              <span
                className={`hpc-class3-dot hpc-class3-dot-${secStatus
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              />
              <span>{language === "English" ? sec.name : sec.marathiName}</span>
            </button>
          );
        })}
      </nav>

      <header className="hpc-class2-header">
        <span className="hpc-kicker">
          {language === "English"
            ? `${classConfig.classTitle.toUpperCase()} · ${classConfig.stageTitle.toUpperCase()} · HOLISTIC PROGRESS CARD`
            : `${classConfig.classMarathiTitle} · ${classConfig.stageMarathiTitle} · समग्र प्रगतिपत्रक (HPC)`}
        </span>
        <h1>{pageTitle}</h1>
        {sessionTitle ? <p>{sessionTitle}</p> : null}
        <p>{pageDescription}</p>
        <span
          className={`hpc-class2-status hpc-class2-status-${pageStatus
            .toLowerCase()
            .replace(/\s+/g, "-")}`}
        >
          {pageStatus}
        </span>
      </header>

      {errorMessage ? (
        <p className="hpc-class2-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {notice ? (
        <p className="hpc-class2-notice" role="status">
          {notice}
        </p>
      ) : null}

      {page.type === "introduction" ? renderIntroduction() : null}
      {page.type === "generalInformation" ? renderGeneralInformation() : null}
      {page.type === "aboutMe" ? renderAboutMe() : null}
      {page.type === "selfAndPeerFeedback" ? renderSelfAndPeerFeedback() : null}
      {page.type === "subjectAssessment" ? renderSubjectAssessment() : null}
      {page.type === "summary" ? renderSummary() : null}
      {page.type === "credits" ? renderCredits() : null}

      {record?.updatedAt ? (
        <p className="hpc-class2-updated">
          Last record update: {new Date(record.updatedAt).toLocaleString()}
        </p>
      ) : null}

      <div className="hpc-class2-actions">
        <button
          type="button"
          className="hpc-class2-button hpc-class2-button-secondary"
          onClick={() => savePage(false)}
        >
          <Save /> Save Draft
        </button>
        <button
          type="button"
          className="hpc-class2-button"
          onClick={() => savePage(true)}
        >
          Mark Page Complete
        </button>
      </div>

      <nav
        className="hpc-class2-page-nav"
        aria-label={`Class ${parsedClassNumber} page navigation`}
      >
        <button
          type="button"
          className="hpc-back-button"
          onClick={() => navigateToPageIndex(pageIndex - 1)}
          disabled={pageIndex <= 0}
        >
          <ChevronLeft /> Previous page
        </button>
        <span>
          Section {pageIndex + 1} of {HPC_COMMON_PAGE_DEFINITIONS.length}
        </span>
        <button
          type="button"
          className="hpc-back-button"
          onClick={() => navigateToPageIndex(pageIndex + 1)}
          disabled={pageIndex >= HPC_COMMON_PAGE_DEFINITIONS.length - 1}
        >
          Next page <ChevronRight />
        </button>
      </nav>
    </main>
  );
};

export default HpcCommonPage;
