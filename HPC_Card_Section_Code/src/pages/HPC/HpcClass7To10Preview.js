import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
} from "@mui/icons-material";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  appendHpcCanvasToPdf,
  buildHpcHtml2CanvasOptions,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
} from "./hpcService";
import {
  buildHpcSecondaryPages,
  calculateSecondaryAttendanceTotals,
  getHpcSecondaryAcademicConfig,
  getHpcSecondaryTemplate,
  getSubjectSessionWheelLevels,
  HPC_CLASS7_TO_10_PROFILE_SECTIONS,
  HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS,
  HPC_SECONDARY_ABOUT_ME_PROMPTS,
  HPC_SECONDARY_APPROACH_OPTIONS,
  HPC_SECONDARY_ASPIRATION_BOXES,
  HPC_SECONDARY_ASPIRATION_COMMITMENTS,
  HPC_SECONDARY_BARRIER_OPTIONS,
  HPC_SECONDARY_CAPABILITIES,
  HPC_SECONDARY_CREDIT_NOTES,
  HPC_SECONDARY_HOME_RESOURCES,
  HPC_SECONDARY_INTEREST_OPTIONS,
  HPC_SECONDARY_LEVELS,
  HPC_SECONDARY_MONTHS,
  HPC_SECONDARY_PARENT_QUESTIONS,
  HPC_SECONDARY_PARENT_SCALE,
  HPC_SECONDARY_PEER_REFLECTION_QUESTIONS,
  HPC_SECONDARY_PEER_REFLECTION_SCALE,
  HPC_SECONDARY_PEER_STATEMENTS,
  HPC_SECONDARY_SELF_REFLECTION_QUESTIONS,
  HPC_SECONDARY_SELF_REFLECTION_SCALE,
  HPC_SECONDARY_SELF_STATEMENTS,
  HPC_SECONDARY_STRENGTH_OPTIONS,
  HPC_SECONDARY_SUPPORT_NEEDS,
  isHpcSecondaryFormatClass,
} from "./hpcClass7To10Config";
import HpcProgressWheel from "./HpcProgressWheel";
import "./HpcClass2.css";
import "./HpcClass3.css";
import "./HpcClass7To10.css";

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

const val = (v) =>
  v === null || v === undefined || String(v).trim() === "" ? "—" : String(v);

const GaugeBadge = ({ levelId, label }) => {
  const needleAngle =
    levelId === "beginner" ? -42 : levelId === "proficient" ? 0 : 42;
  const arcColor =
    levelId === "beginner"
      ? "#5b8ec9"
      : levelId === "proficient"
        ? "#1d68b8"
        : "#0f3d73";
  return (
    <span className="hpc-sec-pdf-gauge">
      <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true">
        <path
          d="M 4 17 A 13 13 0 0 1 30 17"
          fill="none"
          stroke={arcColor}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1="17"
          y1="17"
          x2={17 + 10 * Math.sin((needleAngle * Math.PI) / 180)}
          y2={17 - 10 * Math.cos((needleAngle * Math.PI) / 180)}
          stroke="#222"
          strokeWidth="1.6"
        />
        <circle cx="17" cy="17" r="2" fill="#222" />
      </svg>
      <span>{label}</span>
    </span>
  );
};

