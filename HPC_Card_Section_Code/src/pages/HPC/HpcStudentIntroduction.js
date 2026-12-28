import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  Description,
  Save,
  School,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  completeHpcStudentIntroduction,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecord,
  getHpcStageById,
  getHpcStudentIntroduction,
  saveHpcStudentIntroduction,
  createInitialHpcProfileRecord,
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

const getAdmissionNumber = (student) =>
  student.admissionNo ||
  student.admissionNumber ||
  student.grNo ||
  student.grNumber ||
  student.registerNo ||
  student.serialNo ||
  student.srNo ||
  "-";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";

const getGender = (student) => {
  const gender = String(student.gender || student.sex || "").trim();
  if (!gender) return "-";
  if (gender.toLowerCase() === "male") return "पुरुष";
  if (gender.toLowerCase() === "female") return "स्त्री";
  return gender;
};

const HpcStudentIntroduction = ({ user }) => {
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
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: localStorage.getItem("schoolName") || "",
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [form, setForm] = useState({});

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
        const [{ students, defaultSettings }, school] =
          await Promise.all([
            fetchHpcSettingsAndStudents(),
            fetchHpcSchoolInfo(udiseNumber),
          ]);
        if (cancelled) return;
        const selectedYear = academicYear || defaultSettings.defaultYear || "";
        const decodedKey = decodeURIComponent(studentKey);
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedKey) || null;
        const savedRecord =
          getHpcRecord(udiseNumber, selectedYear, classNumber, decodedKey);
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setSchoolInfo(school);

        const savedForm = getHpcStudentIntroduction(savedRecord);
        const name = matchedStudent ? getStudentName(matchedStudent) : "";
        const division = matchedStudent?.division || "";
        const className =
          matchedStudent?.currentClass ||
          classData.classes.find(
            (item) => String(item).match(/\d+/)?.[0] === String(classNumber)
          ) ||
          `Class ${classNumber}`;
        setForm({
          studentName: name,
          dob: matchedStudent?.dob || matchedStudent?.dateOfBirth || "",
          gender: getGender(matchedStudent || {}),
          admissionNumber: getAdmissionNumber(matchedStudent || {}),
          rollNumber: getRollNumber(matchedStudent || {}),
          className,
          division,
          academicYear: selectedYear,
          birthPlace: matchedStudent?.birthPlace || "",
          religion: matchedStudent?.religion || "",
          caste: matchedStudent?.caste || "",
          bloodGroup: matchedStudent?.bloodGroup || "",
          schoolName: school.schoolName || "",
          schoolAddress: [
            school.address,
            school.taluka,
            school.jilha,
            school.state,
          ].filter(Boolean).join(", "),
          udiseNumber: school.udiseNumber || udiseNumber || "",
          schoolCode: school.schoolCode || "",
          medium: school.medium || "",
          language: school.language || language,
          fatherName: matchedStudent?.stdFather || matchedStudent?.fatherName || "",
          motherName: matchedStudent?.stdMother || matchedStudent?.motherName || "",
          fatherMobile:
            matchedStudent?.fMobile || matchedStudent?.fatherMobile || "",
          motherMobile:
            matchedStudent?.mMobile || matchedStudent?.motherMobile || "",
          guardianName:
            matchedStudent?.guardianName || "",
          guardianMobile:
            matchedStudent?.guardianMobile || "",
          familyOccupation:
            matchedStudent?.parentsOccupation ||
            matchedStudent?.fOccupation ||
            matchedStudent?.mOccupation ||
            "",
          familyAddress:
            [
              matchedStudent?.address,
              matchedStudent?.taluka,
              matchedStudent?.district,
              matchedStudent?.state,
            ].filter(Boolean).join(", "),
          postalCode: matchedStudent?.pinCode || matchedStudent?.postalCode || "",
          aparId: matchedStudent?.aparId || "",
          penNumber: matchedStudent?.penNumber || matchedStudent?.penNo || "",
          grNumber: matchedStudent?.grNumber || matchedStudent?.grNo || "",
          mobileNumber:
            matchedStudent?.mobileNo ||
            matchedStudent?.adharmobileNo ||
            "",
          cwsn:
            matchedStudent?.cwsn || matchedStudent?.CWSN || "No",
          ...(savedForm || {}),
        });
      } catch (error) {
        console.error("Unable to load HPC introduction form:", error);
        if (!cancelled) {
          setErrorMessage(
            language === "English"
              ? "Student introduction information could not be loaded."
              : "विद्यार्थी परिचयाची माहिती लोड करता आली नाही."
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
  }, [academicYear, classData.classes, classNumber, language, studentKey, udiseNumber]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
        </section>
      </main>
    );
  }

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSavedMessage("");
    setErrorMessage("");
  };

  const validateForm = () => {
    if (!form.studentName?.trim()) {
      setErrorMessage(
        language === "English"
          ? "Student name is required."
          : "विद्यार्थ्याचे नाव आवश्यक आहे."
      );
      return false;
    }
    return true;
  };

  const ensureRecord = () => {
    if (record) return record;
    const now = new Date().toISOString();
    return createInitialHpcProfileRecord({
      udiseNumber,
      student,
      studentKey: decodeURIComponent(studentKey),
      studentName: form.studentName,
      academicYear,
      className: form.className,
      division: form.division,
      stageId,
    });
  };

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    if (!validateForm()) return;
    try {
      const nextRecord = saveHpcStudentIntroduction(
        udiseNumber,
        ensureRecord(),
        form
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Draft saved successfully."
          : "मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save HPC introduction draft:", error);
      setErrorMessage(
        language === "English"
          ? "Draft could not be saved."
          : "मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    setSavedMessage("");
    if (!validateForm()) return;
    try {
      completeHpcStudentIntroduction(
        udiseNumber,
        ensureRecord(),
        form
      );
      setSavedMessage(
        language === "English"
          ? "Student Introduction and General Information saved."
          : "विद्यार्थी परिचय आणि सामान्य माहिती जतन झाली."
      );
      navigate(
        `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
          decodeURIComponent(studentKey)
        )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
          form.studentName
        )}`
      );
    } catch (error) {
      console.error("Unable to complete HPC introduction:", error);
      setErrorMessage(
        language === "English"
          ? "Information could not be saved."
          : "माहिती जतन करता आली नाही."
      );
    }
  };

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodeURIComponent(studentKey)
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        form.studentName
      )}`
    );
  };

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Description />
          <span>{language === "English" ? "Loading HPC form..." : "HPC फॉर्म लोड होत आहे..."}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <section className="hpc-selection-toolbar">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft />
          {language === "English" ? "Back to Student Profile" : "विद्यार्थी प्रोफाइलवर परत"}
        </button>
      </section>

      <header className="hpc-form-header">
        <span className="hpc-kicker">
          {language === "English" ? "HPC ASSESSMENT SECTION" : "HPC मूल्यांकन विभाग"}
        </span>
        <h1>विद्यार्थी परिचय व सामान्य माहिती</h1>
        <p>
          {language === "English"
            ? "Student Introduction & General Information"
            : "विद्यार्थी परिचय व सामान्य माहिती"}
        </p>
      </header>

      {errorMessage && (
        <p className="hpc-error" role="alert">{errorMessage}</p>
      )}
      {savedMessage && (
        <p className="hpc-action-message" role="status">{savedMessage}</p>
      )}

      <form className="hpc-introduction-form" onSubmit={(event) => event.preventDefault()}>
        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "PART A" : "भाग अ"}</span>
              <h2>{language === "English" ? "Student identity" : "विद्यार्थीची माहिती"}</h2>
            </div>
          </div>
          <div className="hpc-form-grid">
            <ReadOnlyField label="विद्यार्थ्याचे पूर्ण नाव" value={form.studentName} />
            <HpcField label="दिनांक जन्म" name="dob" type="date" value={form.dob} onChange={updateField} />
            <ReadOnlyField label="लिंग" value={form.gender} />
            <ReadOnlyField label="प्रवेश क्रमांक" value={form.admissionNumber} />
            <ReadOnlyField label="हजेरी क्रमांक" value={form.rollNumber} />
            <ReadOnlyField label="वर्ग व तुकडी" value={`${form.className || ""} · ${form.division || "-"}`} />
            <ReadOnlyField label="शैक्षणिक वर्ष" value={form.academicYear} />
            <HpcField label="जन्म स्थान" name="birthPlace" value={form.birthPlace} onChange={updateField} />
            <HpcField label="धर्म" name="religion" value={form.religion} onChange={updateField} />
            <HpcField label="जात" name="caste" value={form.caste} onChange={updateField} />
            <HpcField label="रक्तगट" name="bloodGroup" value={form.bloodGroup} onChange={updateField} />
            <HpcField label="पिन कोड" name="postalCode" value={form.postalCode} onChange={updateField} />
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "PART B" : "भाग ब"}</span>
              <h2>{language === "English" ? "School information" : "शाळेची माहिती"}</h2>
            </div>
          </div>
          <div className="hpc-form-grid">
            <ReadOnlyField label="शाळेचे नाव" value={form.schoolName} />
            <ReadOnlyField label="शाळेचा पत्ता" value={form.schoolAddress} wide />
            <ReadOnlyField label="UDISE क्रमांक" value={form.udiseNumber} />
            <ReadOnlyField label="शाळा संकेतांक" value={form.schoolCode} />
            <ReadOnlyField label="माध्यम" value={form.medium} />
            <ReadOnlyField label="शिक्षणाची भाषा" value={form.language} />
            <HpcField label="PEN क्रमांक" name="penNumber" value={form.penNumber} onChange={updateField} />
            <HpcField label="APAR क्रमांक" name="aparId" value={form.aparId} onChange={updateField} />
            <HpcField label="जी.आर. क्रमांक" name="grNumber" value={form.grNumber} onChange={updateField} />
            <HpcField label="CWSN / विशेष आवश्यकता" name="cwsn" value={form.cwsn} onChange={updateField} />
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "PART C" : "भाग क"}</span>
              <h2>{language === "English" ? "Family information" : "पालक / कुटुंबाची माहिती"}</h2>
            </div>
          </div>
          <div className="hpc-form-grid">
            <HpcField label="वडिलांचे नाव" name="fatherName" value={form.fatherName} onChange={updateField} />
            <HpcField label="आईचे नाव" name="motherName" value={form.motherName} onChange={updateField} />
            <HpcField label="पालकांचे नाव" name="guardianName" value={form.guardianName} onChange={updateField} />
            <HpcField label="वडिलांचा मोबाईल क्रमांक" name="fatherMobile" value={form.fatherMobile} onChange={updateField} />
            <HpcField label="आईचा मोबाईल क्रमांक" name="motherMobile" value={form.motherMobile} onChange={updateField} />
            <HpcField label="पालकांचा मोबाईल क्रमांक" name="guardianMobile" value={form.guardianMobile} onChange={updateField} />
            <HpcField label="मुख्य मोबाईल क्रमांक" name="mobileNumber" value={form.mobileNumber} onChange={updateField} />
            <HpcField label="पालकांचे व्यवसाय / उपजीविका" name="familyOccupation" value={form.familyOccupation} onChange={updateField} wide />
            <HpcField label="कुटुंबाचा पत्ता" name="familyAddress" value={form.familyAddress} onChange={updateField} wide />
          </div>
        </section>

        <div className="hpc-form-actions">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft />
            {language === "English" ? "Back to Student Profile" : "विद्यार्थी प्रोफाइलवर परत"}
          </button>
          <button type="button" className="hpc-secondary-action" onClick={saveDraft}>
            <Save />
            {language === "English" ? "Save Draft" : "मसुदा जतन करा"}
          </button>
          <button type="button" className="hpc-primary-action" onClick={saveAndContinue}>
            <ChevronLeft />
            {language === "English" ? "Save and Continue" : "जतन करून पुढे जा"}
          </button>
        </div>
        <HpcClass1PageNav
          currentRoute="/hpc-introduction"
          stageId={stageId}
          classNumber={classNumber}
          studentKey={studentKey}
          academicYear={academicYear}
          studentName={form.studentName || record?.studentName || ""}
          language={language}
        />
      </form>
    </main>
  );
};

const HpcField = ({ label, name, value, onChange, type = "text", wide = false }) => (
  <label className={`hpc-form-field${wide ? " hpc-form-field-wide" : ""}`}>
    <span>{label}</span>
    <input type={type} name={name} value={value || ""} onChange={onChange} />
  </label>
);

const ReadOnlyField = ({ label, value, wide = false }) => (
  <label className={`hpc-form-field hpc-readonly-field${wide ? " hpc-form-field-wide" : ""}`}>
    <span>{label}</span>
    <input type="text" value={value || "-"} readOnly />
  </label>
);

export default HpcStudentIntroduction;
