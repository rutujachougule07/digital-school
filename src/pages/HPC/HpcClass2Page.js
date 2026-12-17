import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Save } from "@mui/icons-material";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  createInitialHpcProfileRecord,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
  saveHpcRecord,
} from "./hpcService";
import {
  getHpcClass2Page,
  getHpcClass2PageStatus,
  getHpcClass2AreaDistribution,
  getHpcClass2SummaryDistribution,
  getHpcClass2Template,
  HPC_CLASS2_AREAS,
  HPC_CLASS2_ASSESSMENT_TYPES,
  HPC_CLASS2_PAGE_DEFINITIONS,
  HPC_CLASS2_SUMMARY_GROUPS,
  isHpcClass2PageComplete,
  saveHpcClass2Template,
} from "./hpcClass2Config";
import "./HpcClass2.css";

const MONTHS = [
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "January",
  "February",
  "March",
  "April",
  "May",
];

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
  [
    student?.stdName,
    student?.stdFather,
    student?.stdSurname,
  ]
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
  if (["female", "f", "girl", "मुलगी"].includes(normalized)) return "Female";
  if (["male", "m", "boy", "मुलगा"].includes(normalized)) return "Male";
  if (["other", "non-binary", "nonbinary", "इतर"].includes(normalized)) {
    return "Other";
  }
  return "";
};

const getStudentDefaults = (student, school, classNumber) => ({
  schoolName: school?.schoolName || "",
  studentName: getStudentName(student),
  englishName:
    student?.nameEnglish ||
    student?.englishName ||
    student?.stdNameEnglish ||
    getStudentName(student),
  marathiName:
    student?.nameMarathi ||
    student?.marathiName ||
    student?.stdNameMarathi ||
    "",
  className: student?.currentClass || `Class ${classNumber}`,
  division: student?.division || "",
  rollNumber: student?.rollNo || student?.registerNo || student?.srNo || "",
  admissionNumber:
    student?.admissionNo ||
    student?.admissionNumber ||
    student?.grNo ||
    student?.registerNo ||
    "",
  penNumber: student?.penNumber || student?.penNo || "",
  dateOfBirth: normalizeDateInput(student?.dob || student?.dateOfBirth),
  gender: normalizeGender(student?.gender),
  bloodGroup: student?.bloodGroup || "",
  birthPlace: student?.birthPlace || "",
  motherTongue: student?.motherTongue || "",
  address: [
    student?.address,
    student?.taluka,
    student?.district,
    student?.state,
  ]
    .filter(Boolean)
    .join(", "),
  fatherName: student?.stdFather || student?.fatherName || "",
  motherName: student?.motherName || student?.stdMother || "",
  fatherOccupation:
    student?.fatherOccupation || student?.parentsOccupation || "",
  motherOccupation: student?.motherOccupation || "",
  parentPhone:
    student?.parentMobile ||
    student?.fMobile ||
    student?.mMobile ||
    student?.mobile ||
    student?.phone ||
    "",
  siblings: student?.siblings || "",
});

const getInitialPageData = (page, student, school, classNumber) => {
  const studentPhoto =
    student?.stdPhoto || student?.photoUrl || student?.photo || "";
  if (page.type === "introduction") {
    return { introductionText: "", photo: studentPhoto };
  }
  if (page.type === "generalInformation") {
    return {
      ...getStudentDefaults(student, school, classNumber),
      attendance: Object.fromEntries(MONTHS.map((month) => [month, ""])),
      measurements: {
        term1: { height: "", weight: "" },
        term2: { height: "", weight: "" },
      },
    };
  }
  if (page.type === "surroundings") {
    return {
      homeAddress: [
        student?.address,
        student?.taluka,
        student?.district,
      ]
        .filter(Boolean)
        .join(", "),
      familyDescription: "",
      interests: "",
      activities: "",
      friends: ["", "", ""],
    };
  }
  if (page.type === "assessment") {
    return { responses: {}, teacherObservation: "", parentObservation: "" };
  }
  if (page.type === "feedback") {
    return {
      teacherFeedback: "",
      recommendations: "",
      teacherSignature: "",
      parentSignature: "",
      headteacherSignature: "",
      schoolStamp: "",
    };
  }
  if (page.type === "records") return { notes: "" };
  if (page.type === "summary") return { observation: "" };
  return {};
};