const HpcClass7To10Preview = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber") || "default";
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "2026-2027";
  const studentNameParam = searchParams.get("studentName") || "";
  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isSupportedPreview = isHpcSecondaryFormatClass(parsedClassNumber);
  const classConfig = getHpcSecondaryAcademicConfig(parsedClassNumber);

  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState({});
  const [record, setRecord] = useState(null);
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState("");
  const [fullPreview, setFullPreview] = useState(false);
  const [currentSheet, setCurrentSheet] = useState(1);

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  const studentName =
    getStudentName(student) ||
    record?.studentName ||
    studentNameParam ||
    "Student";
  const className =
    student?.currentClass ||
    classConfig?.classTitle ||
    `Class ${parsedClassNumber}`;
  const division = student?.division || record?.division || "";
  const rollNumber =
    student?.rollNo || student?.registerNo || student?.srNo || "";

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!isSupportedPreview || !classConfig) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setErrorMessage("");
      try {
        const [{ students, defaultSettings }, schoolInfo] = await Promise.all([
          fetchHpcSettingsAndStudents(),
          fetchHpcSchoolInfo(udiseNumber),
        ]);
        if (cancelled) return;
        const activeYear =
          academicYear || defaultSettings.defaultYear || "2026-2027";
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedStudentKey) ||
          null;
        setStudent(matchedStudent);
        setSchool(schoolInfo);
        setTemplate(
          getHpcSecondaryTemplate(udiseNumber, activeYear, parsedClassNumber)
        );
        setRecord(
          getHpcRecord(
            udiseNumber,
            activeYear,
            parsedClassNumber,
            decodedStudentKey
          )
        );
      } catch (error) {
        console.error("Unable to load Class 7–10 HPC preview:", error);
        if (!cancelled) {
          setErrorMessage(
            error.message || "Unable to load this Class 7–10 HPC preview."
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
    classConfig,
    decodedStudentKey,
    isSupportedPreview,
    parsedClassNumber,
    udiseNumber,
  ]);

  const pages = useMemo(
    () =>
      isSupportedPreview
        ? buildHpcSecondaryPages(record, template || {}, parsedClassNumber)
        : [],
    [isSupportedPreview, parsedClassNumber, record, template]
  );

  const pageMap = useMemo(
    () => Object.fromEntries(pages.map((p) => [p.id, p])),
    [pages]
  );

  const sheets = useMemo(() => {
    if (!classConfig) return [];
    const intro = pageMap["student-introduction"] || {};
    const genInfo = pageMap["general-information"] || {};
    const aboutMe = pageMap["all-about-me"] || {};
    const aspiration = pageMap["aspiration-sheet"] || {};
    const parentSheet = pageMap["parent-partnership"] || {};
    const summaryPage = pageMap["academic-year-summary"] || {};
    const creditsPage = pageMap["ncf-credits"] || {};

    const list = [
      // PDF PAGE 1: Cover / विद्यार्थी परिचय पत्र (Blue & White Editorial Cover)
      {
        id: "pdf-1",
        title: "विद्यार्थी परिचय पत्र",
        headerLabel: "",
        termLabel: "",
        showFooterNumber: false,
        render: () => {
          const c = intro.content || {};
          const gen = genInfo.content || {};
          const photo =
            c.photo ||
            gen.photo ||
            student?.stdPhoto ||
            student?.photoUrl ||
            student?.photo ||
            "";
          const initials = (studentName || "S")
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join("");
          const coverSchool = c.schoolName || school.schoolName || "Digital School";
          const coverClass = c.className || classConfig.classMarathiShort;
          const coverDivision = c.division || division;
          const coverRoll = c.rollNumber || rollNumber;
          const coverGr =
            c.grNumber || gen.grNumber || student?.grNo || student?.registerNo;
          const coverYear = c.academicYear || academicYear;
          const coverSchoolLogo = school.schoolLogo || school.logo || "";
          const completedPages = pages.filter((p) => p.status === "Completed").length;

          return (
            <div className="hpc-cover-v3 hpc-sec-cover">
              <header className="hpc-cover-v3-masthead">
                <div className="hpc-cover-v3-masthead-left">
                  <span className="hpc-cover-v3-kicker">
                    NEP 2020 · PARAKH · {classConfig.classTitle.toUpperCase()}
                  </span>
                  <strong className="hpc-cover-v3-school">{coverSchool}</strong>
                  {school.address || school.taluka || school.district ? (
                    <span className="hpc-cover-v3-address">
                      {[school.address, school.taluka, school.district]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  ) : null}
                </div>
                <div className="hpc-cover-v3-masthead-right">
                  <div className="hpc-cover-v3-seal">
                    {coverSchoolLogo ? (
                      <img src={coverSchoolLogo} alt={coverSchool} />
                    ) : (
                      <svg viewBox="0 0 64 64" aria-hidden="true">
                        <circle
                          cx="32"
                          cy="32"
                          r="27"
                          fill="#ffffff"
                          stroke="#14467b"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M20 30h24M24 24l8-6 8 6M23 30v12M32 30v12M41 30v12M19 42h26"
                          fill="none"
                          stroke="#14467b"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="hpc-cover-v3-year-tag">
                    <small>शैक्षणिक वर्ष</small>
                    <strong>{val(coverYear)}</strong>
                  </div>
                </div>
              </header>

              <section className="hpc-cover-v3-title-block">
                <div className="hpc-cover-v3-stage-ribbon">
                  {classConfig.referenceStageMarathi} · {classConfig.classMarathiTitle}
                </div>
                <h2 className="hpc-cover-v3-title">समग्र प्रगतिपत्रक (HPC)</h2>
                <p className="hpc-cover-v3-subtitle">
                  राष्ट्रीय शैक्षणिक धोरण (NEP 2020) व राज्य अभ्यासक्रम आराखड्यानुसार
                </p>
                <div className="hpc-cover-v3-ornament" aria-hidden="true">
                  <span />
                  <i>◆</i>
                  <span />
                </div>
              </section>

              <section
                className="hpc-cover-v3-ledger"
                aria-label="विद्यार्थी परिचय पत्र"
              >
                <div className="hpc-cover-v3-ledger-bar">
                  <h3>विद्यार्थी परिचय पत्र</h3>
                  <span>
                    {val(coverClass)} · तुकडी {val(coverDivision)}
                  </span>
                </div>

                <div className="hpc-cover-v3-spotlight">
                  <div className="hpc-cover-v3-avatar">
                    {photo ? (
                      <img src={photo} alt={studentName || "Student"} />
                    ) : (
                      <span>{initials || "S"}</span>
                    )}
                  </div>
                  <div className="hpc-cover-v3-spotlight-info">
                    <small>विद्यार्थ्याचे नाव / STUDENT NAME</small>
                    <strong>{val(c.studentName || studentName)}</strong>
                    <div className="hpc-cover-v3-spotlight-meta">
                      <span>हजेरी क्र. : {val(coverRoll)}</span>
                      <span>जन. रजि. नं. : {val(coverGr)}</span>
                      <span>
                        पूर्ण पृष्ठे : {completedPages}/{pages.length}
                      </span>
                    </div>
                  </div>
                </div>

                <table className="hpc-cover-v3-table">
                  <tbody>
                    <tr>
                      <th>विद्यार्थ्याचे नाव</th>
                      <td>{val(c.studentName || studentName)}</td>
                      <th>इयत्ता व तुकडी</th>
                      <td>
                        {val(coverClass)} · {val(coverDivision)}
                      </td>
                    </tr>
                    <tr>
                      <th>हजेरी क्रमांक</th>
                      <td>{val(coverRoll)}</td>
                      <th>जन. रजि. (G.R.) नं.</th>
                      <td>{val(coverGr)}</td>
                    </tr>
                    <tr>
                      <th>शाळेचे नाव</th>
                      <td>{val(coverSchool)}</td>
                      <th>शैक्षणिक वर्ष</th>
                      <td>{val(coverYear)}</td>
                    </tr>
                    <tr>
                      <th>शैक्षणिक स्तर</th>
                      <td>{classConfig.referenceStageMarathi}</td>
                      <th>UDISE / संकेतांक</th>
                      <td>{val(school.udiseNumber || school.schoolCode)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>

              <section className="hpc-cover-v3-domains" aria-label="अध्ययन विषय क्षेत्रे">
                <div className="hpc-cover-v3-domains-label">
                  {classConfig.classMarathiTitle} · ९ प्रमुख अध्ययन विषय क्षेत्रे
                </div>
                <div className="hpc-cover-v3-domain-list hpc-sec-cover-subjects">
                  {HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subj, idx) => (
                    <div className="hpc-cover-v3-domain-chip" key={subj.id}>
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      <strong>{subj.marathiTitle}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="hpc-cover-v3-footer">
                <span>{coverSchool}</span>
                <span>पृष्ठ 1 / 47</span>
                <span>{val(coverYear)}</span>
              </footer>
            </div>
          );
        },
      },

      // PDF PAGE 2: भाग अ (१) — विद्यार्थी सर्वसाधारण माहिती, मोजमापे, उपस्थिती व आवड
      {
        id: "pdf-2",
        title: "भाग अ (१) — विद्यार्थी सर्वसाधारण माहिती व उपस्थिती",
        headerLabel: "",
        termLabel: "",
        render: () => {
          const c = genInfo.content || {};
          const photo =
            c.photo || student?.stdPhoto || student?.photoUrl || student?.photo;
          const att = calculateSecondaryAttendanceTotals(c.attendance || {});
          const selectedInterests = HPC_SECONDARY_INTEREST_OPTIONS.filter(
            (opt) => c.interests?.[opt.id]
          ).map((opt) => opt.marathiTitle);
          const renderAttendanceHalf = (monthsSlice) => (
            <table className="hpc-class2-preview-table hpc-sec-table-compact">
              <thead>
                <tr>
                  <th>महिना</th>
                  <th>कामाचे</th>
                  <th>उपस्थित</th>
                  <th>%</th>
                </tr>
              </thead>
              <tbody>
                {monthsSlice.map((m) => {
                  const row = att.byMonth[m.id] || {};
                  return (
                    <tr key={m.id}>
                      <td>{m.marathi}</td>
                      <td>{val(row.workingDays)}</td>
                      <td>{val(row.presentDays)}</td>
                      <td>{row.percentage ? `${row.percentage}%` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          );
          return (
            <div className="hpc-class2-preview-content hpc-sec-info-compact">
              <section className="hpc-sec-section">
                {photo ? (
                  <div className="hpc-preview-surroundings-photo">
                    <img src={photo} alt={studentName || "Student"} />
                  </div>
                ) : null}
                <div className="hpc-class2-preview-pair-list">
                  <div>
                    <strong>शाळेचे नाव व पत्ता</strong>
                    <span>{val(c.schoolNameAndAddress || school.schoolName)}</span>
                  </div>
                  <div>
                    <strong>गाव/वॉर्ड · BRC · CRC</strong>
                    <span>
                      {val(c.villageOrWard)} · {val(c.brc)} · {val(c.crc)}
                    </span>
                  </div>
                  <div>
                    <strong>जिल्हा · राज्य · पिन कोड</strong>
                    <span>
                      {val(c.district || school.district)} · {val(c.state || "महाराष्ट्र")} ·{" "}
                      {val(c.pinCode)}
                    </span>
                  </div>
                  <div>
                    <strong>युडायस+ · शिक्षक संकेतांक</strong>
                    <span>
                      {val(c.udiseCode || school.udiseNumber)} · {val(c.teacherCode)}
                    </span>
                  </div>
                  <div>
                    <strong>अपार आय.डी. · जन. रजि. नं.</strong>
                    <span>
                      {val(c.apaarId)} · {val(c.grNumber)}
                    </span>
                  </div>
                  <div>
                    <strong>विद्यार्थ्याचे नाव (मराठी / इंग्रजी)</strong>
                    <span>
                      {val(c.studentName || studentName)} ({val(c.englishName)})
                    </span>
                  </div>
                  <div>
                    <strong>हजेरी क्र. · सरल आय.डी. · PEN</strong>
                    <span>
                      {val(c.rollNumber || rollNumber)} · {val(c.saralId)} ·{" "}
                      {val(c.penNo)}
                    </span>
                  </div>
                  <div>
                    <strong>इयत्ता · तुकडी · लिंग · जन्म दिनांक</strong>
                    <span>
                      {val(classConfig.classMarathiTitle)} · {val(c.division || division)} ·{" "}
                      {val(c.gender)} · {val(c.dateOfBirth)}
                    </span>
                  </div>
                  <div>
                    <strong>आधार क्र. · रक्तगट · जन्म ठिकाण</strong>
                    <span>
                      {val(c.aadhaarNumber)} · {val(c.bloodGroup)} ·{" "}
                      {val(c.birthPlace)}
                    </span>
                  </div>
                  <div>
                    <strong>धर्म/जात/प्रवर्ग · दिव्यांग/BPL</strong>
                    <span>
                      {val(c.religionCasteCategory)} · {val(c.cwsnOrBpl)}
                    </span>
                  </div>
                  <div>
                    <strong>आईचे नाव · शिक्षण/व्यवसाय · मोबाईल</strong>
                    <span>
                      {val(c.motherName)} · {val(c.motherEducationOccupation)} ·{" "}
                      {val(c.motherMobile)}
                    </span>
                  </div>
                  <div>
                    <strong>वडिलांचे नाव · शिक्षण/व्यवसाय · मोबाईल</strong>
                    <span>
                      {val(c.fatherName)} · {val(c.fatherEducationOccupation)} ·{" "}
                      {val(c.fatherMobile)}
                    </span>
                  </div>
                  <div>
                    <strong>भावंडे · मातृभाषा · माध्यम · परिसर</strong>
                    <span>
                      {val(c.siblings)} · {val(c.motherTongue)} ·{" "}
                      {val(c.mediumOfInstruction)} · {val(c.areaType)}
                    </span>
                  </div>
                  <div>
                    <strong>संपूर्ण पत्ता</strong>
                    <span>{val(c.fullAddress)}</span>
                  </div>
                </div>
              </section>

              <section className="hpc-sec-section">
                <h3>शारीरिक मोजमापे</h3>
                <table className="hpc-class2-preview-table hpc-sec-table-compact">
                  <thead>
                    <tr>
                      <th>सत्र</th>
                      <th>वजन (kg)</th>
                      <th>उंची (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>सत्र १</td>
                      <td>{val(c.measurements?.term1?.weight)}</td>
                      <td>{val(c.measurements?.term1?.height)}</td>
                    </tr>
                    <tr>
                      <td>सत्र २</td>
                      <td>{val(c.measurements?.term2?.weight)}</td>
                      <td>{val(c.measurements?.term2?.height)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>

              <section className="hpc-sec-section">
                <h3>
                  उपस्थिती नोंद (वार्षिक एकूण: {att.totalPresent} / {att.totalWorking}{" "}
                  दिवस · {att.overallPercentage}%)
                </h3>
                <div className="hpc-sec-attendance-split">
                  {renderAttendanceHalf(HPC_SECONDARY_MONTHS.slice(0, 6))}
                  {renderAttendanceHalf(HPC_SECONDARY_MONTHS.slice(6, 12))}
                </div>
                <p>
                  <strong>उपस्थिती कमी असल्यास कारणे:</strong> १.{" "}
                  {val(c.absenceReason1)} | २. {val(c.absenceReason2)}
                </p>
              </section>

              <section className="hpc-sec-section">
                <h3>आवड (मला यात रस आहे)</h3>
                <div className="hpc-class3-preview-tags">
                  {selectedInterests.length ? (
                    selectedInterests.map((label) => (
                      <span className="hpc-class3-preview-tag" key={label}>
                        ✓ {label}
                      </span>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </section>
            </div>
          );
        },
      },

      // PDF PAGE 3: भाग अ (२) — माझ्याबद्दल सर्व काही !, ध्येय निश्चिती, माझे शिकणे, शिक्षकांसाठी (Software Format)
      {
        id: "pdf-3",
        title: "भाग अ (२) — माझ्याबद्दल सर्व काही !",
        headerLabel: "",
        termLabel: "",
        render: () => {
          const c = aboutMe.content || {};
          return (
            <div className="hpc-class2-preview-content">
              <section className="hpc-sec-section">
                <h3>माझ्याबद्दल सर्व काही !</h3>
                <div className="hpc-class2-preview-pair-list">
                  {HPC_SECONDARY_ABOUT_ME_PROMPTS.map((p) => (
                    <div key={p.id}>
                      <strong>
                        {p.prefix} … {p.suffix}
                      </strong>
                      <span>{val(c[p.id])}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="hpc-sec-section">
                <h3>माझे ध्येय निश्चिती</h3>
                <div className="hpc-class3-preview-grid-2">
                  <div className="hpc-class3-preview-box">
                    <h4>माझे शैक्षणिक ध्येय</h4>
                    <div>कारण : {val(c.academicGoalReason)}</div>
                    <div>१. {val(c.academicGoalStep1)}</div>
                    <div>२. {val(c.academicGoalStep2)}</div>
                  </div>
                  <div className="hpc-class3-preview-box">
                    <h4>माझे वैयक्तिक ध्येय</h4>
                    <div>कारण : {val(c.personalGoalReason)}</div>
                    <div>१. {val(c.personalGoalStep1)}</div>
                    <div>२. {val(c.personalGoalStep2)}</div>
                  </div>
                </div>
              </section>

              <section className="hpc-sec-section">
                <h3>माझे शिकणे व शिक्षकांसाठी</h3>
                <div className="hpc-class3-preview-grid-2">
                  <div className="hpc-class3-preview-box">
                    <h4>शाळेत / शाळेबाहेर शिकलेल्या नवीन गोष्टी</h4>
                    <div>शाळेत: {val(c.schoolLearn1)}, {val(c.schoolLearn2)}, {val(c.schoolLearn3)}</div>
                    <div>शाळेबाहेर: {val(c.outsideLearn1)}, {val(c.outsideLearn2)}, {val(c.outsideLearn3)}</div>
                  </div>
                  <div className="hpc-class3-preview-box">
                    <h4>माझ्या शिक्षकांसाठी</h4>
                    <div>मदत हवी असलेले क्षेत्र: {val(c.teacherHelpWanted)}</div>
                    <div>शिक्षकांना सांगायची गोष्ट: {val(c.teacherShouldKnow)}</div>
                  </div>
                </div>
              </section>
            </div>
          );
        },
      },

      // PDF PAGE 4: भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक (Software Format)
      {
        id: "pdf-4",
        title: "भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक",
        headerLabel: "",
        termLabel: "",
        render: () => {
          const c = aspiration.content || {};
          return (
            <div className="hpc-class2-preview-content">
              <section className="hpc-sec-section">
                <h3>माझी महत्त्वाकांक्षा व दृष्टिकोन</h3>
                <div className="hpc-class2-preview-pair-list">
                  <div>
                    <strong>माझी महत्त्वाकांक्षा</strong>
                    <span>{val(c.myAspiration)}</span>
                  </div>
                </div>
                <div className="hpc-class3-preview-grid-2">
                  {HPC_SECONDARY_ASPIRATION_BOXES.map((box) => (
                    <div className="hpc-class3-preview-box" key={box.id}>
                      <h4>{box.marathi}</h4>
                      <div style={{ whiteSpace: "pre-wrap" }}>{val(c[box.id])}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="hpc-sec-section">
                <h3>मी करीन ...</h3>
                <div className="hpc-class2-preview-pair-list">
                  {HPC_SECONDARY_ASPIRATION_COMMITMENTS.map((item) => (
                    <div key={item.id}>
                      <strong>
                        {item.prefix} … {item.suffix}
                      </strong>
                      <span>{val(c[item.id])}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          );
        },
      },

      // PDF PAGE 5: भाग अ (४) — पालक-शिक्षक भागीदारी पत्रक (Software Format)
      {
        id: "pdf-5",
        title: "भाग अ (४) — पालक-शिक्षक भागीदारी पत्रक",
        headerLabel: "",
        termLabel: "",
        render: () => {
          const c = parentSheet.content || {};
          const selectedResources = HPC_SECONDARY_HOME_RESOURCES.filter(
            (res) => c.homeResources?.[res.id]
          ).map((res) => res.marathi);
          const selectedNeeds = HPC_SECONDARY_SUPPORT_NEEDS.filter(
            (need) => c.supportNeeds?.[need.id]
          ).map((need) =>
            need.id === "other" && c.otherSupportNeed
              ? `${need.marathi}: ${c.otherSupportNeed}`
              : need.marathi
          );
          return (
            <div className="hpc-class2-preview-content">
              <section className="hpc-sec-section">
                <h3>घरी उपलब्ध असलेली साधने</h3>
                <div className="hpc-class3-preview-tags">
                  {selectedResources.length ? (
                    selectedResources.map((label) => (
                      <span className="hpc-class3-preview-tag" key={label}>
                        ✓ {label}
                      </span>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                  {c.otherResources ? (
                    <span className="hpc-class3-preview-tag">इतर: {c.otherResources}</span>
                  ) : null}
                </div>
              </section>

              <section className="hpc-sec-section">
                <h3>माझ्या मुलाला समजून घेणे</h3>
                <table className="hpc-class2-preview-table">
                  <thead>
                    <tr>
                      <th>प्रश्नावली</th>
                      <th>पालकांचा प्रतिसाद</th>
                    </tr>
                  </thead>
                  <tbody>
                    {HPC_SECONDARY_PARENT_QUESTIONS.map((q) => {
                      const selectedOpt = HPC_SECONDARY_PARENT_SCALE.find(
                        (opt) => opt.id === c.understandingChild?.[q.id]
                      );
                      return (
                        <tr key={q.id}>
                          <td>{q.marathi}</td>
                          <td>{selectedOpt ? selectedOpt.marathiTitle : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section className="hpc-sec-section">
                <h3>शाळेत साहाय्याची गरज व घरचा आधार</h3>
                <div className="hpc-class3-preview-tags">
                  {selectedNeeds.length ? (
                    selectedNeeds.map((label) => (
                      <span className="hpc-class3-preview-tag" key={label}>
                        ✓ {label}
                      </span>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
                <div className="hpc-class3-preview-box">
                  <h4>शिक्षकांशी चर्चेनुसार घरी करावयाचे साहाय्य</h4>
                  <div>{val(c.parentHomeSupportNote)}</div>
                </div>
              </section>
            </div>
          );
        },
      },
    ];

    // PDF PAGES 6–41: भाग ब — 9 Subjects × 4 Compact Term 1 & 2 A4 Pages = 36 Sheets
    let pdfNum = 6;
    const renderApproachTags = (fw) => (
      <div className="hpc-class3-preview-tags hpc-sec-tags-compact">
        {HPC_SECONDARY_APPROACH_OPTIONS.filter(
          (opt) => fw.approaches?.[opt.id]
        ).map((opt) => (
          <span className="hpc-class3-preview-tag" key={opt.id}>
            ✓ {opt.marathi}
            {opt.id === "otherApproach" && fw.otherApproach
              ? `: ${fw.otherApproach}`
              : ""}
          </span>
        ))}
        {HPC_SECONDARY_APPROACH_OPTIONS.every(
          (opt) => !fw.approaches?.[opt.id]
        ) ? (
          <span>—</span>
        ) : null}
      </div>
    );

    const renderOptionTags = (options, selectedMap, otherText) => (
      <div className="hpc-class3-preview-tags hpc-sec-tags-compact">
        {options.filter((opt) => selectedMap?.[opt.id]).map((opt) => (
          <span className="hpc-class3-preview-tag" key={opt.id}>
            ✓ {opt.marathi}
            {opt.id === "other" && otherText ? `: ${otherText}` : ""}
          </span>
        ))}
        {options.every((opt) => !selectedMap?.[opt.id]) ? <span>—</span> : null}
      </div>
    );

    const renderProgressStatements = (dict, selectedMap) => {
      const chosen = (dict || []).filter((st) => Boolean(selectedMap?.[st.id]));
      if (!chosen.length) return "—";
      return (
        <ul className="hpc-sec-compact-list">
          {chosen.map((st) => (
            <li key={st.id}>✓ {st.marathi}</li>
          ))}
        </ul>
      );
    };

    HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.forEach((subj, subjIdx) => {
      const page1 = pageMap[`${subj.id}-term-1`] || {};
      const page2 = pageMap[`${subj.id}-term-2`] || {};
      const c1 = page1.content || {};
      const c2 = page2.content || {};
      const fw1 = page1.subjectFramework || {};
      const fw2 = page2.subjectFramework || {};
      const rubric =
        Object.keys(page1.effectiveRubric || {}).length > 0
          ? page1.effectiveRubric
          : page2.effectiveRubric || {};
      const wheel1 = getSubjectSessionWheelLevels(c1);
      const wheel2 = getSubjectSessionWheelLevels(c2);

      // SUB-PAGE A (Term 1 & Term 2): रचनात्मक मूल्यमापन आराखडा + मूल्यमापन रुब्रिक
      list.push({
        id: `pdf-${pdfNum++}`,
        title: `${subj.marathiTitle} — रचनात्मक मूल्यमापन आराखडा व रुब्रिक (सत्र १ व २)`,
        headerLabel: subj.marathiTitle,
        termLabel: "सत्र १ व २",
        render: () => (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>
                {subjIdx === 0 ? "भाग ब · " : ""}
                रचनात्मक मूल्यमापन आराखडा (सत्र १ व सत्र २)
              </h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "22%" }}>घटक · {subj.marathiTitle}</th>
                    <th style={{ width: "39%" }}>सत्र १</th>
                    <th style={{ width: "39%" }}>सत्र २</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>अभ्यासक्रमाची ध्येये</th>
                    <td>{val(fw1.curricularGoals)}</td>
                    <td>{val(fw2.curricularGoals)}</td>
                  </tr>
                  <tr>
                    <th>क्षमता</th>
                    <td>{val(fw1.competencies)}</td>
                    <td>{val(fw2.competencies)}</td>
                  </tr>
                  <tr>
                    <th>अध्ययन निष्पत्ती</th>
                    <td>{val(fw1.learningOutcomes)}</td>
                    <td>{val(fw2.learningOutcomes)}</td>
                  </tr>
                  <tr>
                    <th>उपक्रमाचा दृष्टिकोन</th>
                    <td>{renderApproachTags(fw1)}</td>
                    <td>{renderApproachTags(fw2)}</td>
                  </tr>
                  <tr>
                    <th>उपक्रम</th>
                    <td>{val(fw1.activityDescription)}</td>
                    <td>{val(fw2.activityDescription)}</td>
                  </tr>
                  <tr>
                    <th>मूल्यमापन</th>
                    <td>{val(fw1.assessmentMethod)}</td>
                    <td>{val(fw2.assessmentMethod)}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="hpc-sec-section">
              <h3>मूल्यमापन रुब्रिक ({classConfig.classMarathiTitle})</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "16%" }}>क्षमता</th>
                    {HPC_SECONDARY_LEVELS.map((lvl) => (
                      <th key={lvl.id}>{lvl.marathiTitle}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => {
                    const sel1 = c1.teacherRatings?.[cap.id];
                    const sel2 = c2.teacherRatings?.[cap.id];
                    return (
                      <tr key={cap.id}>
                        <th>
                          {subj.capabilityLabels?.[cap.id] || cap.marathiTitle}
                        </th>
                        {HPC_SECONDARY_LEVELS.map((lvl) => {
                          const isT1 = sel1 === lvl.id;
                          const isT2 = sel2 === lvl.id;
                          const isAny = isT1 || isT2;
                          const rubricText =
                            page1.effectiveRubric?.[cap.id]?.[lvl.id] ||
                            page2.effectiveRubric?.[cap.id]?.[lvl.id] ||
                            rubric?.[cap.id]?.[lvl.id];
                          return (
                            <td
                              key={lvl.id}
                              style={{
                                background: isAny ? "#eff6ff" : "#fff",
                                fontWeight: isAny ? 700 : 400,
                              }}
                            >
                              <div>{val(rubricText)}</div>
                              {isAny ? (
                                <div className="hpc-sec-rubric-badges">
                                  {isT1 ? (
                                    <span className="hpc-sec-term-badge">✓ सत्र १</span>
                                  ) : null}
                                  {isT2 ? (
                                    <span className="hpc-sec-term-badge hpc-sec-term-badge-alt">
                                      ✓ सत्र २
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>
        ),
      });

      // SUB-PAGE B (Term 1 & Term 2): विद्यार्थ्याचे स्वयं-चिंतन, प्रगती कोष्टक व माझे शिकणे
      list.push({
        id: `pdf-${pdfNum++}`,
        title: `${subj.marathiTitle} — विद्यार्थ्याचे स्वयं-चिंतन व माझे शिकणे (सत्र १ व २)`,
        headerLabel: subj.marathiTitle,
        termLabel: "सत्र १ व २",
        render: () => (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>विद्यार्थ्याचे स्वयं-चिंतन (सत्र १ व सत्र २)</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th>स्वयं-चिंतन विधान</th>
                    <th style={{ width: "22%" }}>सत्र १</th>
                    <th style={{ width: "22%" }}>सत्र २</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_SELF_REFLECTION_QUESTIONS.map((q) => {
                    const opt1 = HPC_SECONDARY_SELF_REFLECTION_SCALE.find(
                      (opt) => opt.id === c1.selfReflection?.[q.id]
                    );
                    const opt2 = HPC_SECONDARY_SELF_REFLECTION_SCALE.find(
                      (opt) => opt.id === c2.selfReflection?.[q.id]
                    );
                    return (
                      <tr key={q.id}>
                        <td>{q.marathi}</td>
                        <td>
                          {opt1 ? (
                            <span className="hpc-class3-preview-tag">
                              ✓ {opt1.marathiTitle}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {opt2 ? (
                            <span className="hpc-class3-preview-tag">
                              ✓ {opt2.marathiTitle}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <section className="hpc-sec-section">
              <h3>माझे प्रगती कोष्टक (सत्र १ व सत्र २)</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "22%" }}>क्षमता</th>
                    <th>सत्र १ (नोंदवलेली विधाने)</th>
                    <th>सत्र २ (नोंदवलेली विधाने)</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      <td>
                        {renderProgressStatements(
                          HPC_SECONDARY_SELF_STATEMENTS[cap.id],
                          c1.selfProgressStatements
                        )}
                      </td>
                      <td>
                        {renderProgressStatements(
                          HPC_SECONDARY_SELF_STATEMENTS[cap.id],
                          c2.selfProgressStatements
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th>विधानांची संख्या</th>
                    <td style={{ fontWeight: 700 }}>
                      जाणीवजागृती: {wheel1.studentScores.awareness.count} | संवेदनशीलता:{" "}
                      {wheel1.studentScores.sensitivity.count} | सर्जनशीलता:{" "}
                      {wheel1.studentScores.creativity.count}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      जाणीवजागृती: {wheel2.studentScores.awareness.count} | संवेदनशीलता:{" "}
                      {wheel2.studentScores.sensitivity.count} | सर्जनशीलता:{" "}
                      {wheel2.studentScores.creativity.count}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="hpc-sec-section">
              <h3>माझे शिकणे (सत्र १ व सत्र २)</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "28%" }}>मुद्दा</th>
                    <th>सत्र १</th>
                    <th>सत्र २</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>हा उपक्रम केल्याने मी शिकलो/शिकले</th>
                    <td>{val(c1.selfLearnedText)}</td>
                    <td>{val(c2.selfLearnedText)}</td>
                  </tr>
                  <tr>
                    <th>या उपक्रमातील सर्वात रंजक गोष्ट</th>
                    <td>{val(c1.selfInterestingPart)}</td>
                    <td>{val(c2.selfInterestingPart)}</td>
                  </tr>
                  <tr>
                    <th>सराव आवश्यक विषय / भाग</th>
                    <td>{val(c1.selfNeedPractice)}</td>
                    <td>{val(c2.selfNeedPractice)}</td>
                  </tr>
                  <tr>
                    <th>मदतीची गरज</th>
                    <td>{val(c1.selfNeedHelp)}</td>
                    <td>{val(c2.selfNeedHelp)}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        ),
      });

      // SUB-PAGE C (Term 1 & Term 2): सहाध्यायी अभिप्राय व प्रगती कोष्टक
      list.push({
        id: `pdf-${pdfNum++}`,
        title: `${subj.marathiTitle} — सहाध्यायी अभिप्राय व प्रगती (सत्र १ व २)`,
        headerLabel: subj.marathiTitle,
        termLabel: "सत्र १ व २",
        render: () => (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>सहाध्यायी अभिप्राय (सत्र १ व सत्र २)</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "26%" }}>तपशील</th>
                    <th>सत्र १</th>
                    <th>सत्र २</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>माझे नाव / सहाध्यायाचे नाव</th>
                    <td>
                      {val(c1.peerMyName)} / {val(c1.peerStudentName)}
                    </td>
                    <td>
                      {val(c2.peerMyName)} / {val(c2.peerStudentName)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th>सहाध्यायी अभिप्राय विधान</th>
                    <th style={{ width: "22%" }}>सत्र १</th>
                    <th style={{ width: "22%" }}>सत्र २</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_PEER_REFLECTION_QUESTIONS.map((q) => {
                    const opt1 = HPC_SECONDARY_PEER_REFLECTION_SCALE.find(
                      (opt) => opt.id === c1.peerReflection?.[q.id]
                    );
                    const opt2 = HPC_SECONDARY_PEER_REFLECTION_SCALE.find(
                      (opt) => opt.id === c2.peerReflection?.[q.id]
                    );
                    return (
                      <tr key={q.id}>
                        <td>{q.marathi}</td>
                        <td>
                          {opt1 ? (
                            <span className="hpc-class3-preview-tag">
                              ✓ {opt1.marathiTitle}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {opt2 ? (
                            <span className="hpc-class3-preview-tag">
                              ✓ {opt2.marathiTitle}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <section className="hpc-sec-section">
              <h3>माझ्या सहाध्यायाचे प्रगती कोष्टक (सत्र १ व सत्र २)</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th style={{ width: "22%" }}>क्षमता</th>
                    <th>सत्र १ (नोंदवलेली विधाने)</th>
                    <th>सत्र २ (नोंदवलेली विधाने)</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      <td>
                        {renderProgressStatements(
                          HPC_SECONDARY_PEER_STATEMENTS[cap.id],
                          c1.peerProgressStatements
                        )}
                      </td>
                      <td>
                        {renderProgressStatements(
                          HPC_SECONDARY_PEER_STATEMENTS[cap.id],
                          c2.peerProgressStatements
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th>विधानांची संख्या</th>
                    <td style={{ fontWeight: 700 }}>
                      जाणीवजागृती: {wheel1.peerScores.awareness.count} | संवेदनशीलता:{" "}
                      {wheel1.peerScores.sensitivity.count} | सर्जनशीलता:{" "}
                      {wheel1.peerScores.creativity.count}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      जाणीवजागृती: {wheel2.peerScores.awareness.count} | संवेदनशीलता:{" "}
                      {wheel2.peerScores.sensitivity.count} | सर्जनशीलता:{" "}
                      {wheel2.peerScores.creativity.count}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <tbody>
                  <tr>
                    <th style={{ width: "26%" }}>सहाध्यायाला सराव आवश्यक भाग</th>
                    <td>{val(c1.peerNeedPractice)}</td>
                    <td>{val(c2.peerNeedPractice)}</td>
                  </tr>
                  <tr>
                    <th>सहाध्यायाला मदतीची गरज</th>
                    <td>{val(c1.peerNeedHelp)}</td>
                    <td>{val(c2.peerNeedHelp)}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="hpc-sec-section hpc-sec-section-plain">
              <div className="hpc-class3-preview-box">
                <h4>समग्र प्रगती सारांश निकष (शिक्षकांच्या संदर्भासाठी)</h4>
                <div>
                  विद्यार्थी व सहाध्यायी कोष्टकातील प्रत्येक क्षमतेच्या ६ उप-घटकांवर आधारित स्तर: प्रारंभिक (०, १, २) · प्रवीण (३, ४) · प्रगत (५, ६).
                </div>
              </div>
            </section>
          </div>
        ),
      });

      // SUB-PAGE D (Term 1 & Term 2): शिक्षकांचा अभिप्राय + दोन्ही सत्र प्रगती चक्र
      list.push({
        id: `pdf-${pdfNum++}`,
        title: `${subj.marathiTitle} — शिक्षकांचा अभिप्राय व प्रगती चक्र (सत्र १ व २)`,
        headerLabel: subj.marathiTitle,
        termLabel: "सत्र १ व २",
        render: () => (
          <div className="hpc-class2-preview-content hpc-sec-dual-wheel-page">
            <h3>शिक्षकांचा अभिप्राय व विद्यार्थ्याचे प्रगती चक्र (सत्र १ व सत्र २)</h3>
            <div className="hpc-preview-subblock-stack">
              {[
                { label: "सत्र १", c: c1, wheel: wheel1, alt: false },
                { label: "सत्र २", c: c2, wheel: wheel2, alt: true },
              ].map((termItem) => (
                <section className="hpc-sec-subblock-card" key={termItem.label}>
                  <div
                    className={`hpc-sec-subblock-head${
                      termItem.alt ? " hpc-sec-subblock-head-alt" : ""
                    }`}
                  >
                    <strong>{subj.marathiTitle} — शिक्षकांचा अभिप्राय</strong>
                    <span>{termItem.label}</span>
                  </div>
                  <div className="hpc-sec-subblock-body hpc-sec-dual-wheel-body">
                    <HpcProgressWheel
                      levelsByCapability={termItem.wheel.levelsByCapability}
                      studentScores={termItem.wheel.studentScores}
                      peerScores={termItem.wheel.peerScores}
                      compact
                      subjectTitle={`${subj.marathiTitle} (${termItem.label})`}
                    />
                    <div className="hpc-sec-teacher-notes-grid">
                      <div className="hpc-class3-preview-box">
                        <h4>बलस्थाने</h4>
                        {renderOptionTags(
                          HPC_SECONDARY_STRENGTH_OPTIONS,
                          termItem.c.strengths,
                          termItem.c.otherStrength
                        )}
                      </div>
                      <div className="hpc-class3-preview-box">
                        <h4>यशातील अडथळे</h4>
                        {renderOptionTags(
                          HPC_SECONDARY_BARRIER_OPTIONS,
                          termItem.c.barriers,
                          termItem.c.otherBarrier
                        )}
                      </div>
                      <div className="hpc-class3-preview-box">
                        <h4>पुढील प्रगतीसाठी मार्गदर्शन योजना</h4>
                        <div>{val(termItem.c.teacherSupportPlan)}</div>
                      </div>
                      <div className="hpc-class3-preview-box">
                        <h4>शिक्षकाची निरीक्षणे व शिफारशी</h4>
                        <div>{val(termItem.c.teacherObservations)}</div>
                      </div>
                    </div>
                  </div>
                </section>
              ))}
            </div>
          </div>
        ),
      });
    });

    // भाग क — शैक्षणिक वर्षाचा सारांश (Pages 42–44: 3 subjects per A4 page, Page 45: Overall)
    [
      [0, 3],
      [3, 6],
      [6, 9],
    ].forEach(([startIdx, endIdx], blockIdx) => {
      const group = HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.slice(startIdx, endIdx);
      list.push({
        id: `pdf-${42 + blockIdx}`,
        title: "भाग क — शैक्षणिक वर्षाचा सारांश",
        headerLabel: "",
        termLabel: "",
        render: () => {
          const sumContent = summaryPage.content || {};
          return (
            <div className="hpc-class2-preview-content hpc-sec-summary-compact">
              {blockIdx === 0 ? (
                <>
                  <h3>भाग क — शैक्षणिक वर्षाचा सारांश</h3>
                  <p style={{ fontSize: "12px", color: "#475569", margin: "0 0 2px" }}>
                    योग्य कामगिरी स्तर वर्णक व संपूर्ण शैक्षणिक वर्षातील कामगिरीच्या आधारे विषय-निहाय निरीक्षण नोंद.
                  </p>
                </>
              ) : null}
              {group.map((subj) => {
                const subjRow = sumContent.subjects?.[subj.id] || {};
                const levels = subjRow.capabilityLevels || {};
                return (
                  <div key={subj.id} className="hpc-sec-summary-block">
                    <table className="hpc-class2-preview-table hpc-sec-table-compact">
                      <thead>
                        <tr>
                          <th colSpan={2}>{subj.marathiTitle}</th>
                          {HPC_SECONDARY_LEVELS.map((lvl) => (
                            <th key={lvl.id}>
                              <GaugeBadge
                                levelId={lvl.id}
                                label={lvl.marathiTitle}
                              />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {HPC_SECONDARY_CAPABILITIES.map((cap, cIdx) => (
                          <tr key={cap.id}>
                            {cIdx === 0 ? (
                              <th rowSpan={3} style={{ width: "14%" }}>
                                क्षमता
                              </th>
                            ) : null}
                            <th style={{ width: "22%" }}>{cap.marathiTitle}</th>
                            {HPC_SECONDARY_LEVELS.map((lvl) => (
                              <td
                                key={lvl.id}
                                style={{
                                  textAlign: "center",
                                  fontWeight: levels[cap.id] === lvl.id ? 700 : 400,
                                  color:
                                    levels[cap.id] === lvl.id
                                      ? "#0b5cab"
                                      : "#64748b",
                                }}
                              >
                                {levels[cap.id] === lvl.id ? "✓ निवडलेला" : "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="hpc-class3-preview-box">
                      <h4>निरीक्षण नोंद — {subj.marathiTitle}</h4>
                      <div>{val(subjRow.observation)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        },
      });
    });

    // भाग क — एकूण शैक्षणिक सारांश (Page 45)
    list.push({
      id: "pdf-45",
      title: "भाग क — एकूण शैक्षणिक सारांश",
      headerLabel: "",
      termLabel: "",
      render: () => {
        const sumContent = summaryPage.content || {};
        const overall = sumContent.overall || {};
        const levels = overall.capabilityLevels || {};
        return (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>भाग क — एकूण शैक्षणिक सारांश</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th colSpan={2}>एकूण</th>
                    {HPC_SECONDARY_LEVELS.map((lvl) => (
                      <th key={lvl.id}>
                        <GaugeBadge levelId={lvl.id} label={lvl.marathiTitle} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HPC_SECONDARY_CAPABILITIES.map((cap, idx) => (
                    <tr key={cap.id}>
                      {idx === 0 ? (
                        <th rowSpan={3} style={{ width: "14%" }}>
                          क्षमता
                        </th>
                      ) : null}
                      <th style={{ width: "22%" }}>{cap.marathiTitle}</th>
                      {HPC_SECONDARY_LEVELS.map((lvl) => (
                        <td
                          key={lvl.id}
                          style={{
                            textAlign: "center",
                            fontWeight: levels[cap.id] === lvl.id ? 700 : 400,
                            color:
                              levels[cap.id] === lvl.id ? "#0b5cab" : "#64748b",
                          }}
                        >
                          {levels[cap.id] === lvl.id ? "✓ निवडलेला" : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="hpc-class3-preview-box">
                <h4>एकूण वार्षिक निरीक्षण नोंद</h4>
                <div>{val(overall.observation)}</div>
              </div>
            </section>
          </div>
        );
      },
    });

    // HPC द्वारे मिळवलेले श्रेयांक — इयत्ता-निहाय विषय श्रेयांक तक्ता (Page 46)
    list.push({
      id: "pdf-46",
      title: `HPC द्वारे मिळवलेले श्रेयांक — ${classConfig.classMarathiTitle}`,
      headerLabel: "",
      termLabel: "",
      render: () => {
        const c = creditsPage.content || {};
        const creditTableHeading = String(
          classConfig.subjectCreditTableTitle || ""
        )
          .replace(/\s*—\s*तक्ता\s*[०-९\d]+/u, "")
          .trim();
        return (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>{creditTableHeading}</h3>
              <table className="hpc-class2-preview-table hpc-sec-table-balanced">
                <thead>
                  <tr>
                    <th>क्र.</th>
                    <th>अध्ययन मानक (स्तंभ १)</th>
                    <th>HPC पूर्ण केल्याने मिळवलेले श्रेयांक (७०%) स्तंभ २</th>
                    <th>राष्ट्रीय श्रेयांक आराखडा स्तर स्तंभ ३</th>
                    <th>श्रेयांक-गुण स्तंभ ४ (स्तंभ २ × स्तंभ ३)</th>
                    <th>विद्यार्थ्याने मिळवलेले श्रेयांक-गुण स्तंभ ५</th>
                  </tr>
                </thead>
                <tbody>
                  {(classConfig.subjectCreditTable || []).map((row) => {
                    const customRow = c.customCreditRows?.[row.subjectId] || {};
                    const isVerified = classConfig.creditStatus === "verified";
                    return (
                      <tr key={row.subjectId}>
                        <td style={{ textAlign: "center" }}>{row.srNo}</td>
                        <td>{row.learningStandard}</td>
                        <td style={{ textAlign: "center" }}>
                          {isVerified
                            ? row.hpcCredits70
                            : val(customRow.hpcCredits70)}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {isVerified
                            ? row.ncfLevel
                            : val(customRow.ncfLevel)}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {isVerified
                            ? row.creditPoints
                            : val(customRow.creditPoints)}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {val(c.earnedCreditPoints?.[row.subjectId])}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>
        );
      },
    });

    // संदर्भ टीप व पुष्टीकरण (Page 47)
    list.push({
      id: "pdf-47",
      title: `श्रेयांक संदर्भ टीप व प्रमाणन — ${classConfig.classMarathiTitle}`,
      headerLabel: "",
      termLabel: "",
      render: () => {
        const c = creditsPage.content || {};
        return (
          <div className="hpc-class2-preview-content">
            <section className="hpc-sec-section">
              <h3>
                {classConfig.classMarathiTitle} — श्रेयांक संदर्भ टीप व अंतिम पुष्टी
              </h3>
              <div className="hpc-class3-preview-box">
                <h4>टीप</h4>
                <ul style={{ margin: "6px 0", paddingLeft: "18px", lineHeight: 1.7 }}>
                  {HPC_SECONDARY_CREDIT_NOTES.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="hpc-sec-section">
              <h3>नोंद व पडताळणी तपशील</h3>
              <div className="hpc-class2-preview-pair-list">
                <div>
                  <span>इयत्ता</span>
                  <strong>
                    {classConfig.classMarathiTitle} ({classConfig.referenceStageMarathi})
                  </strong>
                </div>
                <div>
                  <span>श्रेयांक नोंद स्थिती</span>
                  <strong>
                    {classConfig.creditStatus === "verified"
                      ? "सत्यापित (NCF संदर्भ तक्त्यानुसार)"
                      : "प्रलंबित / संपादनयोग्य"}
                  </strong>
                </div>
                <div>
                  <span>अंतिम पडताळणी</span>
                  <strong>{c.confirmed ? "✓ पूर्ण तपासलेले" : "प्रलंबित"}</strong>
                </div>
                {c.notes ? (
                  <div>
                    <span>विशेष नोंद</span>
                    <strong>{c.notes}</strong>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="hpc-sec-section hpc-sec-section-plain hpc-sec-signatures-wrap">
              <div className="hpc-sec-signatures">
                <div>
                  <span />
                  <strong>वर्गशिक्षक स्वाक्षरी</strong>
                </div>
                <div className="hpc-sec-sig-principal">
                  <small className="hpc-sec-stamp">शिक्का</small>
                  <span />
                  <strong>मुख्याध्यापक स्वाक्षरी व शिक्का</strong>
                </div>
                <div>
                  <span />
                  <strong>पालक स्वाक्षरी</strong>
                </div>
              </div>
            </section>
          </div>
        );
      },
    });

    const resolveSecondarySectionId = (item) => {
      if (item.id === "pdf-1") return "studentIntroduction";
      if (item.id === "pdf-2") return "generalInformation";
      if (item.id === "pdf-3") return "allAboutMeAndGoals";
      if (item.id === "pdf-4") return "aspirationSheet";
      if (item.id === "pdf-5") return "parentPartnership";
      if (item.headerLabel) {
        const matchedSubj = HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.find(
          (subj) => subj.marathiTitle === item.headerLabel
        );
        if (matchedSubj) return matchedSubj.sectionId;
      }
      if (
        item.title?.includes("शैक्षणिक वर्षाचा सारांश") ||
        item.title?.includes("एकूण शैक्षणिक सारांश")
      ) {
        return "academicYearSummary";
      }
      return "ncfCredits";
    };

    return list.map((item) => {
      const sectionId = resolveSecondarySectionId(item);
      const secPages = pages.filter((p) => p.sectionId === sectionId);
      let itemStatus = "Pending";
      if (
        item.headerLabel &&
        (item.termLabel === "सत्र १" || item.termLabel === "सत्र २")
      ) {
        const termKey = item.termLabel === "सत्र १" ? "term-1" : "term-2";
        const subj = HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.find(
          (s) => s.marathiTitle === item.headerLabel
        );
        const subjPage = subj ? pageMap[`${subj.id}-${termKey}`] : null;
        itemStatus = subjPage?.status || "Pending";
      } else if (secPages.length && secPages.every((p) => p.status === "Completed")) {
        itemStatus = "Completed";
      } else if (secPages.some((p) => p.status && p.status !== "Pending")) {
        itemStatus = "In Progress";
      }
      return {
        ...item,
        sectionId,
        status: itemStatus,
        isCover: item.id === "pdf-1",
      };
    });
  }, [
    academicYear,
    classConfig,
    division,
    pageMap,
    pages,
    rollNumber,
    school,
    student,
    studentName,
  ]);

  const sectionStatuses = useMemo(
    () =>
      HPC_CLASS7_TO_10_PROFILE_SECTIONS.map((section) => {
        const secPages = pages.filter((p) => p.sectionId === section.id);
        const status =
          secPages.length && secPages.every((p) => p.status === "Completed")
            ? "Completed"
            : secPages.some((p) => p.status && p.status !== "Pending")
              ? "In Progress"
              : "Pending";
        return {
          ...section,
          status,
        };
      }),
    [pages]
  );

  const visibleSheets = fullPreview
    ? sheets
    : sheets.slice(currentSheet - 1, currentSheet);

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  const downloadPdf = async () => {
    setExportError("");
    setExportProgress("");
    setExporting(true);
    const previousFullPreview = fullPreview;
    setFullPreview(true);
    try {
      await new Promise((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        )
      );
      const pagesContainer = document.querySelector(".hpc-sec-preview-pages");
      const sheetNodes = Array.from(
        document.querySelectorAll(".hpc-sec-preview-pages .hpc-sec-preview-sheet")
      );
      if (!pagesContainer || sheetNodes.length !== sheets.length) {
        throw new Error(
          `The complete ${sheets.length}-page Class ${parsedClassNumber} HPC preview is unavailable.`
        );
      }

      const safeName = `${studentName}-${academicYear || "HPC"}`
        .replace(/[<>:"/\\|?*]+/g, "-")
        .replace(/\s+/g, "-");
      const filename = `${safeName}-Class-${parsedClassNumber}-HPC.pdf`;

      const { default: html2canvas } = await import("html2canvas");
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      pagesContainer.scrollLeft = 0;
      pagesContainer.scrollTop = 0;
      const useVectorBorder = typeof pdf.rect === "function";

      for (let i = 0; i < sheetNodes.length; i += 1) {
        if (i === 0 || (i + 1) % 10 === 0 || i === sheetNodes.length - 1) {
          setExportProgress(
            `Generating page ${i + 1} of ${sheetNodes.length}…`
          );
        }
        const canvas = await html2canvas(
          sheetNodes[i],
          buildHpcHtml2CanvasOptions(
            sheetNodes[i],
            ".hpc-sec-preview-pages",
            useVectorBorder
          )
        );
        appendHpcCanvasToPdf(pdf, canvas, i === 0, {
          quality: 0.92,
          fitSinglePageThreshold: 1.15,
        });
        if (i % 10 === 9) {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      pdf.save(filename);
    } catch (error) {
      console.error("Unable to generate Class 7–10 HPC PDF:", error);
      setExportError(
        language === "English"
          ? error.message ||
              "The PDF could not be generated. Try Print HPC and choose Save as PDF."
          : "PDF तयार करता आला नाही. HPC छापा निवडून Save as PDF वापरून पहा."
      );
    } finally {
      setExportProgress("");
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
        <section className="hpc-loading" role="status">
          Loading Class {parsedClassNumber || ""} HPC preview…
        </section>
      </main>
    );
  }
  if (!isSupportedPreview || !classConfig) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>This HPC preview is only available for Classes 7, 8, 9, and 10</h1>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-preview-page hpc-class2-preview-page hpc-sec-preview-page">
      <section className="hpc-preview-controls hpc-class2-preview-controls">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft /> Back to Student Profile
        </button>
        <div className="hpc-preview-control-actions">
          <button type="button" onClick={() => setFullPreview((v) => !v)}>
            {fullPreview ? "Single Page" : "Full HPC Preview"}
          </button>
          <button type="button" onClick={downloadPdf} disabled={exporting}>
            <Download /> {exporting ? exportProgress || "Generating PDF…" : "Download PDF"}
          </button>
        </div>
      </section>

      {errorMessage ? (
        <p className="hpc-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {exportError ? (
        <p className="hpc-error" role="alert">
          {exportError}
        </p>
      ) : null}

      <header className="hpc-preview-header">
        <div>
          <span className="hpc-kicker">
            {classConfig.classTitle.toUpperCase()} ·{" "}
            {classConfig.referenceStageMarathi} · HOLISTIC PROGRESS CARD (
            {sheets.length} PAGES)
          </span>
          <h1>{studentName}</h1>
          <p>
            {className}
            {division ? ` · ${division}` : ""}
            {rollNumber ? ` · Roll No. ${rollNumber}` : ""}
            {academicYear ? ` · ${academicYear}` : ""}
          </p>
        </div>
        <div className="hpc-preview-progress">
          <strong>
            {sectionStatuses.filter((s) => s.status === "Completed").length}/
            {sectionStatuses.length} sections complete
          </strong>
          <div className="hpc-preview-progress-bar" aria-hidden="true">
            <span
              style={{
                width: `${Math.round(
                  (sectionStatuses.filter((s) => s.status === "Completed")
                    .length /
                    Math.max(sectionStatuses.length, 1)) *
                    100
                )}%`,
              }}
            />
          </div>
          <span>
            {sectionStatuses.filter((s) => s.status !== "Completed").length
              ? `${
                  sectionStatuses.filter((s) => s.status !== "Completed").length
                } sections are pending or in progress.`
              : `All Class ${parsedClassNumber} sections are marked complete.`}
          </span>
        </div>
      </header>

      <nav
        className="hpc-preview-pagination"
        aria-label={`Class ${parsedClassNumber} page navigation`}
      >
        <button
          type="button"
          onClick={() => {
            setCurrentSheet((v) => Math.max(1, v - 1));
            setFullPreview(false);
          }}
          disabled={currentSheet === 1}
        >
          <ChevronLeft /> Previous Page
        </button>
        <label>
          Page{" "}
          <select
            aria-label="Page number"
            value={currentSheet}
            onChange={(event) => {
              setCurrentSheet(Number(event.target.value));
              setFullPreview(false);
            }}
          >
            {sheets.map((sheet, index) => (
              <option key={sheet.id} value={index + 1}>
                {index + 1} — {sheet.title}
              </option>
            ))}
          </select>{" "}
          of {sheets.length}
        </label>
        <button
          type="button"
          onClick={() => {
            setCurrentSheet((v) => Math.min(sheets.length, v + 1));
            setFullPreview(false);
          }}
          disabled={currentSheet === sheets.length}
        >
          Next Page <ChevronRight />
        </button>
      </nav>

      <div
        className={`hpc-preview-pages hpc-class2-preview-pages hpc-sec-preview-pages${
          fullPreview ? " hpc-preview-all-pages" : ""
        }`}
        style={{ "--hpc-preview-zoom": 1 }}
      >
        {visibleSheets.map((sheet, idx) => {
          const sheetNumber = fullPreview ? idx + 1 : currentSheet;
          return (
            <article
              className={`hpc-preview-sheet hpc-sec-preview-sheet${
                sheet.isCover ? " hpc-preview-sheet-cover" : ""
              }`}
              key={sheet.id}
              aria-label={`Page ${sheetNumber}: ${sheet.title}`}
            >
              {sheet.isCover ? (
                sheet.render()
              ) : (
                <>
                  <header className="hpc-preview-sheet-header">
                    <div className="hpc-preview-sheet-school">
                      {school.schoolLogo || school.logo ? (
                        <img src={school.schoolLogo || school.logo} alt="" />
                      ) : null}
                      <div>
                        <strong>{school.schoolName || "Digital School"}</strong>
                        <small>
                          Holistic Progress Card · {classConfig.classTitle}
                        </small>
                      </div>
                    </div>
                    <div className="hpc-preview-sheet-meta">
                      <strong>{studentName}</strong>
                      <span>
                        {className}
                        {division ? ` · ${division}` : ""}
                        {rollNumber ? ` · Roll ${rollNumber}` : ""}
                      </span>
                      <span>{academicYear}</span>
                    </div>
                  </header>
                  <div className="hpc-preview-sheet-title">
                    <span className="hpc-preview-section-badge">
                      विभाग {sheetNumber} / {sheets.length} · समग्र प्रगतिपत्रक (HPC) ·{" "}
                      {classConfig.referenceStageMarathi} · {classConfig.classMarathiTitle}
                    </span>
                    <span
                      className={`hpc-preview-page-status hpc-preview-status-${sheet.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {sheet.status === "Completed"
                        ? "पूर्ण"
                        : sheet.status === "In Progress"
                          ? "प्रगतीत"
                          : "प्रलंबित"}
                    </span>
                  </div>
                  <h2>{sheet.title}</h2>
                  <div className="hpc-preview-sheet-body">{sheet.render()}</div>
                  <footer className="hpc-preview-sheet-footer">
                    <span>{school.schoolCode || school.udiseNumber || ""}</span>
                    <span>
                      पृष्ठ {sheetNumber} / {sheets.length}
                    </span>
                    <span>
                      {classConfig.classMarathiTitle} · {academicYear}
                    </span>
                  </footer>
                </>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
};

export default HpcClass7To10Preview;
