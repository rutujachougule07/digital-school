import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, Description, Save, School } from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  DEVELOPMENT_AREA_QUALITATIVE_GROUPS,
  DEVELOPMENT_AREA_QUALITATIVE_NOTE,
  QUALITATIVE_PROGRESS_LEVELS,
  completeHpcDevelopmentAreaAssessment,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcDevelopmentAreaAssessment,
  getHpcRecord,
  saveHpcDevelopmentAreaAssessment,
} from "./hpcService";
import "./HpcDashboard.css";
import HpcClass1PageNav from "./HpcClass1PageNav";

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
  "Unnamed student";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";

const createEmptyForm = () => ({
  levels: {
    awareness: "",
    sensitivity: "",
    creativity: "",
  },
  remarks: {
    physicalDevelopment: "",
    socialEmotionalEthicalDevelopment: "",
    cognitiveDevelopment: "",
    languageLiteracyDevelopment: "",
    aestheticCulturalDevelopment: "",
    positiveLearningHabits: "",
  },
});

export const QualitativeProgressGraphic = ({ selectedLevel }) => (
  <div className="hpc-qual-graphic-wrap" aria-hidden="true">
    <div className="hpc-qual-axis">
      <span>प्र</span>
      <span>ग</span>
      <span>ती</span>
      <span>चा</span>
      <span>स्तर</span>
    </div>
    <svg
      className="hpc-qual-svg"
      viewBox="0 0 112 96"
      width="108"
      height="92"
    >
      <circle
        cx="56"
        cy="48"
        r="43"
        fill="#f3f9ff"
        stroke="#2792c3"
        strokeWidth="3"
      />
      {/* Sky band */}
      <path
        d="M 16 36 A 40 40 0 0 1 96 36 Z"
        fill={selectedLevel === "आकाश" ? "#cce9ff" : "#e8f4fd"}
      />
      <text x="56" y="24" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#174978">
        आकाश
      </text>
      {/* Mountain band */}
      <polygon
        points="22,64 50,32 76,58 92,42 94,64"
        fill={selectedLevel === "पर्वत" ? "#72b886" : "#a9d6b3"}
        stroke="#2f7042"
        strokeWidth="1"
      />
      <rect x="28" y="42" width="56" height="14" rx="7" fill="#ffffff" stroke="#2f7042" strokeWidth="1" />
      <text x="56" y="52" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#183f28">
        पर्वत (शिखर)
      </text>
      {/* Stream band */}
      <path
        d="M 20 66 Q 40 76 56 72 T 92 68 A 40 40 0 0 1 20 66 Z"
        fill={selectedLevel === "प्रवाह" ? "#50a8dc" : "#9bd1f0"}
      />
      <text x="56" y="81" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0d3d5c">
        निर्णय · प्रवाह
      </text>
    </svg>
  </div>
);

