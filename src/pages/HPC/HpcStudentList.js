import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Assessment,
  ChevronLeft,
  ChevronRight,
  HourglassEmpty,
  Person,
  School,
  Search,
  TrendingUp,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  fetchHpcSettingsAndStudents,
  filterStudentsByAcademicYear,
  getConfiguredClassName,
  getHpcStudentIdentityKey,
  getHpcStageById,
  getHpcStatus,
  normalizeClassName,
  getUnambiguousHpcRecords,
} from "./hpcService";
import "./HpcDashboard.css";

const PAGE_SIZE = 10;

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

const getAdmissionNumber = (student) =>
  student.admissionNo ||
  student.admissionNumber ||
  student.grNo ||
  student.grNumber ||
  student.registerNo ||
  student.serialNo ||
  student.srNo ||
  "-";

const getGender = (student) => {
  const gender = String(student.gender || student.sex || "").trim();
  if (!gender) return "-";
  if (gender.toLowerCase() === "male") return "Male";
  if (gender.toLowerCase() === "female") return "Female";
  return gender;
};

const HpcStudentList = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") || localStorage.getItem("academicYear") || "";
  const stage = getHpcStageById(stageId);
  const number = Number(classNumber);
  const classData = useMemo(() => getClassDivData(), []);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [nameSearch, setNameSearch] = useState("");
  const [rollSearch, setRollSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);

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
        const selectedYear = academicYear || defaultSettings.defaultYear || "";
        setStudents(
          filterStudentsByAcademicYear(allStudents, selectedYear).filter(
            (student) => normalizeClassName(student.currentClass) === number
          )
        );
        setRecords(getUnambiguousHpcRecords(udiseNumber, selectedYear));
      } catch (error) {
        console.error("Unable to load HPC student list:", error);
        if (!cancelled) {
          setStudents([]);
          setRecords([]);
          setErrorMessage(
            language === "English"
              ? "Student records could not be loaded."
              : "विद्यार्थी नोंदी लोड करता आल्या नाहीत."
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
  }, [academicYear, language, number, udiseNumber]);

  useEffect(() => {
    setPage(1);
  }, [nameSearch, rollSearch, statusFilter, sortBy]);

  const recordByStudentKey = useMemo(() => {
    const map = new Map();
    records.forEach((record) => {
      const identity = getHpcStudentIdentityKey(record);
      if (identity) map.set(identity, record);
    });
    return map;
  }, [records]);

  const studentRows = useMemo(
    () =>
      students.map((student) => {
        const record = recordByStudentKey.get(
          getHpcStudentIdentityKey(number, getStudentKey(student))
        );
        return {
          student,
          record,
          status: getHpcStatus(record),
        };
      }),
    [number, recordByStudentKey, students]
  );

  const filteredRows = useMemo(() => {
    const nameQuery = nameSearch.trim().toLowerCase();
    const rollQuery = rollSearch.trim().toLowerCase();
    const filtered = studentRows.filter(({ student, status }) => {
      const nameMatches =
        !nameQuery ||
        getStudentName(student).toLowerCase().includes(nameQuery);
      const rollMatches =
        !rollQuery ||
        String(getRollNumber(student)).toLowerCase().includes(rollQuery);
      const statusMatches =
        statusFilter === "All" || status === statusFilter;
      return nameMatches && rollMatches && statusMatches;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "roll") {
        return (
          Number(a.student.rollNo || a.student.registerNo || 0) -
            Number(b.student.rollNo || b.student.registerNo || 0) ||
          getStudentName(a.student).localeCompare(getStudentName(b.student))
        );
      }
      return getStudentName(a.student).localeCompare(getStudentName(b.student));
    });
  }, [nameSearch, rollSearch, sortBy, statusFilter, studentRows]);

  const totalStudents = students.length;
  const completedCount = studentRows.filter(
    ({ status }) => status === "Completed"
  ).length;
  const inProgressCount = studentRows.filter(
    ({ status }) => status === "In Progress"
  ).length;
  const pendingCount =
    totalStudents - completedCount - inProgressCount;
  const completionPercentage =
    totalStudents > 0
      ? Math.round((completedCount / totalStudents) * 100)
      : 0;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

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
            <ChevronLeft />
            {language === "English" ? "Back to HPC Dashboard" : "HPC डॅशबोर्डवर परत"}
          </button>
        </section>
      </main>
    );
  }

  const className = getConfiguredClassName(classData, number);

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <header className="hpc-dashboard-header hpc-selection-header">
        <div>
          <span className="hpc-kicker">
            {language === "English" ? "STUDENT LIST" : "विद्यार्थी यादी"}
          </span>
          <h1>{language === "English" ? "Student List" : "विद्यार्थी यादी"}</h1>
          <p>
            {className}
            {" · "}
            {language === "English" ? stage.title : stage.marathiTitle}
            {" · "}
            {academicYear || "-"}
          </p>
        </div>
        <div className="hpc-header-icon" aria-hidden="true">
          <School />
        </div>
      </header>

      <section className="hpc-selection-toolbar">
        <button
          type="button"
          className="hpc-back-button"
          onClick={() =>
            navigate(
              `/hpc-classes/${stageId}?academicYear=${encodeURIComponent(academicYear)}`
            )
          }
        >
          <ChevronLeft />
          {language === "English" ? "Back to Class Selection" : "वर्ग निवडीवर परत"}
        </button>
      </section>

      {loading ? (
        <section className="hpc-loading" role="status">
          <Person />
          <span>{language === "English" ? "Loading students..." : "विद्यार्थी लोड होत आहेत..."}</span>
        </section>
      ) : (
        <>
          {errorMessage && (
            <p className="hpc-error" role="alert">{errorMessage}</p>
          )}

          <section className="hpc-stat-grid hpc-student-stat-grid" aria-label="Student HPC summary">
            <StatCard
              icon={<Person />}
              tone="blue"
              label="Total Students"
              marathi="एकूण विद्यार्थी"
              value={totalStudents}
            />
            <StatCard
              icon={<Assessment />}
              tone="green"
              label="Completed HPC"
              marathi="पूर्ण HPC"
              value={completedCount}
            />
            <StatCard
              icon={<HourglassEmpty />}
              tone="amber"
              label="Pending HPC"
              marathi="प्रलंबित HPC"
              value={pendingCount + inProgressCount}
            />
            <StatCard
              icon={<TrendingUp />}
              tone="violet"
              label="Completion Percentage"
              marathi="पूर्णता टक्केवारी"
              value={`${completionPercentage}%`}
            />
          </section>

          <section className="hpc-student-list-card" aria-label={`${className} students`}>
            <div className="hpc-student-toolbar">
              <label className="hpc-search-field">
                <span>{language === "English" ? "Search name" : "नावाने शोधा"}</span>
                <div>
                  <Search />
                  <input
                    type="search"
                    value={nameSearch}
                    onChange={(event) => setNameSearch(event.target.value)}
                    placeholder={language === "English" ? "Student name" : "विद्यार्थ्याचे नाव"}
                  />
                </div>
              </label>
              <label className="hpc-search-field">
                <span>{language === "English" ? "Search roll number" : "हजेरी क्रमांकाने शोधा"}</span>
                <div>
                  <Search />
                  <input
                    type="search"
                    value={rollSearch}
                    onChange={(event) => setRollSearch(event.target.value)}
                    placeholder={language === "English" ? "Roll number" : "हजेरी क्रमांक"}
                  />
                </div>
              </label>
              <label className="hpc-filter-field">
                <span>{language === "English" ? "HPC status" : "HPC स्थिती"}</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="All">{language === "English" ? "All statuses" : "सर्व स्थिती"}</option>
                  <option value="Not Started">{language === "English" ? "Not Started" : "सुरू नाही"}</option>
                  <option value="In Progress">{language === "English" ? "In Progress" : "सुरू आहे"}</option>
                  <option value="Completed">{language === "English" ? "Completed" : "पूर्ण"}</option>
                </select>
              </label>
              <label className="hpc-filter-field">
                <span>{language === "English" ? "Sort by" : "क्रमवारी"}</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="name">{language === "English" ? "Student name" : "विद्यार्थ्याचे नाव"}</option>
                  <option value="roll">{language === "English" ? "Roll number" : "हजेरी क्रमांक"}</option>
                </select>
              </label>
            </div>

            {filteredRows.length ? (
              <>
                <div className="hpc-student-table-wrap">
                  <table className="hpc-student-table hpc-student-detail-table">
                    <thead>
                      <tr>
                        <th>{language === "English" ? "Photo" : "छायाचित्र"}</th>
                        <th>{language === "English" ? "Student Name" : "विद्यार्थ्याचे नाव"}</th>
                        <th>{language === "English" ? "Roll Number" : "हजेरी क्रमांक"}</th>
                        <th>{language === "English" ? "Admission Number" : "प्रवेश क्रमांक"}</th>
                        <th>{language === "English" ? "Gender" : "लिंग"}</th>
                        <th>{language === "English" ? "HPC Status" : "HPC स्थिती"}</th>
                        <th>{language === "English" ? "Action" : "कृती"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedRows.map(({ student, status }) => {
                        const photo =
                          student.stdPhoto ||
                          student.photoUrl ||
                          student.photo ||
                          "";
                        return (
                          <tr key={getStudentKey(student)}>
                            <td>
                              {photo ? (
                                <img
                                  className="hpc-student-photo"
                                  src={photo}
                                  alt={getStudentName(student)}
                                  onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                    event.currentTarget.nextElementSibling?.removeAttribute("hidden");
                                  }}
                                />
                              ) : null}
                              <span
                                className="hpc-student-photo-placeholder"
                                hidden={Boolean(photo)}
                              >
                                <Person />
                              </span>
                            </td>
                            <td>
                              <strong className="hpc-table-student-name">
                                {getStudentName(student)}
                              </strong>
                            </td>
                            <td>{getRollNumber(student)}</td>
                            <td>{getAdmissionNumber(student)}</td>
                            <td>{getGender(student)}</td>
                            <td>
                              <HpcStatusBadge status={status} />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="hpc-open-button"
                                onClick={() =>
                                  navigate(
                                    `/hpc-profile/${stageId}/${number}/${encodeURIComponent(
                                      getStudentKey(student)
                                    )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                                      getStudentName(student)
                                    )}`
                                  )
                                }
                              >
                                {language === "English" ? "Open HPC" : "HPC उघडा"}
                                <ChevronRight />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {totalPages > 1 && (
                  <div className="hpc-pagination" aria-label="Student pagination">
                    <button
                      type="button"
                      disabled={safePage === 1}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                      <ChevronLeft />
                    </button>
                    <span>
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage === totalPages}
                      onClick={() =>
                        setPage((current) => Math.min(totalPages, current + 1))
                      }
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="hpc-empty-state-inline">
                {students.length
                  ? language === "English"
                    ? "No students match the selected search or filter."
                    : "निवडलेल्या शोध किंवा फिल्टरशी कोणतेही विद्यार्थी जुळत नाहीत."
                  : language === "English"
                    ? "No students are enrolled in this class for the selected academic year."
                    : "निवडलेल्या शैक्षणिक वर्षात या वर्गात विद्यार्थी नोंदवलेले नाहीत."}
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
};

const StatCard = ({ icon, tone, label, marathi, value }) => {
  const language = localStorage.getItem("language") || "English";
  return (
    <article className="hpc-stat-card">
      <span className={`hpc-stat-icon hpc-stat-icon-${tone}`}>{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{language === "English" ? label : marathi}</span>
      </div>
    </article>
  );
};

const HpcStatusBadge = ({ status }) => {
  const className =
    status === "Completed"
      ? "hpc-status-complete"
      : status === "In Progress"
        ? "hpc-status-progress"
        : "hpc-status-pending";
  return <span className={className}>{status}</span>;
};

export default HpcStudentList;
