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
  buildHpcCommonPages,
  calculateAttendanceTotals,
  getEffectiveSubjectRubric,
  getHpcClassAcademicConfig,
  getHpcCommonTemplate,
  HPC_COMMON_CAPABILITIES,
  HPC_COMMON_FOUR_SCALE,
  HPC_COMMON_HOME_RESOURCES,
  HPC_COMMON_INTEREST_OPTIONS,
  HPC_COMMON_LEVELS,
  HPC_COMMON_MONTHS,
  HPC_COMMON_PARENT_QUESTIONS,
  HPC_COMMON_PEER_FEEDBACK_QUESTIONS,
  HPC_COMMON_PROFILE_SECTIONS,
  HPC_COMMON_SCHOOL_FEELING_QUESTIONS,
  HPC_COMMON_SUBJECT_DEFINITIONS,
  HPC_COMMON_SUBJECT_SELF_QUESTIONS,
  HPC_COMMON_SUBJECT_SELF_SCALE,
  HPC_COMMON_SUPPORT_AREAS,
  isHpcCommonFormatClass,
  isHpcCommonOverallInfoComplete,
} from "./hpcClass3To6Config";
import "./HpcClass2.css";
import "./HpcClass3.css";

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

const fourScaleLabel = (id) =>
  HPC_COMMON_FOUR_SCALE.find((item) => item.id === id)?.marathiTitle || "—";

const subjectSelfLabel = (id) =>
  HPC_COMMON_SUBJECT_SELF_SCALE.find((item) => item.id === id)?.marathiTitle ||
  "—";

const levelLabel = (id) =>
  HPC_COMMON_LEVELS.find((item) => item.id === id)?.marathiTitle || "—";

