import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  Description,
  Person,
  Save,
  School,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  PHYSICAL_HEALTH_RUBRIC,
  completeHpcPhysicalHealthAssessment,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcPhysicalHealthAssessment,
  getHpcRecord,
  getHpcStageById,
  saveHpcPhysicalHealthAssessment,
} from "./hpcService";
import "./HpcDashboard.css";
import HpcClass1PageNav from "./HpcClass1PageNav";

const SELF_PEER_OPTIONS = [
  { id: "yes", label: "होय", english: "Yes", emoji: "😄" },
  { id: "no", label: "नाही", english: "No", emoji: "😐" },
  { id: "unknown", label: "माहिती नाही", english: "I don't know", emoji: "🤔" },
];

const TEACHER_OPTIONS = [
  { id: "classmate", label: "वर्गमित्र" },
  { id: "teacher", label: "शिक्षक" },
  { id: "book", label: "पुस्तक" },
  { id: "computer", label: "संगणक" },
  { id: "none", label: "यापैकी नाही" },
];

const PARENT_OPTIONS = [
  { id: "books", label: "पुस्तके / मासिके" },
  { id: "newspaper", label: "वृत्तपत्र" },
  { id: "toysGames", label: "खेळणी / खेळ" },
  { id: "phoneComputer", label: "फोन / संगणक" },
  { id: "internet", label: "इंटरनेट" },
  { id: "library", label: "सार्वजनिक ग्रंथालय" },
  { id: "disabledResources", label: "दिव्यांग संसाधने" },
  { id: "other", label: "इतर" },
];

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
  objectives: "",
  competencies: "",
  activities: "",
  questions: "",
  rubric: {},
  selfAssessment: {},
  peerAssessment: {},
  teacherAssessment: [],
  parentObservation: [],
  parentComment: "",
});

