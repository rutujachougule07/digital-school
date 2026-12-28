import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, Print, Save, School } from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  completeHpcMyRecords,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcMyRecords,
  getHpcRecord,
  saveHpcMyRecords,
} from "./hpcService";
import "./HpcDashboard.css";
import HpcClass1PageNav from "./HpcClass1PageNav";

const getStudentKey = (student) =>
  String(student.id || student.registerNo || student.srNo || student.serialNo || student.rollNo || "");
const getStudentName = (student) =>
  [student.stdName, student.stdFather, student.stdSurname].filter(Boolean).join(" ").trim() ||
  student.fullName || student.name || student.studentName || "Unnamed student";
const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";
const formatDateTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
};

const HpcMyRecords = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") || localStorage.getItem("academicYear") || "";
  const classData = getClassDivData();
  const [selectedSession, setSelectedSession] = useState(
    searchParams.get("session") || "Session 1"
  );
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [firstTermNotes, setFirstTermNotes] = useState("");
  const [secondTermNotes, setSecondTermNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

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
        const firstTerm = getHpcMyRecords(savedRecord, "Session 1");
        const secondTerm = getHpcMyRecords(savedRecord, "Session 2");
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setFirstTermNotes(firstTerm.firstTermNotes || "");
        setSecondTermNotes(secondTerm.secondTermNotes || "");
      } catch (error) {
        console.error("Unable to load student HPC records:", error);
        if (!cancelled) {
          setErrorMessage(
            language === "English"
              ? "My Records could not be loaded."
              : "माझ्या नोंदी लोड करता आल्या नाहीत."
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
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
        </section>
      </main>
    );
  }

  const decodedStudentKey = decodeURIComponent(studentKey);
  const studentName = student
    ? getStudentName(student)
    : searchParams.get("studentName") || "";
  const className =
    student?.currentClass ||
    classData.classes.find(
      (item) => String(item).match(/\d+/)?.[0] === String(classNumber)
    ) ||
    `Class ${classNumber}`;
  const division = student?.division || "-";
  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  const ensureRecord = () =>
    record ||
    createInitialHpcProfileRecord({
      udiseNumber,
      student,
      studentKey: decodedStudentKey,
      studentName,
      academicYear,
      className,
      division,
      stageId,
    });

  const currentNotes =
    selectedSession === "Session 1" ? firstTermNotes : secondTermNotes;
  const setCurrentNotes = (value) => {
    if (selectedSession === "Session 1") {
      setFirstTermNotes(value);
    } else {
      setSecondTermNotes(value);
    }
    setSavedMessage("");
  };
  const currentSavedRecord =
    getHpcMyRecords(record, selectedSession);
  const currentSavedDate = currentSavedRecord?.updatedAt || "";

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const notesData =
        selectedSession === "Session 1"
          ? { firstTermNotes }
          : { secondTermNotes };
      const nextRecord = saveHpcMyRecords(
        udiseNumber,
        ensureRecord(),
        selectedSession,
        notesData
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "My Records draft saved successfully."
          : "माझ्या नोंदीचा मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save student HPC records:", error);
      setErrorMessage(
        language === "English"
          ? "My Records draft could not be saved."
          : "माझ्या नोंदीचा मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    try {
      const notesData =
        selectedSession === "Session 1"
          ? { firstTermNotes }
          : { secondTermNotes };
      completeHpcMyRecords(
        udiseNumber,
        ensureRecord(),
        selectedSession,
        notesData
      );
      backToProfile();
    } catch (error) {
      console.error("Unable to complete student HPC records:", error);
      setErrorMessage(
        language === "English"
          ? "My Records could not be saved."
          : "माझ्या नोंदी जतन करता आल्या नाहीत."
      );
    }
  };

  const printRecords = () => window.print();

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Save />
          <span>{language === "English" ? "Loading my records..." : "माझ्या नोंदी लोड होत आहेत..."}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-print-page">
      <section className="hpc-selection-toolbar hpc-no-print">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft /> {language === "English" ? "Back to HPC Profile" : "HPC प्रोफाइलवर परत"}
        </button>
      </section>

      <header className="hpc-form-header hpc-physical-header">
        <span className="hpc-kicker">{language === "English" ? "STUDENT RECORDS" : "विद्यार्थ्याच्या नोंदी"}</span>
        <h1>माझ्या नोंदी</h1>
        <p>{language === "English" ? "My Records" : "My Records"}</p>
      </header>

      <section className="hpc-surroundings-profile-strip hpc-physical-profile-strip">
        <div><strong>{studentName || "-"}</strong><span>विद्यार्थ्याचे नाव</span></div>
        <div><strong>{className}</strong><span>वर्ग</span></div>
        <div><strong>{getRollNumber(student || {})}</strong><span>हजेरी क्रमांक</span></div>
        <div><strong>{academicYear || "-"}</strong><span>शैक्षणिक वर्ष</span></div>
      </section>

      <section className="hpc-session-selector hpc-no-print" aria-label="Academic session">
        <span>{language === "English" ? "Select Term" : "सत्र निवडा"}</span>
        <div>
          {["Session 1", "Session 2"].map((session) => (
            <button
              type="button"
              key={session}
              className={selectedSession === session ? "active" : ""}
              onClick={() => {
                setSelectedSession(session);
                setSavedMessage("");
              }}
            >
              {session === "Session 1" ? "प्रथम सत्र" : "द्वितीय सत्र"}
            </button>
          ))}
        </div>
      </section>

      {errorMessage && <p className="hpc-error" role="alert">{errorMessage}</p>}
      {savedMessage && <p className="hpc-action-message" role="status">{savedMessage}</p>}

      <form className="hpc-introduction-form" onSubmit={(event) => event.preventDefault()}>
        <section className="hpc-form-section hpc-my-records-section">
          <div className="hpc-section-heading">
            <div>
              <span>{selectedSession === "Session 1" ? "प्रथम सत्र" : "द्वितीय सत्र"}</span>
              <h2>
                {selectedSession === "Session 1"
                  ? "माझ्या नोंदी : प्रथम सत्र"
                  : "माझ्या नोंदी : द्वितीय सत्र"}
              </h2>
            </div>
            {currentSavedDate && (
              <small className="hpc-saved-date">
                साठवले/अद्यतन: {formatDateTime(currentSavedDate)}
              </small>
            )}
          </div>
          <label className="hpc-form-field hpc-records-field">
            <span>
              {selectedSession === "Session 1"
                ? "माझ्या अनुभव, आठवणी, उपलब्धी किंवा महत्त्वाच्या नोंदी"
                : "माझ्या अनुभव, आठवणी, उपलब्धी किंवा महत्त्वाच्या नोंदी"}
            </span>
            <textarea
              name="studentRecords"
              aria-label={
                selectedSession === "Session 1"
                  ? "माझ्या नोंदी प्रथम सत्र"
                  : "माझ्या नोंदी द्वितीय सत्र"
              }
              rows="18"
              value={currentNotes}
              onChange={(event) => setCurrentNotes(event.target.value)}
              className="hpc-lined-records"
            />
          </label>
        </section>

        <div className="hpc-form-actions hpc-no-print">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft /> Back to HPC Profile
          </button>
          <button type="button" className="hpc-secondary-action" onClick={printRecords}>
            <Print /> Print
          </button>
          <button type="button" className="hpc-secondary-action" onClick={saveDraft}>
            <Save /> Save Draft
          </button>
          <button type="button" className="hpc-primary-action" onClick={saveAndContinue}>
            <School /> Save & Continue
          </button>
        </div>
        <HpcClass1PageNav
          currentRoute="/hpc-my-records"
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

export default HpcMyRecords;
