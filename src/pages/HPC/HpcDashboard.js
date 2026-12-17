import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Class,
  ErrorOutline,
  Groups,
  MenuBook,
  PlayLesson,
  Schedule,
  School,
  TrendingUp,
} from "@mui/icons-material";
import {
  getClassDivData,
} from "../Attendance/attendanceService";
import {
  EDUCATIONAL_STAGES,
  fetchHpcSettingsAndStudents,
  filterStudentsByAcademicYear,
  getCurrentAcademicYear,
  getHpcRecordsRequiringClassVerification,
  getHpcStatus,
  getHpcStudentIdentityKey,
  normalizeClassName,
  getUnambiguousHpcRecords,
} from "./hpcService";
import "./HpcDashboard.css";

const getStudentKey = (student) =>
  String(
    student.id ||
      student.registerNo ||
      student.srNo ||
      student.serialNo ||
      student.rollNo ||
      ""
  );

const getConfiguredClasses = (classData) => {
  const seen = new Map();
  classData.classes.forEach((className) => {
    const number = normalizeClassName(className);
    if (number && !seen.has(number)) seen.set(number, className);
  });
  for (let number = 1; number <= 10; number += 1) {
    if (!seen.has(number)) {
      seen.set(number, number <= 5 ? `Class ${["I", "II", "III", "IV", "V"][number - 1]}` : `Class ${["VI", "VII", "VIII", "IX", "X"][number - 6]}`);
    }
  }
  return seen;
};

