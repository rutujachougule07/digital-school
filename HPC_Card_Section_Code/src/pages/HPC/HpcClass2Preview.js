import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Print,
  ZoomIn,
  ZoomOut,
} from "@mui/icons-material";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
} from "./hpcService";
import {
  buildHpcClass2Pages,
  getHpcClass2Template,
  HPC_CLASS2_AREAS,
  HPC_CLASS2_ASSESSMENT_TYPES,
  HPC_CLASS2_PAGE_COUNT,
  HPC_CLASS2_SUMMARY_GROUPS,
} from "./hpcClass2Config";
import "./HpcClass2.css";

const MONTHS = [
  "June", "July", "August", "September", "October", "November",
  "December", "January", "February", "March", "April", "May",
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
  [student?.stdName, student?.stdFather, student?.stdSurname]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  student?.fullName ||
  student?.name ||
  student?.studentName ||
  "";

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.filter(Boolean).join(", ") || "—";
  if (typeof value === "object") return Object.values(value).filter(Boolean).join(", ") || "—";
  return String(value);
};

const HpcClass2Preview = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const studentNameParam = searchParams.get("studentName") || "";
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState({});
  const [record, setRecord] = useState(null);
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [fullPreview, setFullPreview] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const isClassTwoPreview = getHpcClassNumber(classNumber) === 2;
  const studentName =
    getStudentName(student) || record?.studentName || studentNameParam || "Student";
  const className = student?.currentClass || "Class 2";
  const division = student?.division || "";
  const rollNumber =
    student?.rollNo || student?.registerNo || student?.srNo || "";
  const pages = useMemo(
    () => buildHpcClass2Pages(record, template || {}),
    [record, template]
  );
  const visiblePages = fullPreview
    ? pages
    : pages[currentPage - 1]
      ? [pages[currentPage - 1]]
      : [];
  const pendingPages = pages.filter((page) => page.status !== "Completed");

  const loadData = async () => {
    setErrorMessage("");
    try {
      if (!isClassTwoPreview) {
        throw new Error("Class 2 HPC preview is only available for Class 2.");
      }
      const { students } = await fetchHpcSettingsAndStudents();
      const decodedKey = decodeURIComponent(studentKey || "");
      const matchedStudent =
        students.find((item) => getStudentKey(item) === decodedKey) || null;
      const loadedRecord = getHpcRecord(
        udiseNumber,
        academicYear,
        classNumber,
        decodedKey
      );
      if (!matchedStudent && !loadedRecord) {
        throw new Error(
          "The student record was not found. Class 2 preview data is unavailable."
        );
      }
      const loadedTemplate = getHpcClass2Template(udiseNumber, academicYear);
      const schoolInfo = await fetchHpcSchoolInfo(udiseNumber);
      setStudent(matchedStudent);
      setRecord(loadedRecord);
      setTemplate(loadedTemplate);
      setSchool(schoolInfo);
    } catch (error) {
      console.error("Unable to load Class 2 HPC preview:", error);
      setErrorMessage(
        error.message || "Class 2 HPC preview could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadData();
    const refresh = (event) => {
      if (
        !event ||
        !event.key ||
        event.key.startsWith("digitalSchoolHPCRecords:") ||
        event.key.startsWith("digitalSchoolHPCClass2AssessmentConfig:")
      ) {
        loadData();
      }
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
    // Load only when the record identity changes; storage/focus handlers refresh it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [academicYear, classNumber, studentKey, udiseNumber]);

  const query = `?academicYear=${encodeURIComponent(
    academicYear
  )}&studentName=${encodeURIComponent(studentName)}`;
  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/2/${encodeURIComponent(decodedStudentKey)}${query}`
    );

  const renderPairs = (content, excluded = []) => {
    const entries = Object.entries(content || {}).filter(
      ([key, value]) =>
        !excluded.includes(key) &&
        key !== "updatedAt" &&
        value !== "" &&
        value !== null &&
        value !== undefined &&
        typeof value !== "object"
    );
    if (!entries.length) return <p>No saved information.</p>;
    return (
      <div className="hpc-class2-preview-pair-list">
        {entries.map(([key, value]) => (
          <div key={key}>
            <strong>{key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</strong>
            <span>{formatValue(value)}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderAssessment = (page) => {
    const rows = (page.template?.rows || []).filter((row) =>
      String(row.indicator || "").trim()
    );
    return (
      <div className="hpc-class2-preview-content">
        <p><strong>Curriculum / context:</strong> {page.template?.context || "Not configured"}</p>
        <p><strong>Activity / learning experience:</strong> {page.template?.activity || "Not configured"}</p>
        <table className="hpc-class2-preview-table">
          <thead>
            <tr>
              <th>Indicator / prompt</th>
              {HPC_CLASS2_ASSESSMENT_TYPES.map((type) => (
                <th key={type.id}>{type.title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.indicator}</strong>
                  {row.prompt ? <p>{row.prompt}</p> : null}
                </td>
                {HPC_CLASS2_ASSESSMENT_TYPES.map((type) => {
                  const applicable = (row.assessmentTypes || []).includes(type.id);
                  const rating = page.content?.responses?.[row.id]?.[type.id];
                  const levelIndex = Number(rating) - 1;
                  return (
                    <td key={type.id}>
                      {applicable
                        ? rating
                          ? (row.levels || [])[levelIndex] || `Level ${rating}`
                          : "Not recorded"
                        : "—"}
                    </td>
                  );
                })}
              </tr>
            )) : (
              <tr><td colSpan={5}>Assessment content has not been configured.</td></tr>
            )}
          </tbody>
        </table>
        <h3>Teacher observation</h3>
        <p>{page.content?.teacherObservation || "—"}</p>
        <h3>Family observation / feedback</h3>
        <p>{page.content?.parentObservation || "—"}</p>
      </div>
    );
  };

  const renderSummary = (page) => (
    <div className="hpc-class2-preview-content">
      {HPC_CLASS2_SUMMARY_GROUPS.map((group) => {
        const values = page.summary?.find((item) => item.id === group.id);
        const areas = HPC_CLASS2_AREAS.filter(
          (area) => area.summaryGroup === group.id
        );
        return (
          <section key={group.id}>
            <h3>{group.marathiTitle} · {group.title}</h3>
            <p>{areas.map((area) => area.marathiTitle).join(" · ")}</p>
            <table className="hpc-class2-preview-table">
              <thead>
                <tr>
                  <th>Development area</th>
                  <th>Level 1</th><th>Level 2</th><th>Level 3</th>
                  <th>Total teacher ratings</th>
                </tr>
              </thead>
              <tbody>
                {(values?.areas || []).map((area) => (
                  <tr key={area.id}>
                    <td>{area.marathiTitle}</td>
                    <td>{area.distribution[1]}</td>
                    <td>{area.distribution[2]}</td>
                    <td>{area.distribution[3]}</td>
                    <td>{area.total}</td>
                  </tr>
                ))}
                <tr>
                  <th>Category total</th>
                  <td>{values?.distribution?.[1] || 0}</td>
                  <td>{values?.distribution?.[2] || 0}</td>
                  <td>{values?.distribution?.[3] || 0}</td>
                  <td>{values?.total || 0}</td>
                </tr>
              </tbody>
            </table>
          </section>
        );
      })}
      <h3>Annual summary observation</h3>
      <p>{page.content?.observation || "—"}</p>
    </div>
  );

  const renderPageContent = (page) => {
    const content = page.content || {};
    if (page.type === "introduction") {
      const photo =
        content.photo ||
        student?.stdPhoto ||
        student?.photoUrl ||
        student?.photo;
      return (
        <div className="hpc-class2-preview-content">
          {photo ? <img className="hpc-class2-preview-photo" src={photo} alt="" /> : null}
          <p><strong>Student:</strong> {studentName}</p>
          <p><strong>Class and division:</strong> {className}{division ? ` · ${division}` : ""}</p>
          <p><strong>Roll number:</strong> {rollNumber || "—"}</p>
          <p><strong>Academic year:</strong> {academicYear || "—"}</p>
          <p><strong>School:</strong> {school.schoolName || "—"}</p>
          <h3>Student introduction</h3>
          <p>{content.introductionText || "Not provided"}</p>
        </div>
      );
    }
    if (page.type === "generalInformation") {
      return (
        <div className="hpc-class2-preview-content">
          {renderPairs(content, [
            "attendance",
            "measurements",
            "photo",
            "healthNotes",
            "sensitiveInformationPermission",
          ])}
          {content.sensitiveInformationPermission && content.healthNotes ? (
            <>
              <h3>Authorized health information</h3>
              <p>{content.healthNotes}</p>
            </>
          ) : null}
          <h3>Physical measurements</h3>
          <table className="hpc-class2-preview-table">
            <thead><tr><th>Term</th><th>Height (cm)</th><th>Weight (kg)</th></tr></thead>
            <tbody>
              {[
                ["First Term", content.measurements?.term1],
                ["Second Term", content.measurements?.term2],
              ].map(([term, values]) => (
                <tr key={term}>
                  <td>{term}</td>
                  <td>{formatValue(values?.height)}</td>
                  <td>{formatValue(values?.weight)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Attendance from June to May</h3>
          <table className="hpc-class2-preview-table">
            <thead><tr><th>Month</th><th>Days present</th></tr></thead>
            <tbody>{MONTHS.map((month) => (
              <tr key={month}>
                <td>{month}</td>
                <td>{formatValue(content.attendance?.[month])}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      );
    }
    if (page.type === "surroundings") {
      return (
        <div className="hpc-class2-preview-content">
          {renderPairs(content, ["friends", "photo"])}
          <h3>Friends</h3>
          <p>{(content.friends || []).filter(Boolean).join(" · ") || "—"}</p>
        </div>
      );
    }
    if (page.type === "assessment") return renderAssessment(page);
    if (page.type === "summary") return renderSummary(page);
    if (page.type === "feedback") {
      return (
        <div className="hpc-class2-preview-content">
          <h3>Teacher's final annual feedback</h3>
          <p>{content.teacherFeedback || "—"}</p>
          <h3>Guidance and recommendations for the next grade</h3>
          <p>{content.recommendations || "—"}</p>
          <div className="hpc-class2-preview-signatures">
            <div>{content.teacherSignature || "Class teacher"}<br />Class teacher</div>
            <div>{content.parentSignature || "Parent"}<br />Parent</div>
            <div>{content.headteacherSignature || "Headteacher"}<br />Headteacher / stamp</div>
          </div>
          {content.schoolStamp ? <p>School stamp: {content.schoolStamp}</p> : null}
        </div>
      );
    }
    if (page.type === "records") {
      return (
        <div className="hpc-class2-preview-content hpc-class2-preview-lines">
          {content.notes || ""}
        </div>
      );
    }
    return <p>No saved information.</p>;
  };

  const printPreview = () => {
    setFullPreview(true);
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        const cleanup = () => {
          document.body.classList.remove("hpc-class2-preview-printing");
          window.removeEventListener("afterprint", cleanup);
        };
        document.body.classList.add("hpc-class2-preview-printing");
        window.addEventListener("afterprint", cleanup);
        window.print();
      })
    );
  };

  const downloadPdf = async () => {
    setExportError("");
    setExporting(true);
    const previousFullPreview = fullPreview;
    setFullPreview(true);
    try {
      await new Promise((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        )
      );
      const { default: html2pdf } = await import("html2pdf.js");
      const element = document.querySelector(".hpc-class2-preview-pages");
      if (
        !element ||
        element.querySelectorAll(".hpc-preview-sheet").length !==
          HPC_CLASS2_PAGE_COUNT
      ) {
        throw new Error("The complete 19-page Class 2 HPC preview is unavailable.");
      }
      element.classList.add("hpc-preview-exporting");
      const safeName = `${studentName}-${academicYear || "HPC"}`
        .replace(/[<>:"/\\|?*]+/g, "-")
        .replace(/\s+/g, "-");
      await html2pdf()
        .set({
          margin: 0,
          filename: `${safeName}-Class-2-HPC.pdf`,
          image: { type: "jpeg", quality: 0.96 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            scrollX: 0,
            scrollY: 0,
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"], after: ".hpc-preview-sheet" },
        })
        .from(element)
        .save();
    } catch (error) {
      console.error("Unable to generate Class 2 HPC PDF:", error);
      setExportError(
        language === "English"
          ? error.message || "The PDF could not be generated. Try Print HPC and choose Save as PDF."
          : "PDF तयार करता आला नाही. HPC छापा निवडून Save as PDF वापरून पहा."
      );
    } finally {
      document
        .querySelector(".hpc-class2-preview-pages")
        ?.classList.remove("hpc-preview-exporting");
      setFullPreview(previousFullPreview);
      setExporting(false);
    }
  };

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
        <section className="hpc-loading" role="status">Loading Class 2 HPC preview…</section>
      </main>
    );
  }
  if (!isClassTwoPreview) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>Class 2 HPC preview is only available for Class 2</h1>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-preview-page hpc-class2-preview-page">
      <section className="hpc-preview-controls hpc-class2-preview-controls">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft /> Back to Student Profile
        </button>
        <button type="button" onClick={() => setFullPreview((value) => !value)}>
          {fullPreview ? "Single Page" : "Full HPC Preview"}
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setZoom((value) => Math.max(0.7, value - 0.1))}
          disabled={zoom <= 0.7}
        >
          <ZoomOut />
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => setZoom((value) => Math.min(1.3, value + 0.1))}
          disabled={zoom >= 1.3}
        >
          <ZoomIn />
        </button>
        <button type="button" onClick={printPreview}><Print /> Print HPC</button>
        <button type="button" onClick={downloadPdf} disabled={exporting}>
          <Download /> {exporting ? "Generating PDF…" : "Download PDF"}
        </button>
      </section>
      {errorMessage ? <p className="hpc-error" role="alert">{errorMessage}</p> : null}
      {exportError ? <p className="hpc-error" role="alert">{exportError}</p> : null}
      {pendingPages.length ? (
        <aside className="hpc-preview-pending hpc-class2-preview-pending" role="status">
          <strong>Incomplete Class 2 sections</strong>
          <ul>{pendingPages.map((page) => <li key={page.id}>{page.marathiTitle}</li>)}</ul>
        </aside>
      ) : null}
      <header className="hpc-preview-header">
        <div>
          <span className="hpc-kicker">CLASS 2 · HOLISTIC PROGRESS CARD</span>
          <h1>{studentName}</h1>
          <p>
            {className}{division ? ` · ${division}` : ""}
            {rollNumber ? ` · Roll No. ${rollNumber}` : ""}
            {academicYear ? ` · ${academicYear}` : ""}
          </p>
          {record?.updatedAt ? (
            <p>Last updated: {new Date(record.updatedAt).toLocaleString()}</p>
          ) : null}
        </div>
        <div className="hpc-preview-progress">
          <strong>{HPC_CLASS2_PAGE_COUNT - pendingPages.length}/{HPC_CLASS2_PAGE_COUNT} pages complete</strong>
          <span>
            {pendingPages.length
              ? `${pendingPages.length} pages are pending or in progress.`
              : "All pages are marked complete."}
          </span>
        </div>
      </header>
      <nav className="hpc-preview-pagination" aria-label="Class 2 page navigation">
        <button
          type="button"
          onClick={() => {
            setCurrentPage((value) => Math.max(1, value - 1));
            setFullPreview(false);
          }}
          disabled={currentPage === 1}
        >
          <ChevronLeft /> Previous Page
        </button>
        <label>
          Page{" "}
          <select
            aria-label="Page number"
            value={currentPage}
            onChange={(event) => {
              setCurrentPage(Number(event.target.value));
              setFullPreview(false);
            }}
          >
            {pages.map((page) => (
              <option key={page.id} value={page.pageNumber}>
                {page.pageNumber} — {page.marathiTitle}
              </option>
            ))}
          </select>{" "}
          of {HPC_CLASS2_PAGE_COUNT}
        </label>
        <button
          type="button"
          onClick={() => {
            setCurrentPage((value) => Math.min(HPC_CLASS2_PAGE_COUNT, value + 1));
            setFullPreview(false);
          }}
          disabled={currentPage === HPC_CLASS2_PAGE_COUNT}
        >
          Next Page <ChevronRight />
        </button>
      </nav>
      <div
        className={`hpc-preview-pages hpc-class2-preview-pages${fullPreview ? " hpc-preview-all-pages" : ""}`}
        style={{ "--hpc-preview-zoom": zoom }}
      >
        {visiblePages.map((page) => (
          <article
            className="hpc-preview-sheet hpc-class2-preview-sheet"
            key={page.id}
            aria-label={`Page ${page.pageNumber}: ${page.marathiTitle}`}
          >
            <header className="hpc-preview-sheet-header">
              <div className="hpc-preview-sheet-school">
                {school.schoolLogo || school.logo ? (
                  <img src={school.schoolLogo || school.logo} alt="" />
                ) : null}
                <strong>{school.schoolName || ""}</strong>
              </div>
              <div className="hpc-preview-sheet-meta">
                <span>{studentName}</span>
                <span>{className}{division ? ` · ${division}` : ""}</span>
                <span>{academicYear}</span>
              </div>
            </header>
            <div className="hpc-preview-sheet-title">
              <span>विद्यार्थी सर्वांगीण प्रगती पत्रक · Class 2</span>
              <span className={`hpc-preview-page-status hpc-preview-status-${page.status.toLowerCase().replace(/\s+/g, "-")}`}>
                {page.status === "Completed" ? "पूर्ण" : page.status === "In Progress" ? "प्रगतीत" : "प्रलंबित"}
              </span>
            </div>
            <h2>{page.marathiTitle}</h2>
            {page.sessionTitle ? (
              <p className="hpc-preview-session">
                {language === "English" ? page.sessionTitle : page.marathiSessionTitle}
              </p>
            ) : null}
            <div className="hpc-preview-sheet-body">
              {renderPageContent(page)}
            </div>
            <footer className="hpc-preview-sheet-footer">
              <span>{school.schoolCode || school.udiseNumber || ""}</span>
              <span>पृष्ठ {page.pageNumber} / {HPC_CLASS2_PAGE_COUNT}</span>
              <span>{academicYear}</span>
            </footer>
          </article>
        ))}
      </div>
    </main>
  );
};

export default HpcClass2Preview;