const HpcPhysicalHealthDevelopment = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const stage = getHpcStageById(stageId);
  const classData = useMemo(() => getClassDivData(), []);
  const [selectedSession, setSelectedSession] = useState(
    searchParams.get("session") || "Session 1"
  );
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [form, setForm] = useState(createEmptyForm());

  const isAdmin =
    user?.status === "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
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
        const savedRecord =
          getHpcRecord(udiseNumber, selectedYear, classNumber, decodedKey);
        const savedForm =
          getHpcPhysicalHealthAssessment(savedRecord, selectedSession) ||
          createEmptyForm();
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setForm(savedForm);
      } catch (error) {
        console.error("Unable to load physical health development assessment:", error);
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
  }, [academicYear, classNumber, language, selectedSession, studentKey, udiseNumber]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
        </section>
      </main>
    );
  }

  const decodedStudentKey = decodeURIComponent(studentKey);
  const studentName = student ? getStudentName(student) : "";
  const rollNumber = getRollNumber(student || {});
  const className =
    student?.currentClass ||
    classData.classes.find(
      (item) => String(item).match(/\d+/)?.[0] === String(classNumber)
    ) ||
    `Class ${classNumber}`;

  const updateText = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSavedMessage("");
    setErrorMessage("");
  };

  const updateRubric = (rowId, level) => {
    setForm((current) => ({
      ...current,
      rubric: {
        ...(current.rubric || {}),
        [rowId]: level,
      },
    }));
    setSavedMessage("");
  };

  const updateSelfPeer = (sectionId, criterionId, value) => {
    setForm((current) => ({
      ...current,
      [sectionId]: {
        ...(current[sectionId] || {}),
        [criterionId]: value,
      },
    }));
    setSavedMessage("");
  };

  const toggleId = (field, id) => {
    setForm((current) => {
      const selected = Array.isArray(current[field]) ? current[field] : [];
      return {
        ...current,
        [field]: selected.includes(id)
          ? selected.filter((item) => item !== id)
          : [...selected, id],
      };
    });
    setSavedMessage("");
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

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const nextRecord = saveHpcPhysicalHealthAssessment(
        udiseNumber,
        ensureRecord(),
        selectedSession,
        form
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Assessment draft saved successfully."
          : "मूल्यमापन मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save physical health assessment draft:", error);
      setErrorMessage(
        language === "English"
          ? "Assessment draft could not be saved."
          : "मूल्यमापन मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      completeHpcPhysicalHealthAssessment(
        udiseNumber,
        ensureRecord(),
        selectedSession,
        form
      );
      setSavedMessage(
        language === "English"
          ? "Physical and Health Development assessment saved."
          : "शारीरिक आणि आरोग्य विकास मूल्यांकन जतन झाले."
      );
      navigate(
        `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
          studentName
        )}`
      );
    } catch (error) {
      console.error("Unable to complete physical health assessment:", error);
      setErrorMessage(
        language === "English"
          ? "Assessment could not be saved."
          : "मूल्यांकन जतन करता आले नाही."
      );
    }
  };

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Description />
          <span>{language === "English" ? "Loading assessment..." : "मूल्यांकन लोड होत आहे..."}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <section className="hpc-selection-toolbar">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft />
          {language === "English" ? "Back to HPC Profile" : "HPC प्रोफाइलवर परत"}
        </button>
      </section>

      <header className="hpc-form-header hpc-physical-header">
        <span className="hpc-kicker">
          {language === "English" ? "DEVELOPMENT AREA 1" : "विकास क्षेत्र क्र. १"}
        </span>
        <h1>क्षेत्र क्र. 1 – शारीरिक आणि आरोग्य विकास</h1>
        <p>{language === "English" ? "Physical and Health Development" : "शारीरिक आणि आरोग्य विकास"}</p>
      </header>

      <section className="hpc-surroundings-profile-strip hpc-physical-profile-strip">
        <div>
          <strong>{studentName || "-"}</strong>
          <span>{language === "English" ? "Student Name" : "विद्यार्थ्याचे नाव"}</span>
        </div>
        <div>
          <strong>{className}</strong>
          <span>{language === "English" ? "Class" : "वर्ग"}</span>
        </div>
        <div>
          <strong>{rollNumber}</strong>
          <span>{language === "English" ? "Roll Number" : "हजेरी क्रमांक"}</span>
        </div>
        <div>
          <strong>{academicYear || "-"}</strong>
          <span>{language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}</span>
        </div>
      </section>

      <section className="hpc-session-selector" aria-label="Academic session">
        <span>{language === "English" ? "Selected Academic Session" : "सत्र निवडा"}</span>
        <div>
          {["Session 1", "Session 2"].map((session) => (
            <button
              type="button"
              key={session}
              className={selectedSession === session ? "active" : ""}
              onClick={() => setSelectedSession(session)}
            >
              {session === "Session 1"
                ? language === "English" ? "Session 1" : "सत्र १"
                : language === "English" ? "Session 2" : "सत्र २"}
            </button>
          ))}
        </div>
      </section>

      {errorMessage && (
        <p className="hpc-error" role="alert">{errorMessage}</p>
      )}
      {savedMessage && (
        <p className="hpc-action-message" role="status">{savedMessage}</p>
      )}

      <form className="hpc-introduction-form" onSubmit={(event) => event.preventDefault()}>
        <section className="hpc-form-section hpc-objectives-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "LEARNING OBJECTIVES" : "अध्ययन-अध्यापन उद्देश"}</span>
              <h2>अध्ययन-अध्यापनाचे उद्देश</h2>
            </div>
          </div>
          <div className="hpc-objectives-grid">
            <label className="hpc-form-field">
              <span>अभ्यासक्रमाची व्याप्ती (अध्ययन-अध्यापनाचे उद्देश)</span>
              <textarea
                name="objectives"
                rows="3"
                placeholder="अभ्यासक्रमाची व्याप्ती : — (या सत्राचे ध्येय अद्याप निवडलेले नाही)"
                value={form.objectives || ""}
                onChange={updateText}
              />
            </label>
            <label className="hpc-form-field">
              <span>क्षमता</span>
              <textarea
                name="competencies"
                rows="3"
                placeholder="क्षमता : — (या सत्राची क्षमता अद्याप निवडलेली नाही)"
                value={form.competencies || ""}
                onChange={updateText}
              />
            </label>
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "ACTIVITIES AND QUESTIONS" : "कृती व प्रश्न"}</span>
              <h2>{language === "English" ? "Assessment Activities" : "मूल्यमापनासाठी कृती / उपक्रम"}</h2>
            </div>
          </div>
          <div className="hpc-form-grid hpc-activity-grid">
            <label className="hpc-form-field hpc-form-field-wide">
              <span>मूल्यमापनासाठी केलेली कृती / उपक्रम</span>
              <textarea
                name="activities"
                rows="5"
                value={form.activities || ""}
                onChange={updateText}
              />
            </label>
            <label className="hpc-form-field hpc-form-field-wide">
              <span>मूल्यमापनाचे प्रश्न</span>
              <textarea
                name="questions"
                rows="5"
                value={form.questions || ""}
                onChange={updateText}
              />
            </label>
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "ASSESSMENT RUBRIC" : "क्षमता स्तर"}</span>
              <h2>{language === "English" ? "Competency Assessment" : "मूल्यमापन निष्कर्ष"}</h2>
            </div>
          </div>
          <div className="hpc-rubric-wrap">
            <table className="hpc-rubric-table">
              <thead>
                <tr>
                  <th>क्षमता</th>
                  <th>सिद्ध</th>
                  <th>प्रगती</th>
                  <th>आरंभ</th>
                </tr>
              </thead>
              <tbody>
                {PHYSICAL_HEALTH_RUBRIC.map((row) => (
                  <tr key={row.id}>
                    <th>{row.name}</th>
                    {["सिद्ध", "प्रगती", "आरंभ"].map((level) => (
                      <td key={level}>
                        <label>
                          <input
                            type="checkbox"
                            checked={form.rubric?.[row.id] === level}
                            onChange={() => updateRubric(row.id, level)}
                          />
                          <span>{row.levels[level]}</span>
                        </label>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <SelfPeerAssessment
          title="स्वयंमूल्यांकन"
          englishTitle="Self Assessment"
          sectionId="selfAssessment"
          value={form.selfAssessment}
          onChange={updateSelfPeer}
        />
        <SelfPeerAssessment
          title="सहाध्यायी मूल्यांकन"
          englishTitle="Peer Assessment"
          sectionId="peerAssessment"
          value={form.peerAssessment}
          onChange={updateSelfPeer}
        />

        <section className="hpc-form-section hpc-choice-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "TEACHER ASSESSMENT" : "शिक्षक मूल्यांकन"}</span>
              <h2>शिक्षक मूल्यांकन</h2>
            </div>
          </div>
          <div className="hpc-choice-grid hpc-teacher-choice-grid">
            {TEACHER_OPTIONS.map((option) => (
              <ChoiceCard
                key={option.id}
                checked={(form.teacherAssessment || []).includes(option.id)}
                onChange={() => toggleId("teacherAssessment", option.id)}
                label={option.label}
              />
            ))}
          </div>
        </section>

        <section className="hpc-form-section hpc-choice-section hpc-parent-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "PARENT OBSERVATION" : "पालकांचे निरीक्षण"}</span>
              <h2>पालकांचे निरीक्षण</h2>
            </div>
          </div>
          <p>घरातील अध्ययन अध्यापनासाठी सहाय्याची साधने निवडा.</p>
          <div className="hpc-choice-grid hpc-parent-choice-grid">
            {PARENT_OPTIONS.map((option) => (
              <ChoiceCard
                key={option.id}
                checked={(form.parentObservation || []).includes(option.id)}
                onChange={() => toggleId("parentObservation", option.id)}
                label={option.label}
              />
            ))}
          </div>
          <label className="hpc-form-field hpc-parent-comment">
            <span>पालकांचे अतिरिक्त अभिप्राय</span>
            <textarea
              name="parentComment"
              rows="4"
              value={form.parentComment || ""}
              onChange={updateText}
            />
          </label>
        </section>

        <div className="hpc-form-actions">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft />
            {language === "English" ? "Back to HPC Profile" : "HPC प्रोफाइलवर परत"}
          </button>
          <button type="button" className="hpc-secondary-action" onClick={saveDraft}>
            <Save />
            {language === "English" ? "Save Draft" : "मसुदा जतन करा"}
          </button>
          <button type="button" className="hpc-primary-action" onClick={saveAndContinue}>
            <School />
            {language === "English" ? "Save & Continue" : "जतन करून पुढे जा"}
          </button>
        </div>
        <HpcClass1PageNav
          currentRoute="/hpc-physical-health"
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

const SELF_CRITERIA = [
  { id: "enjoyed", label: "करायला आवडले." },
  { id: "easy", label: "सोपे वाटले." },
  { id: "neededHelp", label: "मदत लागली." },
];

const SelfPeerAssessment = ({ title, englishTitle, sectionId, value, onChange }) => (
  <section className="hpc-form-section hpc-self-peer-section">
    <div className="hpc-section-heading">
      <div>
        <span>{englishTitle}</span>
        <h2>{title}</h2>
      </div>
    </div>
    <p>तू या कृतीत काय केले हे दाखवण्यासाठी योग्य पर्याय निवडा.</p>
    <div className="hpc-self-peer-grid">
      {SELF_CRITERIA.map((criterion) => (
        <div className="hpc-self-peer-card" key={criterion.id}>
          <strong>{criterion.label}</strong>
          <div>
            {SELF_PEER_OPTIONS.map((option) => (
              <label key={option.id}>
                <input
                  type="radio"
                  name={`${sectionId}-${criterion.id}`}
                  checked={value?.[criterion.id] === option.id}
                  onChange={() => onChange(sectionId, criterion.id, option.id)}
                />
                <span className="hpc-emoji">{option.emoji}</span>
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  </section>
);

const ChoiceCard = ({ checked, onChange, label }) => (
  <label className={`hpc-choice-card${checked ? " active" : ""}`}>
    <input type="checkbox" checked={checked} onChange={onChange} />
    <span>{label}</span>
  </label>
);

export default HpcPhysicalHealthDevelopment;
