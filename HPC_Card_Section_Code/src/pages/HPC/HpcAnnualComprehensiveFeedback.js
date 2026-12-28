import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, Print, Save, School } from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  completeHpcAnnualComprehensiveFeedback,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcAnnualComprehensiveFeedback,
  getHpcRecord,
  saveHpcAnnualComprehensiveFeedback,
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

const HpcAnnualComprehensiveFeedback = ({ user }) => {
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
  const [form, setForm] = useState({
    teacherFeedback: "",
    guidanceRecommendations: "",
    classTeacherSignature: "",
    parentSignature: "",
    principalSignature: "",
  });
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
        setForm(getHpcAnnualComprehensiveFeedback(savedRecord));
      } catch (error) {
        console.error("Unable to load annual comprehensive feedback:", error);
        if (!cancelled) {
          setErrorMessage(
            language === "English"
              ? "Annual feedback could not be loaded."
              : "वार्षिक अभिप्राय लोड करता आला नाही."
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

  const updateText = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSavedMessage("");
  };

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const nextRecord = saveHpcAnnualComprehensiveFeedback(
        udiseNumber,
        ensureRecord(),
        form
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Annual comprehensive feedback draft saved successfully."
          : "वार्षिक सर्वांगीण अभिप्राय मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save annual comprehensive feedback:", error);
      setErrorMessage(
        language === "English"
          ? "Annual comprehensive feedback could not be saved."
          : "वार्षिक सर्वांगीण अभिप्राय जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    try {
      completeHpcAnnualComprehensiveFeedback(
        udiseNumber,
        ensureRecord(),
        form
      );
      backToProfile();
    } catch (error) {
      console.error("Unable to complete annual comprehensive feedback:", error);
      setErrorMessage(
        language === "English"
          ? "Annual comprehensive feedback could not be saved."
          : "वार्षिक सर्वांगीण अभिप्राय जतन करता आला नाही."
      );
    }
  };

  const printFeedback = () => window.print();
  const savedDate =
    form.updatedAt ||
    record?.sections?.annualComprehensiveFeedback?.updatedAt ||
    record?.updatedAt ||
    "";

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Save />
          <span>{language === "English" ? "Loading annual feedback..." : "वार्षिक अभिप्राय लोड होत आहे..."}</span>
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
        <span className="hpc-kicker">{language === "English" ? "ANNUAL FEEDBACK" : "वार्षिक अभिप्राय"}</span>
        <h1>वार्षिक सर्वांगीण अभिप्राय</h1>
        <p>{language === "English" ? "Annual Comprehensive Feedback" : "Annual Comprehensive Feedback"}</p>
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
        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>शिक्षक अभिप्राय</span>
              <h2>शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय</h2>
            </div>
            {savedDate && <small className="hpc-saved-date">साठवले/अद्यतन: {formatDateTime(savedDate)}</small>}
          </div>
          <label className="hpc-form-field hpc-feedback-field">
            <span>शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय</span>
            <textarea
              name="teacherFeedback"
              aria-label="शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय"
              rows="9"
              value={form.teacherFeedback || ""}
              onChange={updateText}
            />
          </label>
        </section>

        <section className="hpc-form-section hpc-guidance-section">
          <div className="hpc-section-heading">
            <div>
              <span>मार्गदर्शन व शिफारस</span>
              <h2>पुढील इयत्तेसाठी मार्गदर्शन व सुधारणा</h2>
            </div>
          </div>
          <label className="hpc-form-field hpc-feedback-field">
            <span>पुढील इयत्तेसाठी विद्यार्थ्यास मार्गदर्शन व शिफारस (सुधारणाविषयक बाबी)</span>
            <textarea
              name="guidanceRecommendations"
              aria-label="पुढील इयत्तेसाठी विद्यार्थ्यास मार्गदर्शन व शिफारस"
              rows="9"
              value={form.guidanceRecommendations || ""}
              onChange={updateText}
            />
          </label>
        </section>

        <section className="hpc-form-section hpc-signature-section">
          <div className="hpc-signature-grid">
            <label className="hpc-signature-field">
              <span>वर्गशिक्षकाची स्वाक्षरी</span>
              <input
                name="classTeacherSignature"
                aria-label="वर्गशिक्षकाची स्वाक्षरी"
                value={form.classTeacherSignature || ""}
                onChange={updateText}
              />
            </label>
            <label className="hpc-signature-field">
              <span>पालकाची स्वाक्षरी</span>
              <input
                name="parentSignature"
                aria-label="पालकाची स्वाक्षरी"
                value={form.parentSignature || ""}
                onChange={updateText}
              />
            </label>
            <label className="hpc-signature-field hpc-principal-signature">
              <span>मुख्याध्यापकाची स्वाक्षरी व शिक्का</span>
              <input
                name="principalSignature"
                aria-label="मुख्याध्यापकाची स्वाक्षरी व शिक्का"
                value={form.principalSignature || ""}
                onChange={updateText}
              />
            </label>
          </div>
        </section>

        <div className="hpc-form-actions hpc-no-print">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft /> Back to HPC Profile
          </button>
          <button type="button" className="hpc-secondary-action" onClick={printFeedback}>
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
          currentRoute="/hpc-annual-feedback"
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

export default HpcAnnualComprehensiveFeedback;
