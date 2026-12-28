import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
} from "@mui/icons-material";
import {
  appendHpcCanvasToPdf,
  buildHpcHtml2CanvasOptions,
  DEVELOPMENT_AREA_QUALITATIVE_GROUPS,
  DEVELOPMENT_AREA_QUALITATIVE_NOTE,
  QUALITATIVE_PROGRESS_LEVELS,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
} from "./hpcService";
import { QualitativeProgressGraphic } from "./HpcDevelopmentAreaAssessment";
import {
  buildHpcPreviewPages,
  getHpcPreviewCompletion,
  HPC_PREVIEW_PAGE_COUNT,
  HPC_SUMMARY_ROWS,
} from "./hpcPreviewData";
import "./HpcDashboard.css";

const isAdminUser = (user) =>
  user?.status ===
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
  user?.status === "admin" ||
  user?.role === "admin" ||
  user?.selectedPages?.includes("/hpc-dashboard");

const getStudentKey = (student) =>
  String(
    student.id ||
      student.registerNo ||
      student.srNo ||
      student.serialNo ||
      student.rollNo ||
      ""
  );

const getStudentName = (student) =>
  [student.stdName, student.stdFather, student.stdSurname]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  student.fullName ||
  student.name ||
  student.studentName ||
  "";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "";

const INTEREST_LABELS = {
  reading: "वाचन",
  dancing: "नृत्य",
  singing: "गायन",
  musicalInstrument: "वादन",
  childWork: "बालकाम",
  yoga: "योगाभ्यास",
  art: "कला",
  handicraft: "हस्तकला",
  cooking: "पाककला",
  creativeWriting: "सर्जनशील लेखन",
  other: "इतर",
};

const FIELD_LABELS = {
  objectives: "अभ्यासक्रमाची व्याप्ती",
  competencies: "क्षमता",
  activities: "उपक्रम",
  questions: "प्रश्न",
  selfAssessment: "स्व-मूल्यांकन",
  peerAssessment: "सहाध्यायी मूल्यांकन",
  teacherAssessment: "शिक्षक मूल्यांकन",
  parentObservation: "पालक निरीक्षण",
  parentComment: "पालकांची टिप्पणी",
  teacherFeedback: "शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय",
  guidanceRecommendations: "पुढील इयत्तेसाठी मार्गदर्शन व शिफारस",
  classTeacherSignature: "वर्गशिक्षकाची स्वाक्षरी",
  parentSignature: "पालकाची स्वाक्षरी",
  principalSignature: "मुख्याध्यापकाची स्वाक्षरी व शिक्का",
  firstTermNotes: "प्रथम सत्रातील नोंदी",
  secondTermNotes: "द्वितीय सत्रातील नोंदी",
  updatedAt: "शेवटचे अद्ययावत",
  createdAt: "तयार केल्याची तारीख",
  studentName: "विद्यार्थ्याचे नाव",
  stdName: "विद्यार्थ्याचे नाव",
  stdFather: "वडिलांचे नाव",
  stdSurname: "आडनाव",
  gender: "लिंग",
  dateOfBirth: "जन्मतारीख",
  birthDate: "जन्मतारीख",
  dob: "जन्मतारीख",
  admissionNo: "प्रवेश क्रमांक",
  admissionNumber: "प्रवेश क्रमांक",
  rollNo: "हजेरी क्रमांक",
  rollNumber: "हजेरी क्रमांक",
  currentClass: "वर्ग",
  className: "इयत्ता",
  division: "तुकडी",
  academicYear: "शैक्षणिक वर्ष",
  birthPlace: "जन्मठिकाण",
  religion: "धर्म",
  caste: "जात",
  bloodGroup: "रक्तगट",
  schoolName: "शाळेचे नाव",
  schoolAddress: "शाळेचा पत्ता",
  udiseNumber: "युडायस (UDISE) क्रमांक",
  schoolCode: "शाळा संकेतांक",
  medium: "माध्यम",
  language: "भाषा",
  fatherName: "वडिलांचे नाव",
  motherName: "आईचे नाव",
  fatherMobile: "वडिलांचा मोबाईल",
  motherMobile: "आईचा मोबाईल",
  guardianName: "पालकाचे नाव",
  guardianMobile: "पालकांचा मोबाईल",
  familyOccupation: "पालकांचा व्यवसाय",
  familyAddress: "घरचा पत्ता",
  postalCode: "पिन कोड",
  aparId: "अपार (APAAR) आय.डी.",
  penNumber: "PEN क्रमांक",
  grNumber: "जनरल रजिस्टर (G.R.) नं.",
  mobileNumber: "मोबाईल क्रमांक",
  cwsn: "दिव्यांग (CWSN)",
  address: "पत्ता",
  age: "वय (वर्षे)",
  homeAddress: "घरचा पत्ता",
  familyDescription: "माझ्या कुटुंबाविषयी",
  dream: "माझे स्वप्न / ध्येय",
  friends: "माझे मित्र",
  favouriteColour: "आवडता रंग",
  favouriteFood: "आवडता पदार्थ",
  favouriteAnimal: "आवडता प्राणी",
  favouriteFlower: "आवडते फूल",
  favouriteGame: "आवडता खेळ",
  favouriteSubject: "आवडता विषय",
  interests: "माझ्या आवडी",
  specialSkills: "माझी विशेष कौशल्ये",
  objectivesAndCompetencies: "अभ्यासक्रमाची व्याप्ती आणि क्षमता",
};

const formatFieldName = (key) =>
  FIELD_LABELS[key] ||
  String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());

const formatFieldValue = (value) => {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "होय" : "नाही";
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string" || typeof item === "number") return item;
        if (item && typeof item === "object") {
          return Object.values(item)
            .filter((entry) => typeof entry === "string" || typeof entry === "number")
            .join(" · ");
        }
        return "";
      })
      .filter(Boolean)
      .join("、");
  }
  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([, entry]) => entry !== "" && entry !== null && entry !== undefined)
      .map(([key, entry]) => `${formatFieldName(key)}: ${formatFieldValue(entry)}`)
      .join(" · ");
  }
  return String(value);
};

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
};

