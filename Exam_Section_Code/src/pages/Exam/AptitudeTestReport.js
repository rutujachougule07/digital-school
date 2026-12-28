import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Radar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  Tooltip,
} from "chart.js";
import {
  FaAward,
  FaBookOpen,
  FaBriefcase,
  FaDownload,
  FaFileAlt,
  FaGraduationCap,
  FaPrint,
  FaRegLightbulb,
  FaStar,
  FaUserGraduate,
} from "react-icons/fa";
import {
  DEFAULT_DIVISIONS,
  fetchStudentsByClassDivision,
  formatStudentName,
  getClassDivData,
  getDivisionOptions,
} from "../Attendance/attendanceService";
import {
  APTITUDE_CATEGORIES,
  buildAptitudeInsights,
  calculateAptitudeAssessment,
  getCategoryMaximums,
  isCategoryScoredTest,
} from "./aptitudeAssessment";
import {
  getAptitudeReports,
  getAptitudeTests,
  saveAptitudeReport,
} from "./aptitudeStorage";
import { downloadAptitudeStudentReportPdf } from "./examPrint";
import "./AptitudeTestReport.css";

ChartJS.register(
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  Tooltip
);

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
  formatStudentName(student) ||
  student.fullName ||
  student.name ||
  student.studentName ||
  "Unnamed student";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";

const firstTextValue = (...values) =>
  values.find((value) => typeof value === "string" && value.trim())?.trim() || "";

const getAge = (birthDate) => {
  if (!birthDate) return "";
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  const date = dateParts
    ? new Date(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3]))
    : new Date(birthDate);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const beforeBirthday =
    today.getMonth() < date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 ? age : "";
};

const formatDate = (dateValue) => {
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : date.toLocaleDateString();
};

const createReportId = () => {
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `CAREER-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${suffix}`;
};