const HpcCommonPreview = ({ user }) => {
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
  const [currentSheet, setCurrentSheet] = useState(1);

  const isAdmin =
    user?.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  const decodedStudentKey = decodeURIComponent(studentKey || "");
  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isSupportedCommonPreview = isHpcCommonFormatClass(parsedClassNumber);
  const classConfig = getHpcClassAcademicConfig(parsedClassNumber);

  const studentName =
    getStudentName(student) ||
    record?.studentName ||
    studentNameParam ||
    "Student";
  const className =
    student?.currentClass || classConfig?.classTitle || `Class ${parsedClassNumber}`;
  const division = student?.division || "";
  const rollNumber =
    student?.rollNo || student?.registerNo || student?.srNo || "";

  const pages = useMemo(
    () =>
      isSupportedCommonPreview
        ? buildHpcCommonPages(record, template || {}, parsedClassNumber)
        : [],
    [isSupportedCommonPreview, parsedClassNumber, record, template]
  );

  const pageMap = useMemo(
    () => Object.fromEntries(pages.map((p) => [p.id, p])),
    [pages]
  );

  const sheets = useMemo(() => {
    if (!classConfig) return [];
    const intro = pageMap["student-introduction"] || {};
    const genInfo = pageMap["general-information"] || {};
    const aboutMe = pageMap["about-me"] || {};
    const selfPeer = pageMap["self-and-peer-feedback"] || {};
    const summaryPage = pageMap["academic-year-summary"] || {};
    const creditsPage = pageMap["ncf-credits"] || {};

    const list = [
      {
        id: "sheet-intro",
        title: "विद्यार्थी परिचय पत्र",
        sessionTitle: "Student Introduction",
        status: intro.status || "Pending",
        render: () => {
          const c = intro.content || {};
          const photo =
            c.photo ||
            student?.stdPhoto ||
            student?.photoUrl ||
            student?.photo;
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
          const coverGr = c.grNumber || student?.grNo || student?.registerNo;
          const coverYear = c.academicYear || academicYear;
          const coverSchoolLogo = school.schoolLogo || school.logo || "";
          const completedCount = pages.filter((p) => p.status === "Completed").length;

          return (
            <div className="hpc-cover-v3 hpc-common-cover">
              <header className="hpc-cover-v3-masthead">
                <div className="hpc-cover-v3-masthead-left">
                  <span className="hpc-cover-v3-kicker">
                    NEP 2020 · PARAKH · {classConfig.stageTitle.toUpperCase()}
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
                  {classConfig.stageMarathiTitle} · {classConfig.classMarathiTitle}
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
                        पूर्ण पृष्ठे : {completedCount}/{pages.length}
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
                      <td>{classConfig.stageMarathiTitle}</td>
                      <th>UDISE / संकेतांक</th>
                      <td>{val(school.udiseNumber || school.schoolCode)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>

              <section className="hpc-cover-v3-domains" aria-label="अध्ययन विषय क्षेत्रे">
                <div className="hpc-cover-v3-domains-label">
                  {classConfig.classMarathiTitle} · ६ प्रमुख विषय मूल्यांकन क्षेत्रे
                </div>
                <div className="hpc-cover-v3-domain-list">
                  {classConfig.subjects.map((subj, idx) => (
                    <div className="hpc-cover-v3-domain-chip" key={subj.id}>
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      <strong>{subj.marathiTitle}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="hpc-cover-v3-footer">
                <span>{coverSchool}</span>
                <span>
                  समग्र प्रगतिपत्रक (HPC) · पृष्ठ 1 / {list.length}
                </span>
                <span>{val(coverYear)}</span>
              </footer>
            </div>
          );
        },
      },
      {
        id: "sheet-gen-details",
        title: "भाग अ (१) — विद्यार्थी सर्वसाधारण माहिती",
        sessionTitle: "School, Student, Family & Measurements",
        status: genInfo.status || "Pending",
        render: () => {
          const c = genInfo.content || {};
          return (
            <div className="hpc-class2-preview-content">
              <div className="hpc-class2-preview-pair-list">
                <div>
                  <strong>शाळेचे नाव व पत्ता</strong>
                  <span>{val(c.schoolNameAndAddress)}</span>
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
                    {val(c.district)} · {val(c.state)} · {val(c.pinCode)}
                  </span>
                </div>
                <div>
                  <strong>युडायस+ · शिक्षक संकेतांक</strong>
                  <span>
                    {val(c.udiseCode)} · {val(c.teacherCode)}
                  </span>
                </div>
                <div>
                  <strong>अपार आय.डी. · जन. रजि. नं.</strong>
                  <span>
                    {val(c.apaarId)} · {val(c.grNumber)}
                  </span>
                </div>
                <div>
                  <strong>विद्यार्थ्याचे नाव (इंग्रजी)</strong>
                  <span>
                    {val(c.studentName)} ({val(c.englishName)})
                  </span>
                </div>
                <div>
                  <strong>हजेरी क्र. · सरल आय.डी. · PEN</strong>
                  <span>
                    {val(c.rollNumber)} · {val(c.saralId)} · {val(c.penNo)}
                  </span>
                </div>
                <div>
                  <strong>इयत्ता · तुकडी · लिंग · जन्म दिनांक</strong>
                  <span>
                    {val(c.classLevel || classConfig.classMarathiTitle)} ·{" "}
                    {val(c.division)} · {val(c.gender)} · {val(c.dateOfBirth)}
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
              <h3>शारीरिक मोजमापे</h3>
              <table className="hpc-class2-preview-table">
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
            </div>
          );
        },
      },
      {
        id: "sheet-gen-attendance",
        title: "उपस्थिती नोंद व आवड (मला यात रस आहे)",
        sessionTitle: "Monthly Attendance & Student Interests",
        status: genInfo.status || "Pending",
        render: () => {
          const c = genInfo.content || {};
          const totals = calculateAttendanceTotals(c.attendance);
          const selectedInterests = HPC_COMMON_INTEREST_OPTIONS.filter(
            (i) => c.interests?.[i.id]
          ).map((i) => i.marathiTitle);
          return (
            <div className="hpc-class2-preview-content">
              <p>
                <strong>वार्षिक एकूण उपस्थिती:</strong> {totals.totalPresent} /{" "}
                {totals.totalWorking} दिवस ({totals.overallPercentage}%)
              </p>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>महिना</th>
                    <th>कामाचे दिवस</th>
                    <th>उपस्थित दिवस</th>
                    <th>उपस्थिती (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_MONTHS.map(({ id, marathi }) => {
                    const row = totals.byMonth[id];
                    return (
                      <tr key={id}>
                        <td>{marathi}</td>
                        <td>{val(row.workingDays)}</td>
                        <td>{val(row.presentDays)}</td>
                        <td>{row.percentage ? `${row.percentage}%` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p>
                <strong>उपस्थिती कमी असल्यास त्याची कारणे:</strong> १.{" "}
                {val(c.absenceReason1)} | २. {val(c.absenceReason2)}
              </p>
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
            </div>
          );
        },
      },
      {
        id: "sheet-about-me",
        title: "भाग अ (२) — माझ्याबद्दलच्या गोष्टी",
        sessionTitle: "About Me",
        status: aboutMe.status || "Pending",
        render: () => {
          const c = aboutMe.content || {};
          return (
            <div className="hpc-class2-preview-content">
              {c.familyPhoto ? (
                <img
                  className="hpc-class2-preview-photo"
                  src={c.familyPhoto}
                  alt="माझे कुटुंब"
                />
              ) : null}
              <p>
                <strong>माझे नाव:</strong> {val(c.myName)} ·{" "}
                <strong>वय:</strong> {val(c.ageYears)} वर्षे
              </p>
              {c.familyNote ? (
                <p>
                  <strong>माझे कुटुंब:</strong> {c.familyNote}
                </p>
              ) : null}
              <table className="hpc-class2-preview-table">
                <tbody>
                  <tr>
                    <th>मला हे चांगले जमते ...</th>
                    <td>{val(c.goodAt)}</td>
                  </tr>
                  <tr>
                    <th>मला हे फारसे जमत नाही ...</th>
                    <td>{val(c.notSoGoodAt)}</td>
                  </tr>
                  <tr>
                    <th>मला हे कौशल्य सुधारायचे आहे ...</th>
                    <td>{val(c.wantToImprove)}</td>
                  </tr>
                  <tr>
                    <th>मला हे आवडते ...</th>
                    <td>{val(c.likeMost)}</td>
                  </tr>
                  <tr>
                    <th>मला हे आवडत नाही...</th>
                    <td>{val(c.dislikeMost)}</td>
                  </tr>
                  <tr>
                    <th>माझ्या आवडत्या गोष्टी (खाद्यपदार्थ / खेळ / सण-उत्सव)</th>
                    <td>
                      {val(c.favoriteFood)} · {val(c.favoriteGame)} ·{" "}
                      {val(c.favoriteFestival)}
                    </td>
                  </tr>
                  <tr>
                    <th>मी मोठा/मोठी झाल्यावर मला व्हायचे आहे ...</th>
                    <td>{val(c.futureAmbition)}</td>
                  </tr>
                  <tr>
                    <th>माझा आदर्श — मला प्रेरणा देणारी एक व्यक्ती</th>
                    <td>{val(c.roleModel)}</td>
                  </tr>
                  <tr>
                    <th>या शैक्षणिक वर्षात मला शिकायच्या तीन गोष्टी</th>
                    <td>
                      १. {val(c.learningGoal1)}
                      {"\n"}२. {val(c.learningGoal2)}
                      {"\n"}३. {val(c.learningGoal3)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          );
        },
      },
      {
        id: "sheet-self-and-peers",
        title: "भाग अ (३) — मला शाळेत कसे वाटते ? व सहाध्यायी अभिप्राय",
        sessionTitle: "Student Self-Assessment & Peer Feedback (1 & 2)",
        status: selfPeer.status || "Pending",
        render: () => {
          const c = selfPeer.content || {};
          return (
            <div className="hpc-class2-preview-content">
              <h3>मला शाळेत कसे वाटते ?</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>विधान</th>
                    <th style={{ width: "110px" }}>प्रतिसाद</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_SCHOOL_FEELING_QUESTIONS.map((q, idx) => (
                    <tr key={q.id}>
                      <td>
                        {idx + 1}. {q.marathi}
                      </td>
                      <td>{fourScaleLabel(c.schoolFeeling?.[q.id])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="hpc-class3-preview-grid-2">
                {[
                  { key: "peer1", label: "सहाध्यायी अभिप्राय (सहाध्यायी १)" },
                  { key: "peer2", label: "सहाध्यायी अभिप्राय (सहाध्यायी २)" },
                ].map(({ key, label }) => (
                  <div className="hpc-class3-preview-box" key={key}>
                    <h4>{label}</h4>
                    <p>
                      <strong>माझे नाव:</strong> {val(c[key]?.myName)} |{" "}
                      <strong>मित्र/मैत्रीण:</strong> {val(c[key]?.friendName)}
                    </p>
                    <table className="hpc-class2-preview-table">
                      <tbody>
                        {HPC_COMMON_PEER_FEEDBACK_QUESTIONS.map((q, idx) => (
                          <tr key={q.id}>
                            <td>
                              {idx + 1}. {q.marathi}
                            </td>
                            <td style={{ width: "92px" }}>
                              {fourScaleLabel(c[key]?.responses?.[q.id])}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          );
        },
      },
      {
        id: "sheet-parent-support",
        title: "तुमचे मूल महत्त्वाचे आहे ! व पालक प्रश्नावली",
        sessionTitle: "Home Resources, Parent Questionnaire & Learning Support",
        status: selfPeer.status || "Pending",
        render: () => {
          const c = selfPeer.content || {};
          const resList = HPC_COMMON_HOME_RESOURCES.filter(
            (r) => c.homeResources?.[r.id]
          ).map((r) => r.marathi);
          const supList = HPC_COMMON_SUPPORT_AREAS.filter(
            (s) => c.supportAreas?.[s.id]
          ).map((s) => s.marathi);
          return (
            <div className="hpc-class2-preview-content">
              <h3>घरी उपलब्ध असलेली साधने</h3>
              <div className="hpc-class3-preview-tags">
                {resList.length
                  ? resList.map((label) => (
                      <span className="hpc-class3-preview-tag" key={label}>
                        ✓ {label}
                      </span>
                    ))
                  : "—"}
              </div>
              {c.otherResources ? (
                <p>
                  <strong>इतर साधने:</strong> {c.otherResources}
                </p>
              ) : null}
              <h3>मला तुमच्या मुलाला अधिक चांगले कसे जाणून घेता येईल ?</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>विधान</th>
                    <th style={{ width: "110px" }}>प्रतिसाद</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_PARENT_QUESTIONS.map((q, idx) => (
                    <tr key={q.id}>
                      <td>
                        {idx + 1}. {q.marathi}
                      </td>
                      <td>{fourScaleLabel(c.parentQuestionnaire?.[q.id])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h3>माझ्या मुलाला यामध्ये साहाय्याची गरज आहे...</h3>
              <div className="hpc-class3-preview-tags">
                {supList.length
                  ? supList.map((label) => (
                      <span className="hpc-class3-preview-tag" key={label}>
                        ✓ {label}
                      </span>
                    ))
                  : "—"}
              </div>
              {c.otherSupportArea ? (
                <p>
                  <strong>इतर विषय क्षेत्रे:</strong> {c.otherSupportArea}
                </p>
              ) : null}
            </div>
          );
        },
      },
    ];

    classConfig.subjects.forEach((subject) => {
      ["term-1", "term-2"].forEach((term, termIdx) => {
        const subjectPage = pageMap[`${subject.id}-${term}`] || {};
        const c = subjectPage.content || {};
        const fw = subjectPage.subjectFramework || {};
        const effectiveRubric =
          subjectPage.effectiveRubric ||
          getEffectiveSubjectRubric(subject, fw);
        const sessionLabel = termIdx === 0 ? "सत्र १" : "सत्र २";
        const sessionEn = termIdx === 0 ? "Session 1" : "Session 2";

        list.push({
          id: `${subject.id}-${term}-framework`,
          title: `${subject.marathiTitle} — रचनात्मक मूल्यमापन आराखडा व रुब्रिक`,
          sessionTitle: `${subject.title} · ${sessionLabel} (${sessionEn})`,
          status: subjectPage.status || "Pending",
          render: () => (
            <div className="hpc-class2-preview-content">
              <p>
                <strong>विषय / अध्ययन मानक:</strong>{" "}
                {subject.subjectDisplayLabel}
              </p>
              <table className="hpc-class2-preview-table">
                <tbody>
                  <tr>
                    <th style={{ width: "30%" }}>अभ्यासक्रमाची ध्येये</th>
                    <td>{val(fw.curricularGoals)}</td>
                  </tr>
                  <tr>
                    <th>क्षमता</th>
                    <td>{val(fw.competencies)}</td>
                  </tr>
                  <tr>
                    <th>अध्ययन निष्पत्ती</th>
                    <td>{val(fw.learningOutcomes)}</td>
                  </tr>
                  <tr>
                    <th>उपक्रम</th>
                    <td>{val(fw.activities)}</td>
                  </tr>
                  <tr>
                    <th>मूल्यमापन</th>
                    <td>{val(fw.assessmentMethod)}</td>
                  </tr>
                </tbody>
              </table>
              <h3>मूल्यमापन रुब्रिक</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>क्षमता</th>
                    <th>प्रारंभिक</th>
                    <th>प्रवीण</th>
                    <th>प्रगत</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      {HPC_COMMON_LEVELS.map((level) => {
                        const selected =
                          c.capabilityRatings?.[cap.id] === level.id;
                        const descriptor = effectiveRubric?.[cap.id]?.[level.id];
                        return (
                          <td
                            key={level.id}
                            style={
                              selected
                                ? {
                                    background: "#e7f3fc",
                                    fontWeight: 700,
                                  }
                                : undefined
                            }
                          >
                            {selected ? "✓ " : ""}
                            {descriptor ||
                              `${level.marathiTitle} (इयत्ता ${parsedClassNumber} वर्णक प्रलंबित)`}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {subject.standardNote ? (
                <p style={{ fontSize: "8px", color: "#587087" }}>
                  {subject.standardNote}
                </p>
              ) : null}
            </div>
          ),
        });

        list.push({
          id: `${subject.id}-${term}-feedback`,
          title: `${subject.marathiTitle} — शिक्षकांचा अभिप्राय व स्वयं-मूल्यमापन`,
          sessionTitle: `${subject.title} · ${sessionLabel} (${sessionEn})`,
          status: subjectPage.status || "Pending",
          render: () => (
            <div className="hpc-class2-preview-content">
              <h3>शिक्षकांचा अभिप्राय ({sessionLabel})</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>क्षमता</th>
                    <th>प्रारंभिक</th>
                    <th>प्रवीण</th>
                    <th>प्रगत</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      {HPC_COMMON_LEVELS.map((level) => (
                        <td key={level.id}>
                          {c.capabilityRatings?.[cap.id] === level.id ? "✓" : ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                <strong>निरीक्षण नोंदी:</strong> {val(c.observations)}
              </p>
              <p>
                <strong>विद्यार्थ्याला कोणती आव्हाने आली ?:</strong>{" "}
                {val(c.challenges)}
              </p>
              <p>
                <strong>ती आव्हाने कशी दूर केली गेली ?:</strong>{" "}
                {val(c.solutions)}
              </p>
              <h3>स्वयं-मूल्यमापन</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>विधान</th>
                    <th style={{ width: "110px" }}>प्रतिसाद</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_SUBJECT_SELF_QUESTIONS.map((q, idx) => (
                    <tr key={q.id}>
                      <td>
                        {idx + 1}. {q.marathi}
                      </td>
                      <td>{subjectSelfLabel(c.selfAssessment?.[q.id])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        });
      });
    });

    const summaryContent = summaryPage.content || {};
    const summaryData = summaryPage.summary || { subjects: [], overall: {} };
    const renderSubjectSummaryGroup = (subjectSlice) => (
      <div className="hpc-class2-preview-content">
        {subjectSlice.map((subject) => {
          const savedSubject = summaryContent.subjects?.[subject.id] || {};
          return (
            <div key={subject.id} style={{ marginBottom: "8px" }}>
              <h3>{subject.marathiTitle}</h3>
              <table className="hpc-class2-preview-table">
                <thead>
                  <tr>
                    <th>क्षमता</th>
                    <th>सत्र १</th>
                    <th>सत्र २</th>
                    <th>वार्षिक स्तर</th>
                  </tr>
                </thead>
                <tbody>
                  {HPC_COMMON_CAPABILITIES.map((cap) => (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      <td>{levelLabel(subject.sessions?.["term-1"]?.[cap.id])}</td>
                      <td>{levelLabel(subject.sessions?.["term-2"]?.[cap.id])}</td>
                      <td>
                        {levelLabel(savedSubject.capabilityLevels?.[cap.id])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                <strong>निरीक्षण नोंद:</strong> {val(savedSubject.observation)}
              </p>
            </div>
          );
        })}
      </div>
    );

    list.push({
      id: "sheet-summary-part-1",
      title: "भाग क — शैक्षणिक वर्षाचा सारांश (भाग १)",
      sessionTitle: "भाषा शिक्षण (R1), भाषा शिक्षण (R2) व गणित शिक्षण",
      status: summaryPage.status || "Pending",
      render: () =>
        renderSubjectSummaryGroup(summaryData.subjects.slice(0, 3)),
    });

    list.push({
      id: "sheet-summary-part-2",
      title: "भाग क — शैक्षणिक वर्षाचा सारांश (भाग २)",
      sessionTitle: "आपल्या भोवतालचे जग, कला शिक्षण व शारीरिक शिक्षण व कल्याण",
      status: summaryPage.status || "Pending",
      render: () =>
        renderSubjectSummaryGroup(summaryData.subjects.slice(3, 6)),
    });

    list.push({
      id: "sheet-summary-overall",
      title: "भाग क — एकूण वार्षिक कामगिरी",
      sessionTitle: "Overall Annual Performance & Feedback",
      status: summaryPage.status || "Pending",
      render: () => {
        const overallCounts = summaryData.overall?.overall || {};
        const byCap = summaryData.overall?.byCapability || {};
        return (
          <div className="hpc-class2-preview-content">
            <h3>एकूण कामगिरी स्तर वर्णक</h3>
            <table className="hpc-class2-preview-table">
              <thead>
                <tr>
                  <th>क्षमता</th>
                  <th>वार्षिक स्तर</th>
                  <th>जतन नोंदी (प्रारंभिक / प्रवीण / प्रगत)</th>
                </tr>
              </thead>
              <tbody>
                {HPC_COMMON_CAPABILITIES.map((cap) => {
                  const counts = byCap[cap.id] || {};
                  return (
                    <tr key={cap.id}>
                      <th>{cap.marathiTitle}</th>
                      <td>
                        {levelLabel(
                          summaryContent.overall?.capabilityLevels?.[cap.id]
                        )}
                      </td>
                      <td>
                        {counts.beginner || 0} / {counts.proficient || 0} /{" "}
                        {counts.advanced || 0} (एकूण {counts.total || 0})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p>
              <strong>एकूण जतन शिक्षक स्तर संख्या:</strong> प्रारंभिक{" "}
              {overallCounts.beginner || 0} · प्रवीण{" "}
              {overallCounts.proficient || 0} · प्रगत{" "}
              {overallCounts.advanced || 0} (एकूण {overallCounts.total || 0})
            </p>
            <h3>एकूण वार्षिक निरीक्षण नोंद व अभिप्राय</h3>
            <p>{val(summaryContent.overall?.observation)}</p>
          </div>
        );
      },
    });

    list.push({
      id: "sheet-credits",
      title: "HPC द्वारे मिळवलेले श्रेयांक — राष्ट्रीय श्रेयांक आराखडा (NCFF)",
      sessionTitle: `${classConfig.classTitle} Credit Reference Table`,
      status: creditsPage.status || "Pending",
      render: () => {
        const c = creditsPage.content || {};
        const showStageCreditReference = Boolean(
          classConfig.stageCreditReference &&
            isHpcCommonOverallInfoComplete(record)
        );
        return (
          <div className="hpc-class2-preview-content">
            {showStageCreditReference ? (
              <>
                <table className="hpc-class2-preview-table">
                  <thead>
                    <tr>
                      <th>टप्पा / गट</th>
                      <th>उत्तीर्ण इयत्ता / श्रेयांक</th>
                      <th>HPC (७०%)</th>
                      <th>VET व कौशल्य समतुल्यता आवश्यकता</th>
                      <th>NCrF स्तर</th>
                      <th>एकूण श्रेयांक-गुण</th>
                      <th>HPC श्रेयांक-गुण (७०%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{classConfig.stageCreditReference.stageGroup}</td>
                      <td>
                        {
                          classConfig.stageCreditReference.classRow
                            .gradeAndAnnualCredits
                        }
                      </td>
                      <td>
                        {classConfig.stageCreditReference.classRow.hpcCredits70}
                      </td>
                      <td>
                        {
                          classConfig.stageCreditReference.classRow
                            .vetRequirement
                        }
                      </td>
                      <td>
                        {
                          classConfig.stageCreditReference.classRow
                            .ncfCreditLevel
                        }
                      </td>
                      <td>
                        {
                          classConfig.stageCreditReference.classRow
                            .totalCreditPoints
                        }
                      </td>
                      <td>
                        {
                          classConfig.stageCreditReference.classRow
                            .hpcCreditPoints70
                        }
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p>{classConfig.stageCreditReference.note}</p>
              </>
            ) : classConfig.stageCreditReference ? (
              <p>
                <strong>नोंद:</strong> संपूर्ण HPC कार्ड माहिती पूर्ण भरल्यानंतर{" "}
                {classConfig.classMarathiTitle} साठी राष्ट्रीय श्रेयांक आराखडा
                (NCFF) विभाग तयार होईल.
              </p>
            ) : (
              <p>
                <strong>नोंद:</strong> {classConfig.creditPendingMessage}
              </p>
            )}
            <h3>{classConfig.classMarathiTitle}</h3>
            <table className="hpc-class2-preview-table">
              <thead>
                <tr>
                  <th>क्र.</th>
                  <th>अध्ययन मानक (स्तंभ १)</th>
                  <th>HPC श्रेयांक (७०%) (स्तंभ २)</th>
                  <th>NCrF स्तर (स्तंभ ३)</th>
                  <th>श्रेयांक-गुण (स्तंभ ४)</th>
                  <th>विद्यार्थ्याने मिळवलेले श्रेयांक-गुण (स्तंभ ५)</th>
                </tr>
              </thead>
              <tbody>
                {classConfig.subjectCreditTable.map((row) => (
                  <tr key={row.subjectId}>
                    <td>{row.srNo}</td>
                    <td>{row.learningStandard}</td>
                    <td>{row.hpcCredits70}</td>
                    <td>{row.ncfLevel}</td>
                    <td>{row.creditPoints}</td>
                    <td>{val(c.earnedCredits?.[row.subjectId])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      },
    });

    const resolveCommonSectionId = (sheetId) => {
      if (sheetId === "sheet-intro") return "studentIntroduction";
      if (sheetId.startsWith("sheet-gen-")) return "generalInformation";
      if (sheetId === "sheet-about-me") return "aboutMe";
      if (sheetId === "sheet-self-and-peers" || sheetId === "sheet-parent-support") {
        return "selfAndPeerFeedback";
      }
      if (sheetId.startsWith("sheet-summary-")) return "academicYearSummary";
      if (sheetId === "sheet-credits") return "ncfCredits";
      const matchedSubj = HPC_COMMON_SUBJECT_DEFINITIONS.find((subj) =>
        sheetId.startsWith(`${subj.id}-`)
      );
      return matchedSubj ? matchedSubj.sectionId : "";
    };

    return list.map((item) => ({
      ...item,
      sectionId: resolveCommonSectionId(item.id),
      isCover: item.id === "sheet-intro",
    }));
  }, [
    academicYear,
    classConfig,
    division,
    pageMap,
    pages,
    parsedClassNumber,
    record,
    rollNumber,
    school.address,
    school.district,
    school.logo,
    school.schoolCode,
    school.schoolLogo,
    school.schoolName,
    school.taluka,
    school.udiseNumber,
    student,
    studentName,
  ]);

  const sectionStatuses = useMemo(
    () =>
      HPC_COMMON_PROFILE_SECTIONS.map((section) => {
        const secSheets = sheets.filter((s) => s.sectionId === section.id);
        const status =
          secSheets.length && secSheets.every((s) => s.status === "Completed")
            ? "Completed"
            : secSheets.some((s) => s.status && s.status !== "Pending")
              ? "In Progress"
              : "Pending";
        return {
          ...section,
          status,
        };
      }),
    [sheets]
  );

  const visibleSheets = fullPreview
    ? sheets
    : sheets[currentSheet - 1]
      ? [sheets[currentSheet - 1]]
      : [];

  const loadData = async () => {
    setErrorMessage("");
    try {
      if (!isSupportedCommonPreview || !classConfig) {
        throw new Error(
          "This HPC preview is only available for Classes 3, 4, 5, and 6."
        );
      }
      const { students } = await fetchHpcSettingsAndStudents();
      const decodedKey = decodeURIComponent(studentKey || "");
      const matchedStudent =
        students.find((item) => getStudentKey(item) === decodedKey) || null;
      const loadedRecord = getHpcRecord(
        udiseNumber,
        academicYear,
        parsedClassNumber,
        decodedKey
      );
      if (!matchedStudent && !loadedRecord) {
        throw new Error(
          `The student record was not found. Class ${parsedClassNumber} preview data is unavailable.`
        );
      }
      const loadedTemplate = getHpcCommonTemplate(
        udiseNumber,
        academicYear,
        parsedClassNumber
      );
      const schoolInfo = await fetchHpcSchoolInfo(udiseNumber);
      setStudent(matchedStudent);
      setRecord(loadedRecord);
      setTemplate(loadedTemplate);
      setSchool(schoolInfo);
    } catch (error) {
      console.error("Unable to load HPC preview:", error);
      setErrorMessage(error.message || "HPC preview could not be loaded.");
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
        event.key.startsWith("digitalSchoolHPCClass3AssessmentConfig:") ||
        event.key.startsWith("digitalSchoolHPCCommonAssessmentConfig:")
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [academicYear, classNumber, studentKey, udiseNumber]);

  const query = `?academicYear=${encodeURIComponent(
    academicYear
  )}&studentName=${encodeURIComponent(studentName)}`;
  const backToProfile = () =>
    navigate(
      `/hpc-profile/${stageId}/${parsedClassNumber}/${encodeURIComponent(
        decodedStudentKey
      )}${query}`
    );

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
      const element = document.querySelector(".hpc-class3-preview-pages");
      const sheetNodes = element
        ? Array.from(element.querySelectorAll(".hpc-preview-sheet"))
        : [];
      if (!element || sheetNodes.length !== sheets.length) {
        throw new Error(
          `The complete ${sheets.length}-page Class ${parsedClassNumber} HPC preview is unavailable.`
        );
      }

      const { default: html2canvas } = await import("html2canvas");
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      element.scrollLeft = 0;
      element.scrollTop = 0;
      const useVectorBorder = typeof pdf.rect === "function";

      for (let i = 0; i < sheetNodes.length; i += 1) {
        const canvas = await html2canvas(
          sheetNodes[i],
          buildHpcHtml2CanvasOptions(
            sheetNodes[i],
            ".hpc-class3-preview-pages",
            useVectorBorder
          )
        );
        appendHpcCanvasToPdf(pdf, canvas, i === 0, {
          quality: 0.95,
          fitSinglePageThreshold: 1.15,
        });
      }

      const safeName = `${studentName}-${academicYear || "HPC"}`
        .replace(/[<>:"/\\|?*]+/g, "-")
        .replace(/\s+/g, "-");
      pdf.save(`${safeName}-Class-${parsedClassNumber}-HPC.pdf`);
    } catch (error) {
      console.error("Unable to generate HPC PDF:", error);
      setExportError(
        language === "English"
          ? error.message ||
              "The PDF could not be generated. Try Print HPC and choose Save as PDF."
          : "PDF तयार करता आला नाही. HPC छापा निवडून Save as PDF वापरून पहा."
      );
    } finally {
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
  if (!isSupportedCommonPreview || !classConfig) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>This HPC preview is only available for Classes 3, 4, 5, and 6</h1>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page hpc-preview-page hpc-class2-preview-page hpc-common-preview-page">
      <section className="hpc-preview-controls hpc-class2-preview-controls">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft /> Back to Student Profile
        </button>
        <div className="hpc-preview-control-actions">
          <button type="button" onClick={() => setFullPreview((v) => !v)}>
            {fullPreview ? "Single Page" : "Full HPC Preview"}
          </button>
          <button type="button" onClick={downloadPdf} disabled={exporting}>
            <Download /> {exporting ? "Generating PDF…" : "Download PDF"}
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
            {classConfig.stageTitle.toUpperCase()} · HOLISTIC PROGRESS CARD
          </span>
          <h1>{studentName}</h1>
          <p>
            {className}
            {division ? ` · ${division}` : ""}
            {rollNumber ? ` · Roll No. ${rollNumber}` : ""}
            {academicYear ? ` · ${academicYear}` : ""}
          </p>
          {record?.updatedAt ? (
            <p>Last updated: {new Date(record.updatedAt).toLocaleString()}</p>
          ) : null}
        </div>
        <div className="hpc-preview-progress">
          <strong>
            {sectionStatuses.filter((s) => s.status === "Completed").length}/{sectionStatuses.length} sections complete
          </strong>
          <div className="hpc-preview-progress-bar" aria-hidden="true">
            <span
              style={{
                width: `${Math.round(
                  (sectionStatuses.filter((s) => s.status === "Completed").length /
                    Math.max(sectionStatuses.length, 1)) *
                    100
                )}%`,
              }}
            />
          </div>
          <span>
            {sectionStatuses.filter((s) => s.status !== "Completed").length
              ? `${sectionStatuses.filter((s) => s.status !== "Completed").length} sections are pending or in progress.`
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
        className={`hpc-preview-pages hpc-class2-preview-pages hpc-class3-preview-pages${fullPreview ? " hpc-preview-all-pages" : ""}`}
      >
        {visibleSheets.map((sheet, idx) => {
          const sheetNumber = fullPreview ? idx + 1 : currentSheet;
          return (
            <article
              className={`hpc-preview-sheet hpc-class2-preview-sheet${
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
                      {classConfig.stageMarathiTitle} · {classConfig.classMarathiTitle}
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
                  {sheet.sessionTitle ? (
                    <p className="hpc-preview-session">{sheet.sessionTitle}</p>
                  ) : null}
                  <div className="hpc-preview-sheet-body">{sheet.render()}</div>
                  <footer className="hpc-preview-sheet-footer">
                    <span>{school.schoolCode || school.udiseNumber || ""}</span>
                    <span>
                      पृष्ठ {sheetNumber} / {sheets.length}
                    </span>
                    <span>{academicYear}</span>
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

export default HpcCommonPreview;