const HpcDashboard = ({ user }) => {
  const navigate = useNavigate();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const [academicYear, setAcademicYear] = useState("");
  const [academicYears, setAcademicYears] = useState([]);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [recordsRequiringVerification, setRecordsRequiringVerification] =
    useState([]);
  const [selectedStageId, setSelectedStageId] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const classData = useMemo(() => getClassDivData(), []);
  const configuredClasses = useMemo(
    () => getConfiguredClasses(classData),
    [classData]
  );

  const isAdmin =
    user?.status === "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  useEffect(() => {
    let cancelled = false;
    const loadDashboard = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const { students: allStudents, defaultSettings } =
          await fetchHpcSettingsAndStudents();

        if (cancelled) return;
        setStudents(allStudents);

        const studentYears = allStudents
          .map((student) => String(student.educationalYear || student.year || "").trim())
          .filter(Boolean);
        const currentYear = getCurrentAcademicYear();
        const currentStart = Number(currentYear.slice(0, 4));
        const generatedYears = [];
        for (let start = currentStart - 2; start <= currentStart + 2; start += 1) {
          generatedYears.push(`${start}-${start + 1}`);
        }

        const yearSet = new Set([
          defaultSettings.defaultYear,
          ...studentYears,
          ...generatedYears,
          currentYear,
        ].filter(Boolean));
        const orderedYears = Array.from(yearSet).sort(
          (a, b) => Number(String(b).slice(0, 4)) - Number(String(a).slice(0, 4))
        );
        setAcademicYears(orderedYears);
        setAcademicYear(defaultSettings.defaultYear || currentYear);
      } catch (error) {
        console.error("Unable to load HPC dashboard data:", error);
        if (!cancelled) {
          setStudents([]);
          setAcademicYears([getCurrentAcademicYear()]);
          setAcademicYear(getCurrentAcademicYear());
          setErrorMessage(
            language === "English"
              ? "HPC dashboard data could not be loaded."
              : "समग्र प्रगतिपत्रकाचा डेटा लोड करता आला नाही."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [language]);

  useEffect(() => {
    if (!academicYear) {
      setRecords([]);
      setRecordsRequiringVerification([]);
      return;
    }
    try {
      setRecords(getUnambiguousHpcRecords(udiseNumber, academicYear));
      setRecordsRequiringVerification(
        getHpcRecordsRequiringClassVerification(udiseNumber, academicYear)
      );
    } catch (error) {
      console.error("Unable to load HPC assessment records:", error);
      setRecords([]);
      setRecordsRequiringVerification([]);
      setErrorMessage(
        language === "English"
          ? "Saved HPC records could not be read."
          : "जतन केलेल्या HPC नोंदी वाचता आल्या नाहीत."
      );
    }
  }, [academicYear, language, udiseNumber]);

  const yearStudents = useMemo(
    () => filterStudentsByAcademicYear(students, academicYear),
    [academicYear, students]
  );

  const completedKeys = useMemo(
    () =>
      new Set(
        records
          .filter((record) => getHpcStatus(record) === "Completed")
          .map((record) => getHpcStudentIdentityKey(record))
          .filter(Boolean)
      ),
    [records]
  );

  const classCounts = useMemo(() => {
    const counts = {};
    yearStudents.forEach((student) => {
      const number = normalizeClassName(student.currentClass);
      if (number) counts[number] = (counts[number] || 0) + 1;
    });
    return counts;
  }, [yearStudents]);

  const stageData = useMemo(
    () =>
      EDUCATIONAL_STAGES.map((stage) => ({
        ...stage,
        studentCount: stage.classes.reduce(
          (total, number) => total + (classCounts[number] || 0),
          0
        ),
      })),
    [classCounts]
  );

  const selectedStage =
    stageData.find((stage) => stage.id === selectedStageId) || null;

  const selectedStageClasses = useMemo(() => {
    if (!selectedStage) return [];
    return selectedStage.classes
      .map((number) => ({
        number,
        name: configuredClasses.get(number) || `Class ${number}`,
        studentCount: classCounts[number] || 0,
        completedCount: yearStudents.reduce((total, student) => {
          if (normalizeClassName(student.currentClass) !== number) return total;
          return total +
            (completedKeys.has(
              getHpcStudentIdentityKey(number, getStudentKey(student))
            )
              ? 1
              : 0);
        }, 0),
      }))
      .filter((item) => item.studentCount > 0);
  }, [
    classCounts,
    completedKeys,
    configuredClasses,
    selectedStage,
    yearStudents,
  ]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <ErrorOutline />
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
          <p>
            {language === "English"
              ? "This account does not have permission to view the Holistic Progress Card dashboard."
              : "या खात्याला समग्र प्रगतिपत्रक डॅशबोर्ड पाहण्याची परवानगी नाही."}
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <header className="hpc-dashboard-header hpc-dashboard-hero">
        <div className="hpc-header-copy">
          <span className="hpc-kicker">
            {language === "English" ? "STUDENT DEVELOPMENT" : "विद्यार्थी विकास"}
          </span>
          <h1>{language === "English" ? "समग्र प्रगतिपत्रक (HPC)" : "समग्र प्रगतिपत्रक (HPC)"}</h1>
          <p>{language === "English" ? "Holistic Progress Card" : "Holistic Progress Card"}</p>
        </div>
        <div className="hpc-header-actions">
          <div className="hpc-academic-filter hpc-academic-filter-hero">
            <label htmlFor="hpc-academic-year">
              {language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}
            </label>
            <select
              id="hpc-academic-year"
              value={academicYear}
              onChange={(event) => {
                setAcademicYear(event.target.value);
                setSelectedStageId("");
              }}
              disabled={loading || academicYears.length === 0}
            >
              {academicYears.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div className="hpc-header-icon" aria-hidden="true">
            <School />
          </div>
        </div>
      </header>

      {loading ? (
        <section className="hpc-loading" role="status">
          <Schedule />
          <span>{language === "English" ? "Loading HPC dashboard..." : "HPC डॅशबोर्ड लोड होत आहे..."}</span>
        </section>
      ) : (
        <>
          {errorMessage && (
            <p className="hpc-error" role="alert">{errorMessage}</p>
          )}
          {recordsRequiringVerification.length > 0 && (
            <details className="hpc-empty-state-inline">
              <summary role="status">
                {language === "English"
                  ? `${recordsRequiringVerification.length} saved HPC record${recordsRequiringVerification.length === 1 ? "" : "s"} ${recordsRequiringVerification.length === 1 ? "needs" : "need"} manual verification. They have been preserved and are excluded from class-specific results.`
                  : `${recordsRequiringVerification.length} HPC नोंदींची हाताने पडताळणी आवश्यक आहे. त्या जतन केल्या आहेत आणि वर्गनिहाय निकालांमधून वगळल्या आहेत.`}
              </summary>
              <ul>
                {recordsRequiringVerification.map(({ index, record }) => (
                  <li key={`verification-${index}`}>
                    {record?.studentName ||
                      record?.studentKey ||
                      (language === "English" ? "Unknown student" : "अज्ञात विद्यार्थी")}
                    {" · "}
                    {record?.className ||
                      record?.classNumber ||
                      (language === "English" ? "Class not recorded" : "वर्ग नोंदलेला नाही")}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <section className="hpc-stage-section">
            <div className="hpc-section-heading">
              <div>
                <span>{language === "English" ? "EDUCATIONAL STAGES" : "शैक्षणिक स्तर"}</span>
                <h2>{language === "English" ? "Class-wise stages" : "वर्गनिहाय स्तर"}</h2>
              </div>
            </div>
            <div className="hpc-stage-grid">
              {stageData.map((stage) => {
                const StageIcon =
                  stage.id === "foundational"
                    ? PlayLesson
                    : stage.id === "preparatory"
                      ? MenuBook
                      : stage.id === "middle"
                        ? Groups
                        : TrendingUp;
                return (
                  <button
                    type="button"
                    className={`hpc-stage-card hpc-stage-card-${stage.id} ${selectedStageId === stage.id ? "active" : ""}`}
                    key={stage.id}
                    onClick={() =>
                      navigate(
                        `/hpc-classes/${stage.id}?academicYear=${encodeURIComponent(academicYear)}`
                      )
                    }
                    aria-expanded={selectedStageId === stage.id}
                  >
                    <div className="hpc-stage-card-top">
                      <span className={`hpc-stage-icon hpc-stage-icon-${stage.id}`}>
                        <StageIcon />
                      </span>
                      <span className="hpc-stage-range-badge">{stage.range}</span>
                    </div>
                    <div className="hpc-stage-copy">
                      <strong>{language === "English" ? stage.title : stage.marathiTitle}</strong>
                      <span className="hpc-stage-count">
                        {stage.studentCount} {language === "English" ? "students" : "विद्यार्थी"}
                      </span>
                    </div>
                    <div className="hpc-stage-link">
                      <span>{language === "English" ? "View Classes" : "वर्ग पहा"}</span>
                      <ChevronRight />
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedStage && (
              <section className="hpc-class-panel" aria-label={`${selectedStage.title} classes`}>
                <div className="hpc-class-panel-heading">
                  <div>
                    <span>{selectedStage.range}</span>
                    <h3>
                      {language === "English"
                        ? selectedStage.title
                        : selectedStage.marathiTitle}
                    </h3>
                  </div>
                  <button type="button" onClick={() => setSelectedStageId("")}>
                    {language === "English" ? "Close" : "बंद करा"}
                  </button>
                </div>
                {selectedStageClasses.length ? (
                  <div className="hpc-class-grid">
                    {selectedStageClasses.map((item) => {
                      const percentage =
                        item.studentCount > 0
                          ? Math.round((item.completedCount / item.studentCount) * 100)
                          : 0;
                      return (
                        <article className="hpc-class-card" key={item.number}>
                          <div className="hpc-class-card-heading">
                            <span className="hpc-class-icon"><Class /></span>
                            <div>
                              <strong>{item.name}</strong>
                              <span>{item.studentCount} {language === "English" ? "students" : "विद्यार्थी"}</span>
                            </div>
                          </div>
                          <div className="hpc-progress-track" aria-label={`${percentage}% completed`}>
                            <span style={{ width: `${percentage}%` }} />
                          </div>
                          <div className="hpc-class-meta">
                            <span>{percentage}%</span>
                            <span>{item.completedCount} / {item.studentCount} completed</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="hpc-empty-state-inline">
                    {language === "English"
                      ? "No students or configured classes were found in this stage for the selected academic year."
                      : "निवडलेल्या शैक्षणिक वर्षात या स्तरासाठी विद्यार्थी किंवा वर्ग सापडले नाहीत."}
                  </p>
                )}
              </section>
            )}
          </section>
        </>
      )}
    </main>
  );
};

export default HpcDashboard;