const AptitudeTestReport = () => {
  const language = localStorage.getItem("language") || "English";
  const label = useCallback(
    (english, marathi) => (language === "English" ? english : marathi),
    [language]
  );
  const udiseNumber = localStorage.getItem("udiseNumber");
  const classData = useMemo(() => getClassDivData(), []);
  const chartRef = useRef(null);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [students, setStudents] = useState([]);
  const [selectedStudentKey, setSelectedStudentKey] = useState("");
  const [tests, setTests] = useState([]);
  const [selectedTestName, setSelectedTestName] = useState("");
  const [categoryMarks, setCategoryMarks] = useState({});
  const [overallMarks, setOverallMarks] = useState("");
  const [teacherNotes, setTeacherNotes] = useState("");
  const [reports, setReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const divisions = getDivisionOptions(
    selectedClass,
    classData.divisions,
    DEFAULT_DIVISIONS
  );
  const selectedTest = tests.find((test) => test.testName === selectedTestName) || null;
  const selectedTotalMarks = Number(
    selectedTest?.totalMarks ||
      (selectedTest?.questions || []).reduce(
        (total, question) => total + (Number(question.marks) || 0),
        0
      )
  );
  const selectedStudent =
    students.find((student) => getStudentKey(student) === selectedStudentKey) || null;
  const categoryScored = isCategoryScoredTest(selectedTest);
  const categoryMaximums = getCategoryMaximums(selectedTest);
  const assessedCategories = categoryScored
    ? APTITUDE_CATEGORIES.filter((category) => categoryMaximums[category.id] > 0)
    : [];
  const previewAssessment = activeReport?.assessment;

  useEffect(() => {
    if (!selectedClass || !selectedDivision) {
      setTests([]);
      setSelectedTestName("");
      return;
    }

    try {
      const availableTests = getAptitudeTests(udiseNumber)
        .filter(
          (test) =>
            (test.className === "All Classes" || test.className === selectedClass) &&
            (test.division === "All Divisions" || test.division === selectedDivision)
        )
        .sort(
          (a, b) => new Date(b.updatedAt || b.createdAt || 0) -
            new Date(a.updatedAt || a.createdAt || 0)
        );
      setTests(availableTests);
      setSelectedTestName(availableTests[0]?.testName || "");
      setErrorMessage("");
    } catch (error) {
      console.error("Unable to load aptitude tests for the report:", error);
      setTests([]);
      setSelectedTestName("");
      setErrorMessage(label(
        "Saved aptitude tests could not be read from this browser.",
        "या ब्राउझरमधील जतन केलेल्या क्षमता चाचण्या वाचता आल्या नाहीत."
      ));
    }
  }, [label, selectedClass, selectedDivision, udiseNumber]);

  useEffect(() => {
    if (!selectedClass || !selectedDivision) {
      setStudents([]);
      setSelectedStudentKey("");
      return undefined;
    }

    let cancelled = false;
    setStudents([]);
    setSelectedStudentKey("");
    setIsLoadingStudents(true);
    fetchStudentsByClassDivision(selectedClass, selectedDivision)
      .then((records) => {
        if (!cancelled) {
          setStudents(records);
          setIsLoadingStudents(false);
        }
      })
      .catch((error) => {
        console.error("Unable to load students for aptitude reports:", error);
        if (!cancelled) {
          setStudents([]);
          setIsLoadingStudents(false);
          setErrorMessage(label(
            "Student records could not be loaded from this device.",
            "या उपकरणावरील विद्यार्थी नोंदी लोड करता आल्या नाहीत."
          ));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [label, selectedClass, selectedDivision]);

  useEffect(() => {
    setCategoryMarks({});
    setOverallMarks("");
    setTeacherNotes("");
    setActiveReport(null);
  }, [selectedTestName, selectedStudentKey]);

  useEffect(() => {
    if (!selectedStudent || !selectedClass || !selectedDivision) {
      setReports([]);
      return;
    }

    try {
      const studentKey = getStudentKey(selectedStudent);
      const savedReports = getAptitudeReports(udiseNumber)
        .filter(
          (report) =>
            report.studentKey === studentKey &&
            report.className === selectedClass &&
            report.division === selectedDivision
        )
        .sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt));
      setReports(savedReports);
    } catch (error) {
      console.error("Unable to load previous aptitude reports:", error);
      setReports([]);
      setErrorMessage(label(
        "Previous aptitude reports could not be read from this browser.",
        "या ब्राउझरमधील मागील क्षमता अहवाल वाचता आले नाहीत."
      ));
    }
  }, [label, selectedStudent, selectedClass, selectedDivision, udiseNumber]);

  const resetReportState = () => {
    setActiveReport(null);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleClassChange = (event) => {
    setSelectedClass(event.target.value);
    setSelectedDivision("");
    setStudents([]);
    setSelectedStudentKey("");
    setCategoryMarks({});
    setOverallMarks("");
    setTeacherNotes("");
    setReports([]);
    resetReportState();
  };

  const handleDivisionChange = (event) => {
    setSelectedDivision(event.target.value);
    setSelectedStudentKey("");
    setCategoryMarks({});
    setOverallMarks("");
    setTeacherNotes("");
    setReports([]);
    resetReportState();
  };

  const handleGenerateReport = () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!selectedStudent || !selectedTest) {
      setErrorMessage(label(
        "Select a student and a saved aptitude test first.",
        "प्रथम विद्यार्थी आणि जतन केलेली क्षमता चाचणी निवडा."
      ));
      return;
    }

    try {
      const assessment = calculateAptitudeAssessment({
        test: selectedTest,
        categoryMarks,
        overallMarks,
      });
      const generatedAt = new Date().toISOString();
      const birthDate = firstTextValue(
        selectedStudent.dob,
        selectedStudent.dateOfBirth,
        selectedStudent.DOB
      );
      const studentName = getStudentName(selectedStudent);
      const insights = buildAptitudeInsights(assessment.categoryScores);
      const report = {
        reportId: createReportId(),
        generatedAt,
        studentKey: getStudentKey(selectedStudent),
        studentName,
        rollNumber: getRollNumber(selectedStudent),
        className: selectedClass,
        division: selectedDivision,
        schoolName: localStorage.getItem("schoolName") || "Digital School",
        student: {
          id: firstTextValue(
            selectedStudent.studentId,
            selectedStudent.admissionNo,
            selectedStudent.serialNo,
            selectedStudent.registerNo,
            selectedStudent.srNo,
            selectedStudent.id
          ),
          age: getAge(birthDate),
          qualification: firstTextValue(
            selectedStudent.qualification,
            selectedStudent.education,
            selectedStudent.currentClass
          ),
          collegeName: firstTextValue(
            selectedStudent.collegeName,
            selectedStudent.college
          ),
          photoUrl: firstTextValue(
            selectedStudent.stdPhoto,
            selectedStudent.photoUrl,
            selectedStudent.photo
          ),
        },
        testName: selectedTest.testName,
        testDate: selectedTest.examDate || "",
        completedAt: generatedAt,
        assessment,
        insights,
        teacherNotes: teacherNotes.trim(),
      };

      saveAptitudeReport(udiseNumber, report);
      setActiveReport(report);
      setReports((current) =>
        [report, ...current.filter((saved) => saved.reportId !== report.reportId)]
          .sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt))
      );
      setSuccessMessage(label(
        "Career aptitude assessment report generated and saved.",
        "करिअर क्षमता मूल्यांकन अहवाल तयार करून जतन केला."
      ));
    } catch (error) {
      setErrorMessage(error.message || label(
        "The assessment report could not be generated.",
        "मूल्यांकन अहवाल तयार करता आला नाही."
      ));
    }
  };

  const handleHistoryChange = (event) => {
    const report =
      reports.find((item) => item.reportId === event.target.value) || null;
    setActiveReport(report);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleDownloadPdf = () => {
    if (!activeReport) return;
    try {
      const chartImage = chartRef.current?.toBase64Image?.() || "";
      downloadAptitudeStudentReportPdf(activeReport, chartImage);
      setErrorMessage("");
    } catch (error) {
      console.error("Unable to download career aptitude report:", error);
      setErrorMessage(label(
        "The report PDF could not be downloaded.",
        "अहवालाची PDF डाउनलोड करता आली नाही."
      ));
    }
  };

  const radarData = useMemo(() => ({
    labels: APTITUDE_CATEGORIES.map((category) => category.name),
    datasets: [
      {
        label: "Assessment score (%)",
        data: (previewAssessment?.categoryScores || []).map((score) =>
          score.percentage === null ? null : score.percentage
        ),
        backgroundColor: "rgba(36, 105, 190, 0.18)",
        borderColor: "#245fba",
        borderWidth: 2,
        pointBackgroundColor: "#154a91",
        pointRadius: 3,
      },
    ],
  }), [previewAssessment]);
  const radarOptions = useMemo(() => ({
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) =>
            context.raw === null ? "Not assessed" : `${context.raw}%`,
        },
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        min: 0,
        max: 100,
        ticks: { stepSize: 20, backdropColor: "transparent" },
        grid: { color: "#dce6f3" },
        angleLines: { color: "#dce6f3" },
        pointLabels: {
          color: "#263f5b",
          font: { size: 10, weight: "600" },
        },
      },
    },
  }), []);

  return (
    <main className="main-content-of-page aptitude-report-page">
      <header className="aptitude-report-page-header">
        <div>
          <span className="aptitude-report-eyebrow">
            {label("STUDENT CAREER GUIDANCE", "विद्यार्थी करिअर मार्गदर्शन")}
          </span>
          <h1>{label("Career Aptitude Assessment Report", "करिअर क्षमता मूल्यांकन अहवाल")}</h1>
          <p>{label("Create a meaningful report from the student's marked assessment.", "विद्यार्थ्याच्या मूल्यांकन गुणांवर आधारित अहवाल तयार करा.")}</p>
        </div>
        <div className="aptitude-report-page-icon" aria-hidden="true">
          <FaGraduationCap />
        </div>
      </header>

      <section className="aptitude-builder-card">
        <div className="aptitude-section-heading">
          <div>
            <span className="aptitude-section-kicker">ASSESSMENT SETUP</span>
            <h2>{label("Student and assessment", "विद्यार्थी आणि मूल्यांकन")}</h2>
          </div>
          <span className="aptitude-step-badge"><FaUserGraduate /> 01</span>
        </div>

        <div className="aptitude-builder-grid">
          <Field label={label("Class", "वर्ग")}>
            <select value={selectedClass} onChange={handleClassChange}>
              <option value="">{label("Select class", "वर्ग निवडा")}</option>
              {classData.classes.map((className) => (
                <option key={className} value={className}>{className}</option>
              ))}
            </select>
          </Field>
          <Field label={label("Division", "तुकडी")}>
            <select
              value={selectedDivision}
              onChange={handleDivisionChange}
              disabled={!selectedClass}
            >
              <option value="">{label("Select division", "तुकडी निवडा")}</option>
              {divisions.map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
          </Field>
          <Field label={label("Student", "विद्यार्थी")}>
            <select
              value={selectedStudentKey}
              onChange={(event) => {
                setSelectedStudentKey(event.target.value);
                resetReportState();
              }}
              disabled={!selectedDivision || isLoadingStudents}
            >
              <option value="">{label("Select student", "विद्यार्थी निवडा")}</option>
              {students.map((student) => (
                <option key={getStudentKey(student)} value={getStudentKey(student)}>
                  {getRollNumber(student)} — {getStudentName(student)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={label("Aptitude test", "क्षमता चाचणी")}>
            <select
              value={selectedTestName}
              onChange={(event) => {
                setSelectedTestName(event.target.value);
                resetReportState();
              }}
              disabled={!selectedDivision || tests.length === 0}
            >
              <option value="">{label("Select test", "चाचणी निवडा")}</option>
              {tests.map((test) => (
                <option key={test.testName} value={test.testName}>
                  {test.testName}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {isLoadingStudents && <p className="aptitude-inline-message">{label("Loading student records...", "विद्यार्थी नोंदी लोड होत आहेत...")}</p>}
        {selectedDivision && !isLoadingStudents && students.length === 0 && (
          <p className="aptitude-inline-message">{label("No students were found in this class and division on this device.", "या उपकरणावर या वर्ग आणि तुकडीचे विद्यार्थी आढळले नाहीत.")}</p>
        )}
        {selectedDivision && tests.length === 0 && (
          <p className="aptitude-inline-message">{label("No saved aptitude tests match this class and division. Create and save a test first.", "या वर्ग आणि तुकडीसाठी जतन केलेली क्षमता चाचणी नाही. प्रथम चाचणी तयार करून जतन करा.")}</p>
        )}
        {selectedTest && (
          <div className="aptitude-test-summary">
            <span><strong>{label("Test", "चाचणी")}:</strong> {selectedTest.testName}</span>
            <span><strong>{label("Maximum score", "कमाल गुण")}:</strong> {selectedTotalMarks}</span>
            <span>
              <strong>{label("Scoring detail", "गुणांकन")}:</strong>{" "}
              {categoryScored
                ? label("Category scores from teacher-marked answers", "शिक्षकांनी तपासलेल्या उत्तरांनुसार प्रकारनिहाय गुण")
                : label("Overall score only (legacy test without category tags)", "फक्त एकूण गुण (जुन्या चाचणीत प्रकारनिहाय माहिती नाही)")}
            </span>
          </div>
        )}

        {selectedTest && selectedStudent && (
          <div className="aptitude-score-entry">
            <div className="aptitude-section-heading aptitude-section-heading-compact">
              <div>
                <span className="aptitude-section-kicker">MARKED ASSESSMENT</span>
                <h3>{label("Enter marks from the completed paper test", "पूर्ण झालेल्या चाचणीचे गुण भरा")}</h3>
              </div>
            </div>
            {categoryScored ? (
              <>
                <p className="aptitude-help-text">
                  {label("Enter the student's achieved marks for each assessed area. Maximum marks are calculated from the tagged test questions.", "प्रत्येक तपासलेल्या प्रकारातील विद्यार्थ्याचे मिळालेले गुण भरा. कमाल गुण चाचणीतील प्रकार टॅग केलेल्या प्रश्नांवरून मोजले जातात.")}
                </p>
                <div className="aptitude-score-entry-grid">
                  {assessedCategories.map((category) => (
                    <Field
                      key={category.id}
                      label={`${category.name} (max ${categoryMaximums[category.id]})`}
                    >
                      <input
                        type="number"
                        min="0"
                        max={categoryMaximums[category.id]}
                        step="0.5"
                        value={categoryMarks[category.id] ?? ""}
                        onChange={(event) => {
                          setCategoryMarks((current) => ({
                            ...current,
                            [category.id]: event.target.value,
                          }));
                          resetReportState();
                        }}
                      />
                    </Field>
                  ))}
                </div>
              </>
            ) : (
              <div className="aptitude-score-entry-grid aptitude-score-entry-legacy">
                <Field label={`${label("Marks achieved", "मिळालेले गुण")} (max ${selectedTotalMarks})`}>
                  <input
                    type="number"
                    min="0"
                    max={selectedTotalMarks}
                    step="0.5"
                    value={overallMarks}
                    onChange={(event) => {
                      setOverallMarks(event.target.value);
                      resetReportState();
                    }}
                  />
                </Field>
                <p className="aptitude-help-text">
                  {label("This older test has no aptitude-category tags. Its report will show the verified overall score only; category insights will not be inferred.", "या जुन्या चाचणीत क्षमता प्रकार टॅग नाहीत. अहवालात फक्त पडताळलेले एकूण गुण दाखवले जातील; प्रकारनिहाय निष्कर्ष गृहीत धरले जाणार नाहीत.")}
                </p>
              </div>
            )}
            <Field label={label("Teacher guidance / notes (optional)", "शिक्षकांचे मार्गदर्शन / नोंदी (पर्यायी)")}>
              <textarea
                rows="3"
                value={teacherNotes}
                onChange={(event) => {
                  setTeacherNotes(event.target.value);
                  resetReportState();
                }}
              />
            </Field>
            <div className="aptitude-report-form-actions">
              <button
                type="button"
                className="aptitude-primary-button"
                onClick={handleGenerateReport}
              >
                <FaFileAlt /> {label("Generate and save report", "अहवाल तयार करून जतन करा")}
              </button>
            </div>
          </div>
        )}

        {selectedStudent && reports.length > 0 && (
          <div className="aptitude-history-select">
            <Field label={label("Previous assessment reports", "मागील मूल्यांकन अहवाल")}>
              <select value={activeReport?.reportId || ""} onChange={handleHistoryChange}>
                <option value="">{label("Choose a saved report to view", "पाहण्यासाठी जतन केलेला अहवाल निवडा")}</option>
                {reports.map((report) => (
                  <option key={report.reportId} value={report.reportId}>
                    {report.testName} · {formatDate(report.generatedAt)} · {report.reportId}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}

        {errorMessage && <p className="aptitude-alert aptitude-alert-error" role="alert">{errorMessage}</p>}
        {successMessage && <p className="aptitude-alert aptitude-alert-success" role="status">{successMessage}</p>}
      </section>

      {activeReport && (
        <section
          id="career-report-print-root"
          className="career-report-document"
          aria-label="Career aptitude assessment report"
        >
          <div className="career-report-actions">
            <span>{label("Saved report", "जतन केलेला अहवाल")} · {activeReport.reportId}</span>
            <div>
              <button type="button" className="aptitude-secondary-button" onClick={handleDownloadPdf}>
                <FaDownload /> {label("Download PDF", "PDF डाउनलोड")}
              </button>
              <button type="button" className="aptitude-secondary-button" onClick={() => window.print()}>
                <FaPrint /> {label("Print report", "अहवाल प्रिंट")}
              </button>
            </div>
          </div>

          <ReportHeader report={activeReport} />
          <section className="career-report-card career-student-card">
            <SectionTitle icon={<FaUserGraduate />} eyebrow="STUDENT PROFILE" title="Student information" />
            <div className="career-student-profile">
              {activeReport.student.photoUrl ? (
                <img
                  className="career-student-photo"
                  src={activeReport.student.photoUrl}
                  alt={`${activeReport.studentName} profile`}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="career-student-photo-placeholder" aria-hidden="true">
                  <FaUserGraduate />
                </div>
              )}
              <div className="career-student-details">
                <InfoItem label="Student name" value={activeReport.studentName} />
                <InfoItem label="Student ID" value={activeReport.student.id || "Not recorded"} />
                <InfoItem label="Age" value={activeReport.student.age ? `${activeReport.student.age} years` : "Not recorded"} />
                <InfoItem label="Education / qualification" value={activeReport.student.qualification || "Not recorded"} />
                <InfoItem label="College name" value={activeReport.student.collegeName || "Not recorded"} />
                <InfoItem label="Class and division" value={`${activeReport.className} - ${activeReport.division}`} />
                <InfoItem label="Test name" value={activeReport.testName} />
                <InfoItem label="Test completion date" value={formatDate(activeReport.completedAt)} />
              </div>
            </div>
          </section>

          <section className="career-overview-grid">
            <div className="career-report-card career-overall-card">
              <SectionTitle icon={<FaAward />} eyebrow="OVERALL PERFORMANCE" title="Your assessment snapshot" />
              <div className="career-overall-content">
                <ScoreRing percentage={activeReport.assessment.percentage} />
                <div>
                  <div className="career-overall-score">
                    {activeReport.assessment.obtainedMarks} <span>/ {activeReport.assessment.maximumMarks}</span>
                  </div>
                  <p className="career-performance-level">{activeReport.assessment.performanceLevel}</p>
                  <p className="career-muted-text">Assessment date: {formatDate(activeReport.generatedAt)}</p>
                </div>
              </div>
              <p className="career-overall-summary">
                {getOverallSummary(activeReport)}
              </p>
              <p className="career-method-note">
                Performance bands: Excellent 85%+, Very Good 70%+, Good 55%+, Average 40%+, below 40% Needs Improvement.
              </p>
            </div>
            <div className="career-report-card career-radar-card">
              <SectionTitle icon={<FaStar />} eyebrow="SKILLS OVERVIEW" title="Aptitude profile" />
              {activeReport.assessment.categoryScored ? (
                <div className="career-radar-chart">
                  <Radar ref={chartRef} data={radarData} options={radarOptions} />
                </div>
              ) : (
                <EmptyAssessment message="This test did not measure aptitude categories, so no category chart is available." />
              )}
            </div>
          </section>

          <section className="career-report-card">
            <SectionTitle icon={<FaRegLightbulb />} eyebrow="CATEGORY SCORES" title="Aptitude assessment scores" />
            {activeReport.assessment.categoryScored ? (
              <div className="career-category-list">
                {activeReport.assessment.categoryScores.map((score) => (
                  <CategoryScore key={score.id} score={score} />
                ))}
              </div>
            ) : (
              <EmptyAssessment message="Category-level marks were not recorded for this test. Only the overall score is shown." />
            )}
          </section>

          <section className="career-overview-grid career-guidance-grid">
            <div className="career-report-card">
              <SectionTitle icon={<FaBriefcase />} eyebrow="CAREER EXPLORATION" title="Suggested career options" />
              <p className="career-method-note">
                Suggestions are triggered by a measured score of at least 70% in a related area. Match percentages average only the related areas assessed by this test.
              </p>
              {activeReport.insights.recommendations.length ? (
                <div className="career-recommendation-list">
                  {activeReport.insights.recommendations.map((career) => (
                    <article className="career-recommendation" key={career.title}>
                      <div className="career-recommendation-heading">
                        <h3>{career.title}</h3>
                        <span>{career.matchPercentage}% score across related areas</span>
                      </div>
                      <p>{career.explanation}</p>
                      <p><strong>Related strengths:</strong> {career.matchingAreas.join(", ")}</p>
                      <p><strong>Skills to explore:</strong> {career.skills.join(", ")}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyAssessment message="No career options are suggested yet. A measured strength of 70% or higher in a related aptitude area is needed to show a rule-based suggestion." />
              )}
            </div>
            <div className="career-report-card">
              <SectionTitle icon={<FaBookOpen />} eyebrow="INTEREST PROFILE" title="Career interest areas" />
              <EmptyAssessment message="Career interests were not collected in this aptitude test. Discuss the student's interests separately; this report does not infer preferences from aptitude scores." />
            </div>
          </section>

          <section className="career-overview-grid career-guidance-grid">
            <div className="career-report-card">
              <SectionTitle icon={<FaStar />} eyebrow="WHAT WENT WELL" title="Strengths identified" />
              {activeReport.insights.strengths.length ? (
                <ul className="career-insight-list">
                  {activeReport.insights.strengths.map((strength) => (
                    <li key={strength.category}><span className="career-insight-check">+</span>{strength.message}</li>
                  ))}
                </ul>
              ) : (
                <EmptyAssessment message="No category has reached the strong-performance threshold in this assessment yet." />
              )}
            </div>
            <div className="career-report-card">
              <SectionTitle icon={<FaRegLightbulb />} eyebrow="NEXT LEARNING STEPS" title="Areas to develop" />
              {activeReport.insights.improvementAreas.length ? (
                <ul className="career-insight-list career-improvement-list">
                  {activeReport.insights.improvementAreas.map((area) => (
                    <li key={area.category}>
                      <span className="career-insight-dot">{area.percentage}%</span>
                      <span><strong>{area.category}:</strong> {area.message}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyAssessment message="No assessed category is currently below the development threshold." />
              )}
            </div>
          </section>

          <section className="career-report-card career-final-guidance">
            <SectionTitle icon={<FaGraduationCap />} eyebrow="FINAL ASSESSMENT" title="Your career guidance summary" />
            <p>{getOverallSummary(activeReport)}</p>
            <div className="career-final-columns">
              <div>
                <h3>Top aptitude strengths</h3>
                <p>{activeReport.insights.strengths.length
                  ? activeReport.insights.strengths.map((item) => item.category).join(" · ")
                  : "More category scores are needed to identify measured strengths."}</p>
              </div>
              <div>
                <h3>Career domains to explore</h3>
                <p>{activeReport.insights.recommendations.length
                  ? activeReport.insights.recommendations.map((item) => item.title).join(" · ")
                  : "Explore a broader range of subjects and activities with a teacher or counsellor."}</p>
              </div>
              <div>
                <h3>Suggested next steps</h3>
                <p>{activeReport.insights.improvementAreas[0]?.message ||
                  "Try practical projects in an area of interest and discuss the experience with a teacher or career counsellor."}</p>
              </div>
            </div>
            {activeReport.teacherNotes && (
              <div className="career-teacher-notes">
                <h3>Teacher guidance</h3>
                <p>{activeReport.teacherNotes}</p>
              </div>
            )}
          </section>
          <footer className="career-report-footer">
            <span>Report ID: {activeReport.reportId}</span>
            <span>
              This assessment supports exploration and discussion. It does not determine a student's career or replace professional counselling.
            </span>
          </footer>
        </section>
      )}
    </main>
  );
};

const Field = ({ label, children }) => (
  <label className="aptitude-field">
    <span>{label}</span>
    {children}
  </label>
);

const SectionTitle = ({ icon, eyebrow, title }) => (
  <div className="career-section-title">
    <span className="career-section-icon">{icon}</span>
    <div>
      <span>{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  </div>
);

const InfoItem = ({ label, value }) => (
  <div className="career-info-item">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

const ScoreRing = ({ percentage }) => (
  <div
    className="career-score-ring"
    style={{ "--score-angle": `${Math.min(100, Math.max(0, percentage)) * 3.6}deg` }}
    role="img"
    aria-label={`Overall aptitude score ${percentage}%`}
  >
    <div>
      <strong>{percentage}%</strong>
      <span>Overall</span>
    </div>
  </div>
);

const CategoryScore = ({ score }) => {
  const isAssessed = score.percentage !== null;
  return (
    <div className={`career-category-score${isAssessed ? "" : " is-unassessed"}`}>
      <div className="career-category-heading">
        <strong>{score.name}</strong>
        <span>{isAssessed ? `${score.obtainedMarks} / ${score.maximumMarks}` : "Not assessed"}</span>
      </div>
      <div className="career-progress-track" aria-hidden="true">
        {isAssessed && (
          <span style={{ width: `${score.percentage}%` }} />
        )}
      </div>
      <div className="career-category-meta">
        <span>{isAssessed ? `${score.percentage}%` : "—"}</span>
        <span>{score.performanceLevel}</span>
      </div>
    </div>
  );
};

const EmptyAssessment = ({ message }) => (
  <p className="career-empty-assessment">{message}</p>
);

const ReportHeader = ({ report }) => (
  <header className="career-report-header">
    <div className="career-report-brand">
      <div className="career-brand-mark" aria-hidden="true"><FaGraduationCap /></div>
      <div>
        <strong>CAREER GUIDANCE</strong>
        <span>STUDENT DEVELOPMENT</span>
      </div>
    </div>
    <div className="career-report-title">
      <h1>Career Aptitude Assessment Report</h1>
      <p>Know Your Strengths. Choose Your Future.</p>
    </div>
    <div className="career-report-meta">
      <span><strong>Assessment date</strong>{formatDate(report.generatedAt)}</span>
      <span><strong>Report ID</strong>{report.reportId}</span>
    </div>
  </header>
);

const getOverallSummary = (report) => {
  const { percentage, performanceLevel } = report.assessment;
  const strongAreas = report.insights.strengths.map((item) => item.category);
  if (strongAreas.length) {
    return `The student achieved ${percentage}% overall, classified as ${performanceLevel}. The strongest measured areas are ${strongAreas.join(", ")}. Use these results to explore related learning activities and career options while also considering the student's interests and goals.`;
  }
  if (!report.assessment.categoryScored) {
    return `The student achieved ${percentage}% overall, classified as ${performanceLevel}. This test did not include category-level scoring, so a specific aptitude profile cannot be determined from the available result.`;
  }
  return `The student achieved ${percentage}% overall, classified as ${performanceLevel}. Continue exploring different subjects and activities; no category reached the strong-performance threshold in this assessment.`;
};

export default AptitudeTestReport;