const mergePageData = (defaults, saved) => ({
  ...defaults,
  ...(saved || {}),
  attendance: {
    ...(defaults.attendance || {}),
    ...(saved?.attendance || {}),
  },
  measurements: {
    ...(defaults.measurements || {}),
    ...(saved?.measurements || {}),
    term1: {
      ...(defaults.measurements?.term1 || {}),
      ...(saved?.measurements?.term1 || {}),
    },
    term2: {
      ...(defaults.measurements?.term2 || {}),
      ...(saved?.measurements?.term2 || {}),
    },
  },
  friends: Array.isArray(saved?.friends)
    ? [...saved.friends, "", "", ""].slice(0, 3)
    : defaults.friends,
  responses: { ...(saved?.responses || {}) },
});

const HpcClass2Page = ({ user }) => {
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
  const page = getHpcClass2Page(pageId);
  const isClassTwoPage = getHpcClassNumber(classNumber) === 2;
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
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
    () => HPC_CLASS2_PAGE_DEFINITIONS.findIndex((item) => item.id === pageId),
    [pageId]
  );
  const selectedArea = page?.type === "assessment"
    ? HPC_CLASS2_AREAS.find((area) => area.id === page.areaId)
    : null;
  const areaTemplate = selectedArea
    ? template?.areas?.[selectedArea.id]
    : null;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLoadFailed(false);
      setErrorMessage("");
      setNotice("");
      try {
        if (!page) throw new Error("The requested Class 2 HPC page does not exist.");
        if (!isClassTwoPage) {
          throw new Error("Class 2 HPC pages are only available for Class 2.");
        }
        const { students } = await fetchHpcSettingsAndStudents();
        const decodedKey = decodeURIComponent(studentKey || "");
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedKey) || null;
        const schoolInfo = await fetchHpcSchoolInfo(udiseNumber);
        const savedRecord = getHpcRecord(
          udiseNumber,
          academicYear,
          classNumber,
          decodedKey
        );
        if (!matchedStudent && !savedRecord) {
          throw new Error(
            "The student record was not found. Class 2 HPC data cannot be created without an existing student."
          );
        }
        const loadedTemplate = getHpcClass2Template(
          udiseNumber,
          academicYear
        );
        if (cancelled) return;
        setStudent(matchedStudent);
        setSchool(schoolInfo);
        setRecord(savedRecord);
        setTemplate(loadedTemplate);
        setFormData(
          mergePageData(
            getInitialPageData(page, matchedStudent, schoolInfo, classNumber),
            savedRecord?.sections?.class2Hpc?.pages?.[page.id]
          )
        );
      } catch (error) {
        console.error("Unable to load Class 2 HPC page:", error);
        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            language === "English"
              ? error.message || "The Class 2 HPC page could not be loaded."
              : "इयत्ता २ चे HPC पृष्ठ लोड करता आले नाही."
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
    classNumber,
    isClassTwoPage,
    language,
    page,
    pageId,
    studentKey,
    udiseNumber,
  ]);

  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const studentName =
    getStudentName(student) || record?.studentName || studentNameParam || "Student";
  const query = `?academicYear=${encodeURIComponent(
    academicYear
  )}&studentName=${encodeURIComponent(studentName)}`;

  const updateField = (field, value) =>
    setFormData((current) => ({ ...current, [field]: value }));

  const updateNestedField = (group, field, value) =>
    setFormData((current) => ({
      ...current,
      [group]: { ...(current[group] || {}), [field]: value },
    }));

  const updateMeasurement = (term, field, value) =>
    setFormData((current) => ({
      ...current,
      measurements: {
        ...(current.measurements || {}),
        [term]: {
          ...(current.measurements?.[term] || {}),
          [field]: value,
        },
      },
    }));

  const updateResponse = (rowId, field, value) =>
    setFormData((current) => ({
      ...current,
      responses: {
        ...(current.responses || {}),
        [rowId]: {
          ...(current.responses?.[rowId] || {}),
          [field]: value,
        },
      },
    }));

  const saveTemplate = () => {
    setTemplateError("");
    try {
      const saved = saveHpcClass2Template(
        udiseNumber,
        academicYear,
        template
      );
      setTemplate(saved);
      setNotice(
        language === "English"
          ? "Class 2 assessment configuration saved for this school and academic year."
          : "इयत्ता २ चे मूल्यांकन स्वरूप जतन केले."
      );
    } catch (error) {
      console.error("Unable to save Class 2 assessment template:", error);
      setTemplateError(
        language === "English"
          ? error.message || "The assessment configuration could not be saved."
          : "मूल्यांकन स्वरूप जतन करता आले नाही."
      );
    }
  };

  const updateTemplateArea = (updater) => {
    if (!selectedArea) return;
    setTemplate((current) => ({
      ...current,
      areas: {
        ...current.areas,
        [selectedArea.id]: updater(current.areas[selectedArea.id]),
      },
    }));
    setTemplateError("");
    setNotice("");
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
      reader.onerror = () => reject(new Error("The selected image could not be read."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("The selected image is invalid."));
        image.onload = () => {
          const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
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

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const photo = await compressPhoto(file);
      updateField("photo", photo);
      setNotice("");
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error.message || "The selected photo could not be processed.");
    }
    event.target.value = "";
  };

  const savePage = (markComplete) => {
    setErrorMessage("");
    setNotice("");
    if (!isClassTwoPage) {
      setErrorMessage("Class 2 HPC data can only be saved for Class 2.");
      return;
    }
    if (!udiseNumber || !academicYear || !decodedStudentKey) {
      setErrorMessage("School, academic year, and student identity are required.");
      return;
    }
    if (loadFailed || (!student && !record)) {
      setErrorMessage(
        "The existing student or Class 2 HPC record could not be verified. No data was saved."
      );
      return;
    }
    if (markComplete && !isHpcClass2PageComplete(page, formData, record, template)) {
      setErrorMessage(
        language === "English"
          ? "Required information is missing. Complete this page's required fields and applicable assessment entries before marking it complete."
          : "आवश्यक माहिती अपूर्ण आहे. पृष्ठ पूर्ण करण्यापूर्वी आवश्यक माहिती भरा."
      );
      return;
    }
    const now = new Date().toISOString();
    const baseRecord =
      record ||
      createInitialHpcProfileRecord({
        udiseNumber,
        student,
        studentKey: decodedStudentKey,
        studentName,
        academicYear,
        className: "Class 2",
        division: student?.division || "",
        stageId,
      });
    const pageData = { ...formData, updatedAt: now };
    const pages = {
      ...(baseRecord.sections?.class2Hpc?.pages || {}),
      [page.id]: pageData,
    };
    const class2PageStatuses = {
      ...(baseRecord.class2PageStatuses || {}),
      [page.id]: markComplete ? "Completed" : "In Progress",
    };
    const completedPages = HPC_CLASS2_PAGE_DEFINITIONS.filter(
      (definition) => class2PageStatuses[definition.id] === "Completed"
    ).length;
    const allPagesComplete =
      completedPages === HPC_CLASS2_PAGE_DEFINITIONS.length;
    const nextRecord = {
      ...baseRecord,
      studentKey: decodedStudentKey,
      studentName,
      academicYear,
      className: "Class 2",
      classNumber: 2,
      division: student?.division || baseRecord.division || "",
      stageId,
      udiseNumber,
      status: allPagesComplete ? "Completed" : "In Progress",
      completed: allPagesComplete,
      inProgress: !allPagesComplete,
      sections: {
        ...(baseRecord.sections || {}),
        class2Hpc: {
          ...(baseRecord.sections?.class2Hpc || {}),
          pages,
        },
      },
      class2PageStatuses,
      completedSections: completedPages,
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
          ? `${markComplete ? "Page marked complete" : "Draft saved"} · Updated ${new Date(now).toLocaleString()}.`
          : `${markComplete ? "पृष्ठ पूर्ण केले" : "मसुदा जतन केला"} · ${new Date(now).toLocaleString()}`
      );
    } catch (error) {
      console.error("Unable to save Class 2 HPC page:", error);
      setErrorMessage(
        language === "English"
          ? error.message || "The Class 2 HPC page could not be saved."
          : "इयत्ता २ चे HPC पृष्ठ जतन करता आले नाही."
      );
    }
  };

  const navigateToPage = (index) => {
    const target = HPC_CLASS2_PAGE_DEFINITIONS[index];
    if (!target) return;
    navigate(
      `/hpc-class2/${target.id}/${stageId}/2/${encodeURIComponent(
        decodedStudentKey
      )}${query}`
    );
  };

  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/2/${encodeURIComponent(decodedStudentKey)}${query}`
    );

  const field = (name, label, type = "text", options = {}) => (
    <label
      className={`hpc-class2-field${options.wide ? " hpc-class2-field-wide" : ""}`}
      key={name}
    >
      <span>{label}{options.required ? " *" : ""}</span>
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
            <option value={value} key={value}>{value}</option>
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
    <>
      <section className="hpc-class2-card">
        <h2>Student profile</h2>
        <div className="hpc-class2-intro-profile">
          {formData.photo ? (
            <img src={formData.photo} alt={`${studentName} profile`} />
          ) : (
            <div className="hpc-class2-photo-empty">Student photo</div>
          )}
          <label className="hpc-class2-field">
            <span>Student photograph</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} />
          </label>
        </div>
        <dl className="hpc-class2-readonly-grid">
          <div><dt>Student</dt><dd>{studentName}</dd></div>
          <div><dt>Class</dt><dd>{student?.currentClass || "Class 2"}</dd></div>
          <div><dt>Division</dt><dd>{student?.division || "—"}</dd></div>
          <div><dt>Roll number</dt><dd>{student?.rollNo || student?.registerNo || "—"}</dd></div>
          <div><dt>Academic year</dt><dd>{academicYear || "—"}</dd></div>
          <div><dt>School</dt><dd>{school?.schoolName || "—"}</dd></div>
        </dl>
        {field("introductionText", "Student introduction", "text", {
          multiline: true,
          rows: 5,
          wide: true,
          required: true,
        })}
      </section>
    </>
  );

  const renderGeneralInformation = () => (
    <>
      <section className="hpc-class2-card">
        <h2>Student, school and family details</h2>
        <div className="hpc-class2-grid">
          {field("schoolName", "School name", "text", { required: true })}
          {field("englishName", "Student name (English)")}
          {field("marathiName", "Student name (Marathi)")}
          {field("studentName", "Student name")}
          {field("className", "Class")}
          {field("division", "Division")}
          {field("rollNumber", "Roll number")}
          {field("admissionNumber", "Admission number")}
          {field("penNumber", "PEN / student identifier")}
          {field("dateOfBirth", "Date of birth", "date")}
          {field("gender", "Gender", "select", {
            values: ["Female", "Male", "Other", "Prefer not to say"],
          })}
          {field("bloodGroup", "Blood group")}
          {field("birthPlace", "Place of birth")}
          {field("motherTongue", "Home language")}
          {field("address", "Home address", "text", { wide: true })}
          {field("fatherName", "Parent / guardian 1")}
          {field("motherName", "Parent / guardian 2")}
          {field("fatherOccupation", "Parent / guardian 1 occupation")}
          {field("motherOccupation", "Parent / guardian 2 occupation")}
          {field("parentPhone", "Parent / guardian contact", "tel")}
          {field("siblings", "Siblings / family notes", "text", { wide: true })}
        </div>
        <label className="hpc-class2-permission">
          <input
            type="checkbox"
            checked={Boolean(formData.sensitiveInformationPermission)}
            onChange={(event) =>
              updateField(
                "sensitiveInformationPermission",
                event.target.checked
              )
            }
          />
          Sensitive information is authorized for inclusion in this HPC record
        </label>
        {formData.sensitiveInformationPermission
          ? field("healthNotes", "Authorized health information", "text", {
              multiline: true,
              rows: 3,
              wide: true,
            })
          : null}
      </section>
      <section className="hpc-class2-card">
        <h2>Physical measurements by term</h2>
        <div className="hpc-class2-measurements">
          {[
            ["term1", "First Term"],
            ["term2", "Second Term"],
          ].map(([term, title]) => (
            <fieldset key={term}>
              <legend>{title}</legend>
              <label className="hpc-class2-field">
                <span>Height (cm) *</span>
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
              <label className="hpc-class2-field">
                <span>Weight (kg) *</span>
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
            </fieldset>
          ))}
        </div>
      </section>
      <section className="hpc-class2-card">
        <h2>Attendance by month</h2>
        <p className="hpc-class2-hint">Enter days present for each month from June to May.</p>
        <div className="hpc-class2-attendance-grid">
          {MONTHS.map((month) => (
            <label className="hpc-class2-field" key={month}>
              <span>{month} *</span>
              <input
                type="number"
                min="0"
                step="1"
                value={formData.attendance?.[month] || ""}
                onChange={(event) =>
                  updateNestedField("attendance", month, event.target.value)
                }
              />
            </label>
          ))}
        </div>
      </section>
    </>
  );

  const renderSurroundings = () => (
    <section className="hpc-class2-card">
      <h2>Student and home context</h2>
      <div className="hpc-class2-grid">
        {field("homeAddress", "Home / residence", "text", { wide: true })}
        {field("familyDescription", "Family and home description", "text", {
          multiline: true,
          rows: 4,
          wide: true,
          required: true,
        })}
        {field("interests", "Interests and favourite activities", "text", {
          multiline: true,
          rows: 4,
          wide: true,
          required: true,
        })}
        {field("activities", "Activities and achievements", "text", {
          multiline: true,
          rows: 4,
          wide: true,
        })}
      </div>
      <h3>Friends</h3>
      <div className="hpc-class2-grid">
        {(formData.friends || ["", "", ""]).map((friend, index) => (
          <label className="hpc-class2-field" key={`friend-${index}`}>
            <span>Friend {index + 1}</span>
            <input
              value={friend}
              onChange={(event) =>
                setFormData((current) => {
                  const friends = [...(current.friends || ["", "", ""])];
                  friends[index] = event.target.value;
                  return { ...current, friends };
                })
              }
            />
          </label>
        ))}
      </div>
    </section>
  );

  const renderAssessment = () => {
    if (!areaTemplate) return null;
    const updateTemplateField = (fieldName, value) =>
      updateTemplateArea((current) => ({ ...current, [fieldName]: value }));
    const updateTemplateRow = (rowId, updater) =>
      updateTemplateArea((current) => ({
        ...current,
        rows: current.rows.map((row) =>
          row.id === rowId ? updater(row) : row
        ),
      }));

    return (
      <>
        <details className="hpc-class2-config">
          <summary>Configure Class 2 assessment content</summary>
          <p>
            Enter school-authorized indicators and prompts. This configuration is
            shared by Class 2 students for this school and academic year.
          </p>
          <div className="hpc-class2-grid">
            <label className="hpc-class2-field hpc-class2-field-wide">
              <span>Curriculum / context</span>
              <textarea
                rows="2"
                value={areaTemplate.context || ""}
                onChange={(event) =>
                  updateTemplateField("context", event.target.value)
                }
              />
            </label>
            <label className="hpc-class2-field hpc-class2-field-wide">
              <span>Activity / learning experience</span>
              <textarea
                rows="2"
                value={areaTemplate.activity || ""}
                onChange={(event) =>
                  updateTemplateField("activity", event.target.value)
                }
              />
            </label>
          </div>
          <div className="hpc-class2-template-rows">
            {areaTemplate.rows.map((row, rowIndex) => (
              <fieldset key={row.id}>
                <legend>Configurable indicator {rowIndex + 1}</legend>
                <div className="hpc-class2-grid">
                  <label className="hpc-class2-field hpc-class2-field-wide">
                    <span>Indicator / competency</span>
                    <textarea
                      rows="2"
                      value={row.indicator || ""}
                      onChange={(event) =>
                        updateTemplateRow(row.id, (current) => ({
                          ...current,
                          indicator: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="hpc-class2-field hpc-class2-field-wide">
                    <span>Assessment prompt / evidence</span>
                    <textarea
                      rows="2"
                      value={row.prompt || ""}
                      onChange={(event) =>
                        updateTemplateRow(row.id, (current) => ({
                          ...current,
                          prompt: event.target.value,
                        }))
                      }
                    />
                  </label>
                  {(row.levels || ["Level 1", "Level 2", "Level 3"]).map(
                    (level, levelIndex) => (
                      <label className="hpc-class2-field" key={`level-${levelIndex}`}>
                        <span>Performance level {levelIndex + 1}</span>
                        <input
                          value={level}
                          onChange={(event) =>
                            updateTemplateRow(row.id, (current) => {
                              const levels = [
                                ...(current.levels || [
                                  "Level 1",
                                  "Level 2",
                                  "Level 3",
                                ]),
                              ];
                              levels[levelIndex] = event.target.value;
                              return { ...current, levels };
                            })
                          }
                        />
                      </label>
                    )
                  )}
                  <div className="hpc-class2-field hpc-class2-field-wide">
                    <span>Applicable assessment types</span>
                    <div className="hpc-class2-check-list">
                      {HPC_CLASS2_ASSESSMENT_TYPES.map((assessmentType) => (
                        <label key={assessmentType.id}>
                          <input
                            type="checkbox"
                            checked={(row.assessmentTypes || []).includes(
                              assessmentType.id
                            )}
                            onChange={(event) =>
                              updateTemplateRow(row.id, (current) => {
                                const selected = new Set(
                                  current.assessmentTypes || []
                                );
                                if (event.target.checked) {
                                  selected.add(assessmentType.id);
                                } else {
                                  selected.delete(assessmentType.id);
                                }
                                return {
                                  ...current,
                                  assessmentTypes: Array.from(selected),
                                };
                              })
                            }
                          />
                          {assessmentType.title}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </fieldset>
            ))}
          </div>
          <button type="button" className="hpc-class2-button" onClick={saveTemplate}>
            <Save /> Save assessment configuration
          </button>
          {templateError ? <p className="hpc-class2-error" role="alert">{templateError}</p> : null}
        </details>
        <section className="hpc-class2-card">
          <h2>Term assessment</h2>
          <p className="hpc-class2-hint">
            Assessment choices and prompts are controlled by the saved school configuration.
          </p>
          <p><strong>Context:</strong> {areaTemplate.context || "Not configured"}</p>
          <p><strong>Activity:</strong> {areaTemplate.activity || "Not configured"}</p>
          {areaTemplate.rows.map((row) => {
            if (!String(row.indicator || "").trim()) return null;
            const applicable = (row.assessmentTypes || []).map((typeId) =>
              HPC_CLASS2_ASSESSMENT_TYPES.find((item) => item.id === typeId)
            ).filter(Boolean);
            return (
              <article className="hpc-class2-assessment-row" key={row.id}>
                <h3>{row.indicator}</h3>
                {row.prompt ? <p>{row.prompt}</p> : null}
                <div className="hpc-class2-grid">
                  {applicable.map((assessmentType) => (
                    <label className="hpc-class2-field" key={assessmentType.id}>
                      <span>{assessmentType.title} *</span>
                      <select
                        value={formData.responses?.[row.id]?.[assessmentType.id] || ""}
                        onChange={(event) =>
                          updateResponse(row.id, assessmentType.id, event.target.value)
                        }
                      >
                        <option value="">Select a level</option>
                        {(row.levels || []).map((level, index) => (
                          <option key={`${row.id}-${index}`} value={index + 1}>
                            {level || `Level ${index + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  {!applicable.length ? (
                    <p className="hpc-class2-hint">
                      Select applicable assessment types in the configuration above.
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
          {field("teacherObservation", "Teacher observation", "text", {
            multiline: true,
            rows: 4,
            wide: true,
          })}
          {field("parentObservation", "Family observation / feedback", "text", {
            multiline: true,
            rows: 3,
            wide: true,
          })}
        </section>
      </>
    );
  };

  const renderSummary = () => (
    <section className="hpc-class2-card">
      <h2>Progress evidence from saved teacher assessments</h2>
      <p className="hpc-class2-hint">
        Counts below are direct counts of saved teacher ratings across both terms;
        no rating is inferred for an unassessed indicator.
      </p>
      {HPC_CLASS2_SUMMARY_GROUPS.map((group) => {
        const { distribution, total } = getHpcClass2SummaryDistribution(
          record,
          group.id
        );
        const areas = HPC_CLASS2_AREAS.filter(
          (area) => area.summaryGroup === group.id
        );
        return (
          <article className="hpc-class2-summary-group" key={group.id}>
            <h3>{group.marathiTitle} <span>({group.title})</span></h3>
            <div className="hpc-class2-area-summary">
              {areas.map((area) => {
                const areaProgress = getHpcClass2AreaDistribution(
                  record,
                  area.id
                );
                return (
                  <p key={area.id}>
                    <strong>{area.marathiTitle}</strong>
                    {" · "}
                    L1 {areaProgress.distribution[1]}
                    {" · "}
                    L2 {areaProgress.distribution[2]}
                    {" · "}
                    L3 {areaProgress.distribution[3]}
                    {" · "}
                    {areaProgress.total} saved teacher ratings
                  </p>
                );
              })}
            </div>
            <div className="hpc-class2-summary-levels">
              {[1, 2, 3].map((level) => (
                <div key={level}>
                  <span>Level {level}</span>
                  <strong>{distribution[level]}</strong>
                </div>
              ))}
              <div><span>Total ratings</span><strong>{total}</strong></div>
            </div>
          </article>
        );
      })}
      {field("observation", "Annual summary observation", "text", {
        multiline: true,
        rows: 4,
        wide: true,
      })}
    </section>
  );

  const renderFeedback = () => (
    <>
      <section className="hpc-class2-card">
        <h2>Annual comprehensive feedback</h2>
        {field("teacherFeedback", "Teacher's final annual feedback", "text", {
          multiline: true,
          rows: 6,
          wide: true,
          required: true,
        })}
        {field(
          "recommendations",
          "Guidance and recommendations for the next grade",
          "text",
          { multiline: true, rows: 6, wide: true, required: true }
        )}
      </section>
      <section className="hpc-class2-card">
        <h2>Signatures and school stamp</h2>
        <div className="hpc-class2-grid">
          {field("teacherSignature", "Class teacher signature", "text", {
            required: true,
          })}
          {field("parentSignature", "Parent signature", "text", {
            required: true,
          })}
          {field("headteacherSignature", "Headteacher signature", "text", {
            required: true,
          })}
          {field("schoolStamp", "School stamp / reference")}
        </div>
      </section>
    </>
  );

  const renderRecords = () => (
    <section className="hpc-class2-card hpc-class2-records">
      <h2>{page?.marathiSessionTitle || page?.sessionTitle}</h2>
      <p>Student-written experiences, memories, activities, achievements, or notes.</p>
      {field("notes", "My notes", "text", {
        multiline: true,
        rows: 18,
        wide: true,
        required: true,
      })}
    </section>
  );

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
        <section className="hpc-loading" role="status">Loading Class 2 HPC page…</section>
      </main>
    );
  }
  if (loadFailed) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>Class 2 HPC could not be loaded</h1>
          <p>{errorMessage}</p>
        </section>
      </main>
    );
  }
  if (!page || !isClassTwoPage) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>
            {!isClassTwoPage
              ? "Class 2 HPC is only available for Class 2"
              : "Class 2 HPC page not found"}
          </h1>
        </section>
      </main>
    );
  }

  const pageStatus = getHpcClass2PageStatus(record, page.id);
  const pageTitle = language === "English" ? page.title : page.marathiTitle;
  const sessionTitle =
    language === "English" ? page.sessionTitle : page.marathiSessionTitle;
  const pageDescription = [
    `${studentName}`,
    `${student?.currentClass || "Class 2"}${student?.division ? ` · ${student.division}` : ""}`,
    academicYear,
  ].filter(Boolean).join(" · ");

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-class2-page">
      <section className="hpc-selection-toolbar">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft /> Back to Student Profile
        </button>
      </section>
      <header className="hpc-class2-header">
        <span className="hpc-kicker">
          {language === "English" ? "CLASS 2 · HOLISTIC PROGRESS CARD" : "इयत्ता २ · विद्यार्थी सर्वांगीण प्रगती पत्रक"}
        </span>
        <h1>{pageTitle}</h1>
        {sessionTitle ? <p>{sessionTitle}</p> : null}
        <p>{pageDescription}</p>
        <span className={`hpc-class2-status hpc-class2-status-${pageStatus.toLowerCase().replaceAll(" ", "-")}`}>
          {pageStatus}
        </span>
      </header>

      {errorMessage ? <p className="hpc-class2-error" role="alert">{errorMessage}</p> : null}
      {notice ? <p className="hpc-class2-notice" role="status">{notice}</p> : null}

      {page.type === "introduction" ? renderIntroduction() : null}
      {page.type === "generalInformation" ? renderGeneralInformation() : null}
      {page.type === "surroundings" ? renderSurroundings() : null}
      {page.type === "assessment" ? renderAssessment() : null}
      {page.type === "summary" ? renderSummary() : null}
      {page.type === "feedback" ? renderFeedback() : null}
      {page.type === "records" ? renderRecords() : null}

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
      <nav className="hpc-class2-page-nav" aria-label="Class 2 page navigation">
        <button
          type="button"
          className="hpc-back-button"
          onClick={() => navigateToPage(pageIndex - 1)}
          disabled={pageIndex <= 0}
        >
          <ChevronLeft /> Previous page
        </button>
        <span>Page {pageIndex + 1} of {HPC_CLASS2_PAGE_DEFINITIONS.length}</span>
        <button
          type="button"
          className="hpc-back-button"
          onClick={() => navigateToPage(pageIndex + 1)}
          disabled={pageIndex >= HPC_CLASS2_PAGE_DEFINITIONS.length - 1}
        >
          Next page <ChevronRight />
        </button>
      </nav>
    </main>
  );
};

export default HpcClass2Page;