const getRubricSelection = (content, rubricItem) => {
  const selected = content?.rubric?.[rubricItem.id];
  if (!selected) return "";
  if (typeof selected === "object") {
    return formatFieldValue(selected.level || selected.value || selected);
  }
  return formatFieldValue(selected);
};

const HpcPreview = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const requestedYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const studentNameParam = searchParams.get("studentName") || "";
  const classData = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("classDiv") || "{}");
    } catch (error) {
      console.error("Unable to read HPC class configuration:", error);
      return {};
    }
  }, []);
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [school, setSchool] = useState({});
  const [academicYear, setAcademicYear] = useState(requestedYear);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [fullPreview, setFullPreview] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const { students, defaultSettings } = await fetchHpcSettingsAndStudents();
      const selectedYear = requestedYear || defaultSettings.defaultYear || "";
      const decodedKey = decodeURIComponent(studentKey);
      const matchedStudent =
        students.find((item) => getStudentKey(item) === decodedKey) || null;
      const selectedRecord = getHpcRecord(
        udiseNumber,
        selectedYear,
        classNumber,
        decodedKey
      );
      const schoolInfo = await fetchHpcSchoolInfo(udiseNumber);
      setStudent(matchedStudent);
      setRecord(selectedRecord);
      setSchool(schoolInfo);
      setAcademicYear(selectedYear);
    } catch (error) {
      console.error("Unable to load Class 1 HPC preview:", error);
      setErrorMessage(
        language === "English"
          ? "The HPC preview could not be loaded. Please try again."
          : "HPC पूर्वावलोकन लोड करता आले नाही. कृपया पुन्हा प्रयत्न करा."
      );
    } finally {
      setLoading(false);
    }
  }, [classNumber, language, requestedYear, studentKey, udiseNumber]);

  useEffect(() => {
    loadPreview();
    const refresh = () => loadPreview();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [loadPreview]);

  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isFoundationalOneOrTwo =
    stageId === "foundational" &&
    (parsedClassNumber === 1 || parsedClassNumber === 2);

  if (!isAdminUser(user)) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>HPC access unavailable</h1>
        </section>
      </main>
    );
  }

  if (!isFoundationalOneOrTwo) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>
            {language === "English"
              ? "The complete HPC preview is currently available for Classes 1 and 2 only."
              : "संपूर्ण HPC पूर्वावलोकन सध्या फक्त इयत्ता १ आणि २ साठी उपलब्ध आहे."}
          </h1>
        </section>
      </main>
    );
  }

  const decodedStudentKey = decodeURIComponent(studentKey);
  const studentName =
    record?.studentName || getStudentName(student || {}) || studentNameParam || "";
  const className =
    record?.className ||
    student?.currentClass ||
    Object.keys(classData).find(
      (name) => getHpcClassNumber(name) === String(parsedClassNumber)
    ) ||
    `Class ${parsedClassNumber || classNumber}`;
  const division = record?.division || student?.division || "";
  const rollNumber = getRollNumber(student || {});
  const pages = buildHpcPreviewPages(record);
  const completion = getHpcPreviewCompletion(record);
  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(
        academicYear
      )}&studentName=${encodeURIComponent(studentName)}`
    );

  const downloadPdf = async () => {
    setExportError("");
    setExporting(true);
    const wasFullPreview = fullPreview;
    setFullPreview(true);
    try {
      await new Promise((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        )
      );
      const element = document.querySelector(".hpc-preview-pages");
      const sheetNodes = element
        ? Array.from(element.querySelectorAll(".hpc-preview-sheet"))
        : [];
      if (!element || sheetNodes.length !== HPC_PREVIEW_PAGE_COUNT) {
        throw new Error(`The complete ${HPC_PREVIEW_PAGE_COUNT}-page HPC preview is not available.`);
      }
      const { default: html2canvas } = await import("html2canvas");
      const { jsPDF } = await import("jspdf");
      const safeName = `${studentName || decodedStudentKey}-${academicYear || "HPC"}`
        .replace(/[<>:"/\\|?*]+/g, "-")
        .replace(/\s+/g, "-");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      element.scrollLeft = 0;
      element.scrollTop = 0;
      const useVectorBorder = typeof pdf.rect === "function";

      for (let i = 0; i < sheetNodes.length; i += 1) {
        const canvas = await html2canvas(
          sheetNodes[i],
          buildHpcHtml2CanvasOptions(
            sheetNodes[i],
            ".hpc-preview-pages",
            useVectorBorder
          )
        );
        appendHpcCanvasToPdf(pdf, canvas, i === 0, {
          quality: 0.95,
          fitSinglePageThreshold: 1.15,
        });
      }

      pdf.save(`${safeName}-HPC.pdf`);
    } catch (error) {
      console.error("Unable to generate Class 1 HPC PDF:", error);
      setExportError(
        language === "English"
          ? "The PDF could not be generated. Try Print HPC and choose Save as PDF."
          : "PDF तयार करता आला नाही. HPC छापा निवडून Save as PDF वापरून पहा."
      );
    } finally {
      setFullPreview(wasFullPreview);
      setExporting(false);
    }
  };

  const renderFields = (content, excludedKeys = []) => {
    if (!content || typeof content !== "object") {
      return (
        <p className="hpc-preview-empty">
          {language === "English" ? "No information saved." : "माहिती जतन केलेली नाही."}
        </p>
      );
    }
    const fields = Object.entries(content).filter(
      ([key, value]) =>
        !excludedKeys.includes(key) &&
        key !== "photo" &&
        key !== "myPhoto" &&
        value !== "" &&
        value !== null &&
        value !== undefined &&
        !(typeof value === "string" && value.startsWith("data:image/"))
    );
    if (fields.length === 0) {
      return (
        <p className="hpc-preview-empty">
          {language === "English" ? "No information saved." : "माहिती जतन केलेली नाही."}
        </p>
      );
    }
    return (
      <dl className="hpc-preview-fields">
        {fields.map(([key, value]) => (
          <div className="hpc-preview-field" key={key}>
            <dt>{formatFieldName(key)}</dt>
            <dd>{formatFieldValue(value) || "—"}</dd>
          </div>
        ))}
      </dl>
    );
  };

  const renderAssessment = (page) => {
    const sessionEntries = page.sessions
      ? [
          { key: "Session 1", label: "प्रथम सत्र (Session 1)", content: page.sessions["Session 1"] },
          { key: "Session 2", label: "द्वितीय सत्र (Session 2)", content: page.sessions["Session 2"] },
        ]
      : [{ key: page.session || "Session 1", label: page.session === "Session 2" ? "द्वितीय सत्र (Session 2)" : "प्रथम सत्र (Session 1)", content: page.content }];

    const levelBadgeClass = (level) => {
      if (level === "सिद्ध") return "hpc-preview-level-pill hpc-level-pill-siddha";
      if (level === "प्रगती" || level === "प्रगतीत") {
        return "hpc-preview-level-pill hpc-level-pill-pragati";
      }
      return "hpc-preview-level-pill hpc-level-pill-arambh";
    };

    const excludedMetaKeys = new Set([
      "session",
      "updatedAt",
      "rubric",
      "selfAssessment",
      "peerAssessment",
      "teacherAssessment",
      "parentObservation",
      "photo",
      "myPhoto",
    ]);

    return (
      <div className="hpc-preview-session-stack">
        {sessionEntries.map(({ key, label, content }, idx) => {
          const safeContent = content || {};
          const metaEntries = Object.entries(safeContent).filter(
            ([fieldKey, val]) =>
              !excludedMetaKeys.has(fieldKey) &&
              val !== "" &&
              val !== null &&
              val !== undefined &&
              !(typeof val === "string" && val.startsWith("data:image/"))
          );
          const subEntries = [
            "selfAssessment",
            "peerAssessment",
            "teacherAssessment",
            "parentObservation",
          ].filter(
            (subKey) =>
              safeContent[subKey] &&
              Object.keys(safeContent[subKey]).length > 0
          );
          const assessedCount = page.rubric.filter((item) =>
            Boolean(getRubricSelection(safeContent, item))
          ).length;

          return (
            <section className="hpc-assess-card" key={key}>
              <div
                className={`hpc-assess-card-head${
                  idx === 1 ? " hpc-assess-card-head-alt" : ""
                }`}
              >
                <div className="hpc-assess-card-title">
                  <span>{idx === 0 ? "सत्र १" : "सत्र २"}</span>
                  <h4>{label}</h4>
                </div>
                <span className="hpc-assess-progress-chip">
                  {assessedCount}/{page.rubric.length} निकष नोंदवले
                </span>
              </div>

              {metaEntries.length ? (
                <div className="hpc-assess-meta-grid">
                  {metaEntries.map(([fieldKey, val]) => (
                    <div className="hpc-assess-meta-cell" key={fieldKey}>
                      <span>{formatFieldName(fieldKey)}</span>
                      <strong>{formatFieldValue(val) || "—"}</strong>
                    </div>
                  ))}
                </div>
              ) : null}

              <table className="hpc-preview-rubric hpc-assess-table">
                <thead>
                  <tr>
                    <th>क्षमता / मूल्यांकन निकष</th>
                    <th>सध्याची पातळी</th>
                    <th>वर्णन</th>
                  </tr>
                </thead>
                <tbody>
                  {page.rubric.map((item) => {
                    const level = getRubricSelection(safeContent, item);
                    return (
                      <tr key={item.id}>
                        <td className="hpc-assess-criterion">{item.name}</td>
                        <td className="hpc-assess-level-cell">
                          {level ? (
                            <span className={levelBadgeClass(level)}>{level}</span>
                          ) : (
                            <span className="hpc-assess-empty-dash">—</span>
                          )}
                        </td>
                        <td>{level ? item.levels?.[level] || "—" : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {subEntries.length ? (
                <div className="hpc-assess-feedback-grid">
                  {subEntries.map((subKey) => (
                    <div className="hpc-assess-feedback-box" key={subKey}>
                      <div className="hpc-assess-feedback-head">
                        {formatFieldName(subKey)}
                      </div>
                      <p>{formatFieldValue(safeContent[subKey]) || "—"}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    );
  };

  const renderDevelopmentAreaOverview = (page) => {
    const groups = page.qualitativeGroups || DEVELOPMENT_AREA_QUALITATIVE_GROUPS;
    const saved = page.content || {};
    const levels = saved.levels || {};
    const remarks = saved.remarks || {};
    return (
      <div className="hpc-qual-preview-wrap">
        <div className="hpc-qual-sheet-title hpc-qual-preview-title">
          <strong>शैक्षणिक वर्षाचा सारांश · प्रमुख कामगिरी वर्णन विधाने</strong>
          <span>(बालकांच्या क्षमतेनुसार शिक्षकांचे गुणात्मक अभिप्राय (Qualitative))</span>
        </div>
        <table className="hpc-qual-table hpc-qual-preview-table">
          <tbody>
            {groups.map((group) => {
              const selectedLevel = levels[group.id] || "";
              return (
                <tr key={group.id}>
                  <th className="hpc-qual-capability-cell">
                    <div className="hpc-qual-capability-title">{group.capability}</div>
                    <QualitativeProgressGraphic selectedLevel={selectedLevel} />
                    <div className="hpc-qual-level-options">
                      {QUALITATIVE_PROGRESS_LEVELS.map((lvl) => (
                        <span
                          key={lvl.id}
                          className={`hpc-qual-level-option${
                            selectedLevel === lvl.id ? " active" : ""
                          }`}
                        >
                          {selectedLevel === lvl.id ? "☑" : "☐"} {lvl.emoji} {lvl.label}
                        </span>
                      ))}
                    </div>
                  </th>
                  <td className="hpc-qual-remarks-cell">
                    <div className="hpc-qual-areas-stack">
                      {group.areas.map((area) => (
                        <div className="hpc-qual-area-preview-item" key={area.id}>
                          <strong>{area.label}</strong>
                          <p>{remarks[area.id] || "—"}</p>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="hpc-qual-note-box">{DEVELOPMENT_AREA_QUALITATIVE_NOTE}</p>
      </div>
    );
  };

  const renderPageContent = (page) => {
    const studentPhoto =
      student?.stdPhoto ||
      student?.photoUrl ||
      student?.photo ||
      page.content?.myPhoto ||
      page.content?.photo ||
      "";

    if (page.sectionId === "studentIntroduction") {
      const c = page.content || {};
      const initials = (studentName || "S")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
      const coverClassLabel =
        parsedClassNumber === 1
          ? "पहिली (Class I)"
          : parsedClassNumber === 2
            ? "दुसरी (Class II)"
            : c.className || className || "—";
      const coverDivision = c.division || division || "—";
      const coverRoll = c.rollNumber || c.rollNo || rollNumber || "—";
      const coverGrNo =
        c.grNumber ||
        c.admissionNumber ||
        c.admissionNo ||
        student?.grNo ||
        student?.admissionNo ||
        student?.registerNo ||
        "—";
      const coverDob = c.dob || c.dateOfBirth || c.birthDate || student?.dob || "—";
      const coverGender = c.gender || student?.gender || "—";
      const coverSchool = c.schoolName || school.schoolName || "Digital School";
      const coverYear = c.academicYear || academicYear || "—";
      const coverUdise =
        c.udiseNumber || school.udiseNumber || school.schoolCode || "—";
      const coverSchoolLogo = school.schoolLogo || school.logo || "";

      return (
        <div className="hpc-cover-v3">
          <header className="hpc-cover-v3-masthead">
            <div className="hpc-cover-v3-masthead-left">
              <span className="hpc-cover-v3-kicker">
                NEP 2020 · PARAKH · FOUNDATIONAL STAGE
              </span>
              <strong className="hpc-cover-v3-school">{coverSchool}</strong>
              {school.address || school.taluka || school.district ? (
                <span className="hpc-cover-v3-address">
                  {[school.address, school.taluka, school.district]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              ) : null}
            </div>
            <div className="hpc-cover-v3-masthead-right">
              <div className="hpc-cover-v3-seal">
                {coverSchoolLogo ? (
                  <img src={coverSchoolLogo} alt={coverSchool} />
                ) : (
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="#ffffff"
                      stroke="#14467b"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M20 30h24M24 24l8-6 8 6M23 30v12M32 30v12M41 30v12M19 42h26"
                      fill="none"
                      stroke="#14467b"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
              <div className="hpc-cover-v3-year-tag">
                <small>शैक्षणिक वर्ष</small>
                <strong>{coverYear}</strong>
              </div>
            </div>
          </header>

          <section className="hpc-cover-v3-title-block">
            <div className="hpc-cover-v3-stage-ribbon">पायाभूत स्तर</div>
            <h2 className="hpc-cover-v3-title">समग्र प्रगतिपत्रक (HPC)</h2>
            <p className="hpc-cover-v3-subtitle">
              राष्ट्रीय शैक्षणिक धोरण (NEP 2020) व राज्य अभ्यासक्रम आराखड्यानुसार
            </p>
            <div className="hpc-cover-v3-ornament" aria-hidden="true">
              <span />
              <i>◆</i>
              <span />
            </div>
          </section>

          <section
            className="hpc-cover-v3-ledger"
            aria-label="विद्यार्थी परिचय पत्र"
          >
            <div className="hpc-cover-v3-ledger-bar">
              <h3>विद्यार्थी परिचय पत्र</h3>
              <span>
                {coverClassLabel} · तुकडी {coverDivision}
              </span>
            </div>

            <div className="hpc-cover-v3-spotlight">
              <div className="hpc-cover-v3-avatar">
                {studentPhoto ? (
                  <img src={studentPhoto} alt={studentName || "Student"} />
                ) : (
                  <span>{initials || "S"}</span>
                )}
              </div>
              <div className="hpc-cover-v3-spotlight-info">
                <small>विद्यार्थ्याचे नाव / STUDENT NAME</small>
                <strong>{c.studentName || studentName || "—"}</strong>
                <div className="hpc-cover-v3-spotlight-meta">
                  <span>हजेरी क्र. : {coverRoll}</span>
                  <span>जन. रजि. नं. : {coverGrNo}</span>
                  <span>
                    पूर्ण विभाग : {completion.completed}/{completion.total}
                  </span>
                </div>
              </div>
            </div>

            <table className="hpc-cover-v3-table">
              <tbody>
                <tr>
                  <th>विद्यार्थ्याचे नाव</th>
                  <td>{c.studentName || studentName || "—"}</td>
                  <th>इयत्ता व तुकडी</th>
                  <td>
                    {coverClassLabel} · {coverDivision}
                  </td>
                </tr>
                <tr>
                  <th>हजेरी क्रमांक</th>
                  <td>{coverRoll}</td>
                  <th>जन. रजि. (G.R.) नं.</th>
                  <td>{coverGrNo}</td>
                </tr>
                <tr>
                  <th>जन्मतारीख</th>
                  <td>{coverDob}</td>
                  <th>लिंग</th>
                  <td>{coverGender}</td>
                </tr>
                <tr>
                  <th>माध्यम / UDISE</th>
                  <td>
                    {c.medium ? `${c.medium} · ` : ""}
                    {coverUdise}
                  </td>
                  <th>शैक्षणिक वर्ष</th>
                  <td>{coverYear}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="hpc-cover-v3-domains" aria-label="मूल्यांकन क्षेत्रे">
            <div className="hpc-cover-v3-domains-label">
              समग्र प्रगती मूल्यांकनाची ६ प्रमुख क्षेत्रे
            </div>
            <div className="hpc-cover-v3-domain-list">
              {[
                ["01", "शारीरिक व कारक विकास"],
                ["02", "सामाजिक, भावनिक व नैतिक"],
                ["03", "बौद्धिक विकास"],
                ["04", "भाषा व साक्षरता"],
                ["05", "सृजनात्मकता व कला"],
                ["06", "सकारात्मक अध्ययन सवयी"],
              ].map(([num, label]) => (
                <div className="hpc-cover-v3-domain-chip" key={num}>
                  <span>{num}</span>
                  <strong>{label}</strong>
                </div>
              ))}
            </div>
          </section>

          <footer className="hpc-cover-v3-footer">
            <span>{coverSchool}</span>
            <span>समग्र प्रगतिपत्रक (HPC) · पृष्ठ 1 / {HPC_PREVIEW_PAGE_COUNT}</span>
            <span>{coverYear}</span>
          </footer>
        </div>
      );
    }
    if (page.sectionId === "generalInformation") {
      const c = page.content || {};
      const genSchoolName =
        school.schoolName || c.schoolName || "Digital School";
      const genSchoolAddress =
        [school.address, school.taluka, school.district]
          .filter(Boolean)
          .join(", ") ||
        c.schoolAddress ||
        "";
      const hasVal = (v) =>
        v !== null &&
        v !== undefined &&
        v !== "" &&
        !(Array.isArray(v) && v.length === 0);

      const partAItems = [
        ["विद्यार्थ्याचे नाव", c.studentName || c.stdName || studentName],
        ["जन्मतारीख", c.dob || c.dateOfBirth || c.birthDate],
        ["लिंग", c.gender],
        ["प्रवेश क्रमांक", c.admissionNumber || c.admissionNo],
        ["हजेरी क्रमांक", c.rollNumber || c.rollNo || rollNumber],
        [
          "इयत्ता व तुकडी",
          [c.className || className, c.division || division]
            .filter(Boolean)
            .join(" · "),
        ],
        ["शैक्षणिक वर्ष", c.academicYear || academicYear],
        ["जन्मठिकाण", c.birthPlace],
        ["रक्तगट", c.bloodGroup],
        ["धर्म", c.religion],
        ["जात", c.caste],
        ["पिन कोड", c.postalCode],
      ].filter(([, val]) => hasVal(val));

      const partBItems = [
        ["PEN क्रमांक", c.penNumber],
        ["APAR आय.डी.", c.aparId],
        ["G.R. क्रमांक", c.grNumber],
        ["CWSN (दिव्यांग)", c.cwsn],
        ["माध्यम", c.medium],
        ["भाषा", c.language],
        ["शाळा संकेतांक", c.schoolCode || school.schoolCode],
        ["शाळेचा पत्ता", c.schoolAddress || genSchoolAddress, true],
      ].filter(([, val]) => hasVal(val));

      const partCItems = [
        ["वडिलांचे नाव", c.fatherName],
        ["वडिलांचा मोबाईल", c.fatherMobile],
        ["आईचे नाव", c.motherName],
        ["आईचा मोबाईल", c.motherMobile],
        ["पालकाचे नाव", c.guardianName],
        ["पालकांचा मोबाईल", c.guardianMobile],
        ["मुख्य मोबाईल", c.mobileNumber],
        ["पालकांचा व्यवसाय", c.familyOccupation],
        ["घरचा पत्ता", c.familyAddress || c.address, true],
      ].filter(([, val]) => hasVal(val));

      const knownGenKeys = new Set([
        "updatedAt",
        "createdAt",
        "photo",
        "myPhoto",
        "schoolName",
        "schoolAddress",
        "udiseNumber",
        "schoolCode",
        "studentName",
        "stdName",
        "stdFather",
        "stdSurname",
        "dob",
        "dateOfBirth",
        "birthDate",
        "gender",
        "admissionNumber",
        "admissionNo",
        "rollNumber",
        "rollNo",
        "className",
        "currentClass",
        "division",
        "academicYear",
        "birthPlace",
        "bloodGroup",
        "religion",
        "caste",
        "postalCode",
        "penNumber",
        "aparId",
        "grNumber",
        "cwsn",
        "medium",
        "language",
        "fatherName",
        "fatherMobile",
        "motherName",
        "motherMobile",
        "guardianName",
        "guardianMobile",
        "mobileNumber",
        "familyOccupation",
        "familyAddress",
        "address",
      ]);

      const extraGenEntries = Object.entries(c).filter(
        ([k, v]) =>
          !knownGenKeys.has(k) &&
          hasVal(v) &&
          !(typeof v === "string" && v.startsWith("data:image/"))
      );

      if (
        !partAItems.length &&
        !partBItems.length &&
        !partCItems.length &&
        !extraGenEntries.length
      ) {
        return (
          <p className="hpc-preview-empty">
            {language === "English"
              ? "No information saved."
              : "माहिती जतन केलेली नाही."}
          </p>
        );
      }

      return (
        <div className="hpc-gen-layout">
          <section className="hpc-gen-school-banner">
            <div className="hpc-gen-school-left">
              {school.schoolLogo || school.logo ? (
                <img src={school.schoolLogo || school.logo} alt="School logo" />
              ) : null}
              <div>
                <h3>{genSchoolName}</h3>
                {genSchoolAddress ? <p>{genSchoolAddress}</p> : null}
              </div>
            </div>
            {c.udiseNumber || school.udiseNumber ? (
              <span className="hpc-gen-udise-pill">
                UDISE : {c.udiseNumber || school.udiseNumber}
              </span>
            ) : null}
          </section>

          {partAItems.length ? (
            <section className="hpc-gen-card">
              <div className="hpc-gen-card-head">
                <span>भाग अ</span>
                <h4>विद्यार्थी वैयक्तिक माहिती</h4>
              </div>
              <div className="hpc-gen-grid-3">
                {partAItems.map(([label, val]) => (
                  <div className="hpc-gen-cell" key={label}>
                    <span>{label}</span>
                    <strong>{formatFieldValue(val)}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {partBItems.length ? (
            <section className="hpc-gen-card">
              <div className="hpc-gen-card-head">
                <span>भाग ब</span>
                <h4>शाळा व शासकीय नोंदणी तपशील</h4>
              </div>
              <div className="hpc-gen-grid-3">
                {partBItems.map(([label, val, wide]) => (
                  <div
                    className={`hpc-gen-cell${wide ? " hpc-gen-cell-wide" : ""}`}
                    key={label}
                  >
                    <span>{label}</span>
                    <strong>{formatFieldValue(val)}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {partCItems.length ? (
            <section className="hpc-gen-card">
              <div className="hpc-gen-card-head">
                <span>भाग क</span>
                <h4>पालक व कुटुंबाची माहिती</h4>
              </div>
              <div className="hpc-gen-grid-2">
                {partCItems.map(([label, val, wide]) => (
                  <div
                    className={`hpc-gen-cell${wide ? " hpc-gen-cell-wide-2" : ""}`}
                    key={label}
                  >
                    <span>{label}</span>
                    <strong>{formatFieldValue(val)}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {extraGenEntries.length ? (
            <section className="hpc-gen-card">
              <div className="hpc-gen-card-head">
                <span>इतर</span>
                <h4>अतिरिक्त माहिती</h4>
              </div>
              <div className="hpc-gen-grid-2">
                {extraGenEntries.map(([key, val]) => (
                  <div className="hpc-gen-cell" key={key}>
                    <span>{formatFieldName(key)}</span>
                    <strong>{formatFieldValue(val)}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      );
    }
    if (page.sectionId === "myselfAndSurroundings") {
      const c = page.content || {};
      const initials = (studentName || "S")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
      const friendList = Array.isArray(c.friends)
        ? c.friends.filter(Boolean)
        : typeof c.friends === "string"
          ? c.friends
              .split(/[,、\n]+/)
              .map((item) => item.trim())
              .filter(Boolean)
          : [];
      const interestList = Array.isArray(c.interests)
        ? c.interests
            .filter(Boolean)
            .map((item) => INTEREST_LABELS[item] || item)
        : typeof c.interests === "string" && c.interests.trim()
          ? c.interests
              .split(/[,、\n]+/)
              .map((item) => item.trim())
              .filter(Boolean)
              .map((item) => INTEREST_LABELS[item] || item)
          : [];
      const favItems = [
        ["रंग", "आवडता रंग", c.favouriteColour],
        ["पदार्थ", "आवडता पदार्थ", c.favouriteFood],
        ["प्राणी", "आवडता प्राणी", c.favouriteAnimal],
        ["फूल", "आवडते फूल", c.favouriteFlower],
        ["खेळ", "आवडता खेळ", c.favouriteGame],
        ["विषय", "आवडता विषय", c.favouriteSubject],
      ];
      const hasAnySurroundings =
        studentPhoto ||
        c.age ||
        c.homeAddress ||
        c.familyDescription ||
        c.dream ||
        friendList.length > 0 ||
        favItems.some(([, , v]) => v) ||
        interestList.length > 0 ||
        c.specialSkills;

      if (!hasAnySurroundings) {
        return (
          <p className="hpc-preview-empty">
            {language === "English"
              ? "No information saved."
              : "माहिती जतन केलेली नाही."}
          </p>
        );
      }

      return (
        <div className="hpc-surr-layout">
          <section className="hpc-surr-hero">
            <div className="hpc-surr-avatar">
              {studentPhoto ? (
                <img src={studentPhoto} alt={studentName || "Student"} />
              ) : (
                <span>{initials || "S"}</span>
              )}
            </div>
            <div className="hpc-surr-hero-copy">
              <div className="hpc-surr-hero-top">
                <div>
                  <small>माझी ओळख</small>
                  <h3>{studentName || "—"}</h3>
                </div>
                {c.age ? (
                  <span className="hpc-surr-age-pill">वय : {c.age} वर्षे</span>
                ) : null}
              </div>
              <div className="hpc-surr-address-box">
                <span>घरचा पत्ता</span>
                <strong>{c.homeAddress || "—"}</strong>
              </div>
            </div>
          </section>

          <section className="hpc-surr-story-grid">
            <div className="hpc-surr-panel">
              <div className="hpc-surr-panel-head">माझ्या कुटुंबाविषयी</div>
              <p className="hpc-surr-paragraph">
                {c.familyDescription || "—"}
              </p>
            </div>
            <div className="hpc-surr-right-stack">
              <div className="hpc-surr-panel hpc-surr-dream-panel">
                <div className="hpc-surr-panel-head">माझे स्वप्न / ध्येय</div>
                <p className="hpc-surr-paragraph">{c.dream || "—"}</p>
              </div>
              <div className="hpc-surr-panel">
                <div className="hpc-surr-panel-head">माझे मित्र</div>
                {friendList.length ? (
                  <div className="hpc-surr-chip-list">
                    {friendList.map((friend, idx) => (
                      <span className="hpc-surr-chip" key={`${friend}-${idx}`}>
                        {friend}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="hpc-surr-paragraph">—</p>
                )}
              </div>
            </div>
          </section>

          <section className="hpc-surr-fav-section">
            <div className="hpc-surr-section-label">माझ्या आवडत्या गोष्टी</div>
            <div className="hpc-surr-fav-grid">
              {favItems.map(([tag, label, val]) => (
                <div className="hpc-surr-fav-card" key={label}>
                  <div className="hpc-surr-fav-top">
                    <span className="hpc-surr-fav-tag">{tag}</span>
                    <small>{label}</small>
                  </div>
                  <strong>{val || "—"}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="hpc-surr-bottom-grid">
            <div className="hpc-surr-panel">
              <div className="hpc-surr-panel-head">माझ्या आवडी</div>
              {interestList.length ? (
                <div className="hpc-surr-chip-list">
                  {interestList.map((interest) => (
                    <span
                      className="hpc-surr-chip hpc-surr-chip-check"
                      key={interest}
                    >
                      ✓ {interest}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="hpc-surr-paragraph">—</p>
              )}
            </div>
            <div className="hpc-surr-panel">
              <div className="hpc-surr-panel-head">माझी विशेष कौशल्ये</div>
              <p className="hpc-surr-paragraph">{c.specialSkills || "—"}</p>
            </div>
          </section>
        </div>
      );
    }
    if (page.sectionId === "academicYearSummary") {
      const summary = page.content?.rubric || {};
      const normalizeLevel = (val) => {
        if (val === "आरंभ") return "आरंभात";
        if (val === "प्रगती") return "प्रगतीत";
        return val || "";
      };
      const counts = HPC_SUMMARY_ROWS.reduce(
        (acc, row) => {
          const level = normalizeLevel(summary[row.id]);
          if (level === "सिद्ध") acc.siddha += 1;
          else if (level === "प्रगतीत") acc.pragati += 1;
          else if (level === "आरंभात") acc.arambh += 1;
          return acc;
        },
        { arambh: 0, pragati: 0, siddha: 0 }
      );
      return (
        <div className="hpc-summary-layout">
          <div className="hpc-summary-kpi-row">
            <div className="hpc-summary-kpi-card hpc-summary-kpi-siddha">
              <span>सिद्ध (Achieved)</span>
              <strong>
                {counts.siddha} / {HPC_SUMMARY_ROWS.length}
              </strong>
            </div>
            <div className="hpc-summary-kpi-card hpc-summary-kpi-pragati">
              <span>प्रगतीत (In Progress)</span>
              <strong>
                {counts.pragati} / {HPC_SUMMARY_ROWS.length}
              </strong>
            </div>
            <div className="hpc-summary-kpi-card hpc-summary-kpi-arambh">
              <span>आरंभात (Beginning)</span>
              <strong>
                {counts.arambh} / {HPC_SUMMARY_ROWS.length}
              </strong>
            </div>
          </div>

          <div className="hpc-summary-table-card">
            <table className="hpc-preview-summary hpc-summary-table">
              <thead>
                <tr>
                  <th>विकास क्षेत्र</th>
                  <th>आरंभात</th>
                  <th>प्रगतीत</th>
                  <th>सिद्ध</th>
                </tr>
              </thead>
              <tbody>
                {HPC_SUMMARY_ROWS.map((row) => {
                  const selected = normalizeLevel(summary[row.id]);
                  return (
                    <tr key={row.id}>
                      <th>{row.name}</th>
                      {["आरंभात", "प्रगतीत", "सिद्ध"].map((level) => {
                        const isSelected = selected === level;
                        return (
                          <td
                            key={level}
                            aria-label={`${row.name}: ${level}`}
                            className={isSelected ? "hpc-summary-cell-active" : ""}
                          >
                            {isSelected ? (
                              <span className="hpc-summary-mark">● {level}</span>
                            ) : (
                              <span className="hpc-summary-dot">○</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="hpc-summary-legend">
            <div>
              <strong>आरंभात</strong>
              <span>सुरुवातीच्या टप्प्यावर मार्गदर्शन आवश्यक</span>
            </div>
            <div>
              <strong>प्रगतीत</strong>
              <span>नियमित सरावाने कौशल्य विकसित होत आहे</span>
            </div>
            <div>
              <strong>सिद्ध</strong>
              <span>स्वतंत्रपणे व आत्मविश्वासाने कौशल्य साध्य</span>
            </div>
          </div>
        </div>
      );
    }
    if (page.sectionId === "myRecords") {
      const term1 = page.sessions?.["Session 1"] || page.content?.session1 || {};
      const term2 = page.sessions?.["Session 2"] || page.content?.session2 || {};
      return (
        <div className="hpc-preview-session-stack hpc-records-stack">
          <section className="hpc-records-card">
            <div className="hpc-records-card-head">
              <span>सत्र १</span>
              <h4>माझ्या नोंदी : प्रथम सत्र</h4>
              {term1.updatedAt ? (
                <small>अद्ययावत: {formatDate(term1.updatedAt)}</small>
              ) : null}
            </div>
            <p className="hpc-preview-note hpc-preview-note-compact">
              {term1.firstTermNotes || "—"}
            </p>
          </section>
          <section className="hpc-records-card">
            <div className="hpc-records-card-head hpc-records-card-head-alt">
              <span>सत्र २</span>
              <h4>माझ्या नोंदी : द्वितीय सत्र</h4>
              {term2.updatedAt ? (
                <small>अद्ययावत: {formatDate(term2.updatedAt)}</small>
              ) : null}
            </div>
            <p className="hpc-preview-note hpc-preview-note-compact">
              {term2.secondTermNotes || "—"}
            </p>
          </section>
        </div>
      );
    }
    if (page.sectionId === "developmentAreaAssessment") {
      return renderDevelopmentAreaOverview(page);
    }
    if (page.sectionId === "annualComprehensiveFeedback") {
      const c = page.content || {};
      const feedbackBlocks = [
        [
          "शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय",
          c.teacherFeedback,
        ],
        [
          "पुढील इयत्तेसाठी मार्गदर्शन व शिफारस",
          c.guidanceRecommendations,
        ],
        ["पालकांची टिप्पणी", c.parentComment],
      ];
      const knownFeedbackKeys = new Set([
        "updatedAt",
        "createdAt",
        "classTeacherSignature",
        "parentSignature",
        "principalSignature",
        "teacherFeedback",
        "guidanceRecommendations",
        "parentComment",
      ]);
      const extraFeedback = Object.entries(c).filter(
        ([k, v]) =>
          !knownFeedbackKeys.has(k) &&
          v !== "" &&
          v !== null &&
          v !== undefined
      );

      return (
        <div className="hpc-feedback-layout">
          <div className="hpc-feedback-cards">
            {feedbackBlocks.map(([title, value]) => (
              <section className="hpc-feedback-card" key={title}>
                <div className="hpc-feedback-card-head">{title}</div>
                <p>{formatFieldValue(value) || "—"}</p>
              </section>
            ))}
            {extraFeedback.map(([key, value]) => (
              <section className="hpc-feedback-card" key={key}>
                <div className="hpc-feedback-card-head">
                  {formatFieldName(key)}
                </div>
                <p>{formatFieldValue(value) || "—"}</p>
              </section>
            ))}
          </div>

          <div className="hpc-feedback-signatures">
            {[
              ["classTeacherSignature", "वर्गशिक्षकाची स्वाक्षरी"],
              ["parentSignature", "पालकाची स्वाक्षरी"],
              ["principalSignature", "मुख्याध्यापकाची स्वाक्षरी व शिक्का"],
            ].map(([key, label]) => (
              <div
                className={`hpc-feedback-sig-box${
                  key === "principalSignature"
                    ? " hpc-feedback-sig-principal"
                    : ""
                }`}
                key={key}
              >
                {key === "principalSignature" ? (
                  <small className="hpc-feedback-stamp">शिक्का</small>
                ) : null}
                <div className="hpc-feedback-sig-value">
                  {formatFieldValue(c?.[key])}
                </div>
                <strong>{label}</strong>
              </div>
            ))}
          </div>

          {c?.updatedAt ? (
            <p className="hpc-preview-updated">
              अद्ययावत: {formatDate(c.updatedAt)}
            </p>
          ) : null}
        </div>
      );
    }
    if (page.rubric) return renderAssessment(page);
    return renderFields(page.content);
  };

  const visiblePages = fullPreview
    ? pages
    : pages.filter((page) => page.pageNumber === currentPage);

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">Loading HPC preview...</section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-preview-page">
      <section className="hpc-preview-controls" aria-label="HPC preview controls">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft />
          {language === "English" ? "Back to Student Profile" : "विद्यार्थी प्रोफाइलवर परत"}
        </button>
        <div className="hpc-preview-control-actions">
          <button type="button" onClick={() => setFullPreview((value) => !value)}>
            {fullPreview ? "Single Page" : "Full HPC Preview"}
          </button>
          <button type="button" onClick={downloadPdf} disabled={exporting}>
            <Download />
            {exporting ? "Generating PDF..." : "Download PDF"}
          </button>
        </div>
      </section>
      {errorMessage ? <p className="hpc-error" role="alert">{errorMessage}</p> : null}
      {exportError ? <p className="hpc-error" role="alert">{exportError}</p> : null}

      <header className="hpc-preview-header">
        <div>
          <span className="hpc-kicker">{`CLASS ${parsedClassNumber || 1} · HOLISTIC PROGRESS CARD`}</span>
          <h1>{studentName || "Student HPC"}</h1>
          <p>
            {className}{division ? ` · ${division}` : ""}
            {rollNumber ? ` · Roll No. ${rollNumber}` : ""}
            {academicYear ? ` · ${academicYear}` : ""}
          </p>
        </div>
        <div className="hpc-preview-progress">
          <strong>{completion.completed}/{completion.total} sections complete</strong>
          <div className="hpc-preview-progress-bar" aria-hidden="true">
            <span
              style={{
                width: `${Math.round((completion.completed / Math.max(completion.total, 1)) * 100)}%`,
              }}
            />
          </div>
          <span>
            {completion.isComplete
              ? "All section pages are marked complete."
              : `${completion.pending} section${completion.pending === 1 ? "" : "s"} pending or in progress.`}
          </span>
        </div>
      </header>

      <nav className="hpc-preview-pagination" aria-label="Page navigation">
        <button
          type="button"
          onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
          disabled={currentPage === 1}
        >
          <ChevronLeft /> Previous Page
        </button>
        <label>
          Page
          <select
            aria-label="Page number"
            value={currentPage}
            onChange={(event) => {
              setCurrentPage(Number(event.target.value));
              setFullPreview(false);
            }}
          >
            {pages.map((page) => (
              <option key={page.pageNumber} value={page.pageNumber}>
                {page.pageNumber} — {page.title}
              </option>
            ))}
          </select>
          of {HPC_PREVIEW_PAGE_COUNT}
        </label>
        <button
          type="button"
          onClick={() =>
            setCurrentPage((page) => Math.min(HPC_PREVIEW_PAGE_COUNT, page + 1))
          }
          disabled={currentPage === HPC_PREVIEW_PAGE_COUNT}
        >
          Next Page <ChevronRight />
        </button>
      </nav>

      <div
        className={`hpc-preview-pages${fullPreview ? " hpc-preview-all-pages" : ""}`}
      >
        {visiblePages.map((page) => {
          const isCoverPage = page.sectionId === "studentIntroduction";
          return (
            <article
              className={`hpc-preview-sheet${isCoverPage ? " hpc-preview-sheet-cover" : ""}`}
              key={`${page.pageNumber}-${page.sectionId}`}
              aria-label={`Page ${page.pageNumber}: ${page.title}`}
            >
              {isCoverPage ? (
                renderPageContent(page)
              ) : (
                <>
                  <header className="hpc-preview-sheet-header">
                    <div className="hpc-preview-sheet-school">
                      {school.schoolLogo || school.logo ? (
                        <img src={school.schoolLogo || school.logo} alt="" />
                      ) : null}
                      <div>
                        <strong>{school.schoolName || "Digital School"}</strong>
                        <small>Holistic Progress Card · Class {parsedClassNumber || 1}</small>
                      </div>
                    </div>
                    <div className="hpc-preview-sheet-meta">
                      <strong>{studentName}</strong>
                      <span>{className}{division ? ` · ${division}` : ""}{rollNumber ? ` · Roll ${rollNumber}` : ""}</span>
                      <span>{academicYear}</span>
                    </div>
                  </header>
                  <div className="hpc-preview-sheet-title">
                    <span className="hpc-preview-section-badge">
                      विभाग {page.pageNumber} / {HPC_PREVIEW_PAGE_COUNT} · विद्यार्थी सर्वांगीण प्रगती पत्रक
                    </span>
                    <span className={`hpc-preview-page-status hpc-preview-status-${page.status.toLowerCase().replace(/\s+/g, "-")}`}>
                      {page.status === "Completed" ? "पूर्ण" : page.status === "In Progress" ? "प्रगतीत" : "प्रलंबित"}
                    </span>
                  </div>
                  <h2>{page.title}</h2>
                  <div className="hpc-preview-sheet-body">{renderPageContent(page)}</div>
                  <footer className="hpc-preview-sheet-footer">
                    <span>{school.schoolCode || school.udiseNumber || ""}</span>
                    <span>विभाग पृष्ठ {page.pageNumber} / {HPC_PREVIEW_PAGE_COUNT}</span>
                    <span>{academicYear}</span>
                  </footer>
                </>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
};

export default HpcPreview;