const HpcDevelopmentAreaAssessment = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const classData = useMemo(() => getClassDivData(), []);
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [form, setForm] = useState(createEmptyForm());

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const { students, defaultSettings } =
          await fetchHpcSettingsAndStudents();
        if (cancelled) return;
        const selectedYear = academicYear || defaultSettings.defaultYear || "";
        const decodedKey = decodeURIComponent(studentKey);
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedKey) || null;
        const savedRecord = getHpcRecord(
          udiseNumber,
          selectedYear,
          classNumber,
          decodedKey
        );
        const savedForm = getHpcDevelopmentAreaAssessment(savedRecord);
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setForm({
          levels: {
            ...createEmptyForm().levels,
            ...(savedForm?.levels || {}),
          },
          remarks: {
            ...createEmptyForm().remarks,
            ...(savedForm?.remarks || {}),
          },
        });
      } catch (error) {
        console.error("Unable to load development area assessment:", error);
        if (!cancelled) {
          setStudent(null);
          setRecord(null);
          setErrorMessage(
            language === "English"
              ? "This assessment could not be loaded."
              : "हे मूल्यांकन लोड करता आले नाही."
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
  }, [academicYear, classNumber, language, studentKey, udiseNumber]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>
            {language === "English"
              ? "HPC access unavailable"
              : "HPC प्रवेश उपलब्ध नाही"}
          </h1>
        </section>
      </main>
    );
  }

  const decodedStudentKey = decodeURIComponent(studentKey);
  const studentName = student
    ? getStudentName(student)
    : searchParams.get("studentName") || "";
  const rollNumber = getRollNumber(student || {});
  const parsedClass = getHpcClassNumber(classNumber);
  const className =
    student?.currentClass ||
    classData.classes.find(
      (item) => getHpcClassNumber(item) === parsedClass
    ) ||
    `Class ${parsedClass || classNumber}`;

  const toggleLevel = (capabilityId, levelId) => {
    setForm((current) => ({
      ...current,
      levels: {
        ...current.levels,
        [capabilityId]:
          current.levels?.[capabilityId] === levelId ? "" : levelId,
      },
    }));
    setSavedMessage("");
    setErrorMessage("");
  };

  const updateRemark = (areaId, value) => {
    setForm((current) => ({
      ...current,
      remarks: {
        ...current.remarks,
        [areaId]: value,
      },
    }));
    setSavedMessage("");
    setErrorMessage("");
  };

  const ensureRecord = () => {
    if (record) return record;
    return createInitialHpcProfileRecord({
      udiseNumber,
      student,
      studentKey: decodedStudentKey,
      studentName,
      academicYear,
      className,
      division: student?.division || "-",
      stageId,
    });
  };

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(
        academicYear
      )}&studentName=${encodeURIComponent(studentName)}`
    );
  };

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const nextRecord = saveHpcDevelopmentAreaAssessment(
        udiseNumber,
        ensureRecord(),
        form
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Qualitative development area assessment draft saved."
          : "विकास क्षेत्र गुणात्मक मूल्यांकन मसुदा जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save development area assessment:", error);
      setErrorMessage(
        language === "English"
          ? "Assessment draft could not be saved."
          : "मूल्यांकन मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      completeHpcDevelopmentAreaAssessment(
        udiseNumber,
        ensureRecord(),
        form
      );
      backToProfile();
    } catch (error) {
      console.error("Unable to complete development area assessment:", error);
      setErrorMessage(
        language === "English"
          ? "Assessment could not be saved."
          : "मूल्यांकन जतन करता आले नाही."
      );
    }
  };

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Description />
          <span>
            {language === "English"
              ? "Loading assessment..."
              : "मूल्यांकन लोड होत आहे..."}
          </span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <section className="hpc-selection-toolbar">
        <button
          type="button"
          className="hpc-back-button"
          onClick={backToProfile}
        >
          <ChevronLeft />
          {language === "English"
            ? "Back to HPC Profile"
            : "HPC प्रोफाइलवर परत"}
        </button>
      </section>

      <header className="hpc-form-header hpc-physical-header">
        <span className="hpc-kicker">
          {language === "English"
            ? "DEVELOPMENT AREA ASSESSMENT · QUALITATIVE DESCRIPTORS"
            : "विकास क्षेत्र मूल्यांकन · गुणात्मक अभिप्राय"}
        </span>
        <h1>शैक्षणिक वर्षाचा सारांश</h1>
        <p>
          <strong>प्रमुख कामगिरी वर्णन विधाने</strong> · (बालकांच्या क्षमतेनुसार
          शिक्षकांचे गुणात्मक अभिप्राय (Qualitative))
        </p>
      </header>

      <section className="hpc-surroundings-profile-strip hpc-physical-profile-strip">
        <div>
          <strong>{studentName || "-"}</strong>
          <span>
            {language === "English" ? "Student Name" : "विद्यार्थ्याचे नाव"}
          </span>
        </div>
        <div>
          <strong>{className}</strong>
          <span>{language === "English" ? "Class" : "वर्ग"}</span>
        </div>
        <div>
          <strong>{rollNumber}</strong>
          <span>
            {language === "English" ? "Roll Number" : "हजेरी क्रमांक"}
          </span>
        </div>
        <div>
          <strong>{academicYear || "-"}</strong>
          <span>
            {language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}
          </span>
        </div>
      </section>

      {errorMessage && (
        <p className="hpc-error" role="alert">
          {errorMessage}
        </p>
      )}
      {savedMessage && (
        <p className="hpc-action-message" role="status">
          {savedMessage}
        </p>
      )}

      <form
        className="hpc-introduction-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <section className="hpc-form-section">
          <div className="hpc-qual-sheet-title">
            <h2>शैक्षणिक वर्षाचा सारांश</h2>
            <strong>प्रमुख कामगिरी वर्णन विधाने</strong>
            <span>
              (बालकांच्या क्षमतेनुसार शिक्षकांचे गुणात्मक अभिप्राय
              (Qualitative))
            </span>
          </div>

          <div className="hpc-qual-table-wrap">
            <table className="hpc-qual-table">
              <tbody>
                {DEVELOPMENT_AREA_QUALITATIVE_GROUPS.map((group) => {
                  const selectedLevel = form.levels?.[group.id] || "";
                  return (
                    <tr key={group.id}>
                      <th className="hpc-qual-capability-cell">
                        <div className="hpc-qual-capability-title">
                          {group.capability}
                        </div>
                        <QualitativeProgressGraphic
                          selectedLevel={selectedLevel}
                        />
                        <div
                          className="hpc-qual-level-options"
                          role="group"
                          aria-label={`${group.capability} level`}
                        >
                          {QUALITATIVE_PROGRESS_LEVELS.map((lvl) => (
                            <label
                              key={lvl.id}
                              className={`hpc-qual-level-option${
                                selectedLevel === lvl.id ? " active" : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selectedLevel === lvl.id}
                                onChange={() => toggleLevel(group.id, lvl.id)}
                              />
                              <span>
                                {lvl.emoji} {lvl.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </th>
                      <td className="hpc-qual-remarks-cell">
                        <div className="hpc-qual-areas-stack">
                          {group.areas.map((area) => (
                            <label className="hpc-qual-area-field" key={area.id}>
                              <span>{area.label}</span>
                              <textarea
                                rows="3"
                                placeholder={`${area.label} — शिक्षकांचा गुणात्मक अभिप्राय लिहा`}
                                value={form.remarks?.[area.id] || ""}
                                onChange={(event) =>
                                  updateRemark(area.id, event.target.value)
                                }
                              />
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="hpc-qual-note-box">
            {DEVELOPMENT_AREA_QUALITATIVE_NOTE}
          </div>
        </section>

        <div className="hpc-form-actions">
          <button
            type="button"
            className="hpc-secondary-action"
            onClick={backToProfile}
          >
            <ChevronLeft />
            {language === "English"
              ? "Back to HPC Profile"
              : "HPC प्रोफाइलवर परत"}
          </button>
          <button
            type="button"
            className="hpc-secondary-action"
            onClick={saveDraft}
          >
            <Save />
            {language === "English" ? "Save Draft" : "मसुदा जतन करा"}
          </button>
          <button
            type="button"
            className="hpc-primary-action"
            onClick={saveAndContinue}
          >
            <School />
            {language === "English"
              ? "Save & Continue"
              : "जतन करून पुढे जा"}
          </button>
        </div>
        <HpcClass1PageNav
          currentRoute="/hpc-development-assessment"
          stageId={stageId}
          classNumber={classNumber}
          studentKey={studentKey}
          academicYear={academicYear}
          studentName={record?.studentName || ""}
          language={language}
        />
      </form>
    </main>
  );
};

export default HpcDevelopmentAreaAssessment;
