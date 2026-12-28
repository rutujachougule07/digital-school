import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Assessment,
  ChevronLeft,
  ChevronRight,
  Class,
  Groups,
  HourglassEmpty,
  School,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  fetchHpcSettingsAndStudents,
  filterStudentsByAcademicYear,
  getConfiguredClassName,
  getHpcStatus,
  getHpcStudentIdentityKey,
  getHpcStageById,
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

const HpcClassSelection = ({ user }) => {
  const navigate = useNavigate();
  const { stageId } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") || localStorage.getItem("academicYear") || "";
  const stage = getHpcStageById(stageId);
  const classData = useMemo(() => getClassDivData(), []);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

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
        const { students: allStudents, defaultSettings } =
          await fetchHpcSettingsAndStudents();
        if (cancelled) return;
        const selectedYear =
          academicYear || defaultSettings.defaultYear || "";
        setStudents(
          filterStudentsByAcademicYear(allStudents, selectedYear)
        );
        setRecords(getUnambiguousHpcRecords(udiseNumber, selectedYear));
      } catch (error) {
        console.error("Unable to load HPC class selection:", error);
        if (!cancelled) {
          setStudents([]);
          setRecords([]);
          setErrorMessage(
            language === "English"
              ? "Classes and student records could not be loaded."
              : "वर्ग आणि विद्यार्थी नोंदी लोड करता आल्या नाहीत."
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
  }, [academicYear, language, udiseNumber]);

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

  const classCards = useMemo(() => {
    if (!stage) return [];
    return stage.classes.map((number) => {
      const classStudents = students.filter(
        (student) => normalizeClassName(student.currentClass) === number
      );
      const completed = classStudents.filter((student) =>
        completedKeys.has(
          getHpcStudentIdentityKey(number, getStudentKey(student))
        )
      ).length;
      return {
        number,
        name: getConfiguredClassName(classData, number),
        total: classStudents.length,
        completed,
        pending: Math.max(classStudents.length - completed, 0),
      };
    });
  }, [classData, completedKeys, stage, students]);

  const stageSummary = useMemo(() => {
    const total = classCards.reduce((sum, item) => sum + item.total, 0);
    const completed = classCards.reduce((sum, item) => sum + item.completed, 0);
    const pending = Math.max(total - completed, 0);
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, percentage };
  }, [classCards]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
        </section>
      </main>
    );
  }

  if (!stage) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>{language === "English" ? "Educational stage not found" : "शैक्षणिक स्तर सापडला नाही"}</h1>
          <button
            type="button"
            className="hpc-back-button"
            onClick={() => navigate("/hpc-dashboard")}
          >
            <ChevronLeft /> {language === "English" ? "Back to HPC Dashboard" : "HPC डॅशबोर्डवर परत"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <section className="hpc-selection-toolbar hpc-selection-topbar">
        <button
          type="button"
          className="hpc-back-button"
          onClick={() =>
            navigate("/hpc-dashboard", {
              state: { academicYear, stageId: stage.id },
            })
          }
        >
          <ChevronLeft />
          {language === "English" ? "Back to HPC Dashboard" : "HPC डॅशबोर्डवर परत"}
        </button>
        <div className="hpc-selection-pills">
          <span>
            {classCards.length} {language === "English" ? "Classes" : "वर्ग"}
          </span>
          <span>
            {stageSummary.total} {language === "English" ? "Students" : "विद्यार्थी"}
          </span>
          <span>
            {stageSummary.percentage}% {language === "English" ? "Complete" : "पूर्ण"}
          </span>
        </div>
      </section>

      <header className="hpc-dashboard-header hpc-selection-header">
        <div className="hpc-header-copy">
          <span className="hpc-kicker">
            {language === "English" ? "STAGE CLASS SELECTION" : "स्तरानुसार वर्ग निवड"}
          </span>
          <h1>
            {language === "English" ? stage.title : stage.marathiTitle}
          </h1>
          <p>
            {stage.range}
            {academicYear ? ` · ${academicYear}` : ""}
          </p>
        </div>
        <div className="hpc-header-actions">
          <div className="hpc-selection-hero-stats" aria-label="Stage overview">
            <div>
              <strong>{stageSummary.total}</strong>
              <span>{language === "English" ? "Enrolled" : "नोंदणीकृत"}</span>
            </div>
            <div>
              <strong>{stageSummary.completed}</strong>
              <span>{language === "English" ? "Completed" : "पूर्ण"}</span>
            </div>
            <div>
              <strong>{stageSummary.pending}</strong>
              <span>{language === "English" ? "Pending" : "प्रलंबित"}</span>
            </div>
          </div>
          <div className="hpc-header-icon" aria-hidden="true">
            <School />
          </div>
        </div>
      </header>

      {loading ? (
        <section className="hpc-loading" role="status">
          <Class />
          <span>{language === "English" ? "Loading classes..." : "वर्ग लोड होत आहेत..."}</span>
        </section>
      ) : (
        <>
          {errorMessage && (
            <p className="hpc-error" role="alert">{errorMessage}</p>
          )}
          <section className="hpc-class-selection-grid" aria-label={`${stage.title} classes`}>
            {classCards.map((item) => {
              const percentage =
                item.total > 0
                  ? Math.round((item.completed / item.total) * 100)
                  : 0;
              return (
                <button
                  type="button"
                  className="hpc-class-selection-card"
                  key={item.number}
                  onClick={() =>
                    navigate(
                      `/hpc-students/${stage.id}/${item.number}?academicYear=${encodeURIComponent(academicYear)}`
                    )
                  }
                >
                  <div className="hpc-class-selection-heading">
                    <span className="hpc-class-icon"><Class /></span>
                    <div className="hpc-class-title-group">
                      <strong>{item.name}</strong>
                      <span>{language === "English" ? stage.title : stage.marathiTitle}</span>
                    </div>
                    <span className="hpc-class-pct-badge">{percentage}%</span>
                  </div>
                  <div className="hpc-class-stat-grid">
                    <div className="hpc-class-stat-enrolled">
                      <Groups />
                      <strong>{item.total}</strong>
                      <span>{language === "English" ? "Enrolled" : "नोंदणीकृत"}</span>
                    </div>
                    <div className="hpc-class-stat-completed">
                      <Assessment />
                      <strong>{item.completed}</strong>
                      <span>{language === "English" ? "Completed" : "पूर्ण"}</span>
                    </div>
                    <div className="hpc-class-stat-pending">
                      <HourglassEmpty />
                      <strong>{item.pending}</strong>
                      <span>{language === "English" ? "Pending" : "प्रलंबित"}</span>
                    </div>
                  </div>
                  <div className="hpc-progress-track" aria-label={`${percentage}% completed`}>
                    <span style={{ width: `${percentage}%` }} />
                  </div>
                  <div className="hpc-class-selection-footer">
                    <span>
                      {item.completed} / {item.total}{" "}
                      {language === "English" ? "completed" : "पूर्ण"}
                    </span>
                    <span>
                      {language === "English" ? "View Students" : "विद्यार्थी पहा"}
                      <ChevronRight />
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
};

export default HpcClassSelection;
