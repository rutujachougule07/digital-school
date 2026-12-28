import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, Print, Save, School } from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  HpcAcademicYearSummaryRows,
  completeHpcAcademicYearSummary,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcAcademicYearSummary,
  getHpcRecord,
  saveHpcAcademicYearSummary,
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

const HpcAcademicYearSummary = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") || localStorage.getItem("academicYear") || "";
  const classData = getClassDivData();
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [summary, setSummary] = useState({ rubric: {} });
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
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setSummary(getHpcAcademicYearSummary(savedRecord));
      } catch (error) {
        console.error("Unable to load academic year summary:", error);
        if (!cancelled) {
          setErrorMessage(
            language === "English"
              ? "The academic year summary could not be loaded."
              : "शैक्षणिक वर्षाचा सारांश लोड करता आला नाही."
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

  const updateLevel = (rowId, level) => {
    setSummary((current) => ({
      ...current,
      rubric: { ...(current.rubric || {}), [rowId]: level },
    }));
    setSavedMessage("");
  };

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const nextRecord = saveHpcAcademicYearSummary(
        udiseNumber,
        ensureRecord(),
        summary
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Academic year summary draft saved successfully."
          : "शैक्षणिक वर्षाचा सारांश मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save academic year summary:", error);
      setErrorMessage(
        language === "English"
          ? "Academic year summary draft could not be saved."
          : "शैक्षणिक वर्षाचा सारांश मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    try {
      completeHpcAcademicYearSummary(
        udiseNumber,
        ensureRecord(),
        summary
      );
      backToProfile();
    } catch (error) {
      console.error("Unable to complete academic year summary:", error);
      setErrorMessage(
        language === "English"
          ? "Academic year summary could not be saved."
          : "शैक्षणिक वर्षाचा सारांश जतन करता आला नाही."
      );
    }
  };

  const printSummary = () => window.print();

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Save />
          <span>{language === "English" ? "Loading academic year summary..." : "शैक्षणिक वर्षाचा सारांश लोड होत आहे..."}</span>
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
        <span className="hpc-kicker">{language === "English" ? "ANNUAL SUMMARY" : "वार्षिक सारांश"}</span>
        <h1>शैक्षणिक वर्षाचा सारांश</h1>
        <p>{language === "English" ? "Academic Year Summary" : "Academic Year Summary"}</p>
      </header>

      <section className="hpc-surroundings-profile-strip hpc-physical-profile-strip">
        <div><strong>{studentName || "-"}</strong><span>विद्यार्थ्याचे नाव</span></div>
        <div><strong>{className}</strong><span>वर्ग</span></div>
        <div><strong>{getRollNumber(student || {})}</strong><span>हजेरी क्रमांक</span></div>
        <div><strong>{academicYear || "-"}</strong><span>शैक्षणिक वर्ष</span></div>
      </section>

      {errorMessage && <p className="hpc-error" role="alert">{errorMessage}</p>}
      {savedMessage && <p className="hpc-action-message" role="status">{savedMessage}</p>}

      <form className="hpc-introduction-form" onSubmit={(event) => event.preventDefault()}>
        <section className="hpc-form-section hpc-summary-section">
          <div className="hpc-section-heading">
            <div>
              <span>सर्वांगीण प्रगती</span>
              <h2>विकास क्षेत्रांचा वार्षिक सारांश</h2>
            </div>
          </div>
          <div className="hpc-summary-wrap">
            <table className="hpc-summary-table">
              <thead>
                <tr>
                  <th>विकास क्षेत्र / घटक</th>
                  <th>सिद्ध</th>
                  <th>प्रगतीत</th>
                  <th>आरंभात</th>
                </tr>
              </thead>
              <tbody>
                {HpcAcademicYearSummaryRows.map((row) => (
                  <tr key={row.id}>
                    <th>{row.name}</th>
                    {[
                      ["सिद्ध", "Siddha"],
                      ["प्रगतीत", "Progressing"],
                      ["आरंभात", "Beginning"],
                    ].map(([level, english]) => (
                      <td key={level}>
                        <label className="hpc-summary-choice">
                          <input
                            type="radio"
                            name={`summary-${row.id}`}
                            aria-label={`${row.name} ${english}`}
                            checked={(summary.rubric || {})[row.id] === level}
                            onChange={() => updateLevel(row.id, level)}
                          />
                          <span className={`hpc-level hpc-level-${english.toLowerCase()}`}>
                            {level}
                          </span>
                        </label>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="hpc-form-actions hpc-no-print">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft /> Back to HPC Profile
          </button>
          <button type="button" className="hpc-secondary-action" onClick={printSummary}>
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
          currentRoute="/hpc-academic-summary"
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

export default HpcAcademicYearSummary;
