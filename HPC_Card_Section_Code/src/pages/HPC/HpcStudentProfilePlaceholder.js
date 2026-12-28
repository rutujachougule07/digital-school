import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Assessment,
  ChevronLeft,
  Description,
  HourglassEmpty,
  Person,
  PlayArrow,
  School,
  TrendingUp,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  HPC_PROFILE_SECTIONS,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcClassNumber,
  getHpcRecord,
  getHpcStageById,
  getHpcStatus,
  normalizeHpcSectionStatuses,
  saveHpcRecord,
} from "./hpcService";
import {
  getHpcCommonProfileStatuses,
  HPC_COMMON_PROFILE_SECTIONS,
  isHpcCommonFormatClass,
} from "./hpcClass3To6Config";
import {
  getHpcSecondaryProfileStatuses,
  HPC_CLASS7_TO_10_PROFILE_SECTIONS,
  isHpcSecondaryFormatClass,
} from "./hpcClass7To10Config";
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

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
};

const HpcStudentProfilePlaceholder = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const studentNameParam = searchParams.get("studentName");
  const stage = getHpcStageById(stageId);
  const classData = useMemo(() => getClassDivData(), []);
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");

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
        const matchedStudent =
          students.find(
            (item) => getStudentKey(item) === decodeURIComponent(studentKey)
          ) || null;
        setStudent(matchedStudent);

        const savedRecord = getHpcRecord(
          udiseNumber,
          selectedYear,
          classNumber,
          decodeURIComponent(studentKey)
        );
        setRecord(savedRecord);
      } catch (error) {
        console.error("Unable to load individual HPC profile:", error);
        if (!cancelled) {
          setStudent(null);
          setRecord(null);
          setErrorMessage(
            language === "English"
              ? "The student's HPC profile could not be loaded."
              : "विद्यार्थीचा HPC प्रोफाइल लोड करता आला नाही."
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
  const studentName =
    (student ? getStudentName(student) : studentNameParam) ||
    "Unnamed student";
  const division =
    student?.division ||
    "-";
  const className =
    student?.currentClass ||
    (classData.classes.find(
      (item) =>
        String(item).match(/\d+/)?.[0] === String(classNumber)
    ) ||
      `Class ${classNumber}`);
  const parsedClassNumber = Number(getHpcClassNumber(classNumber));
  const isFoundationalClassOneOrTwo =
    stageId === "foundational" &&
    (parsedClassNumber === 1 || parsedClassNumber === 2);
  const isCommonUpperClass = isHpcCommonFormatClass(parsedClassNumber);
  const isSecondaryUpperClass = isHpcSecondaryFormatClass(parsedClassNumber);
  const profileSections = isSecondaryUpperClass
    ? HPC_CLASS7_TO_10_PROFILE_SECTIONS
    : isCommonUpperClass
      ? HPC_COMMON_PROFILE_SECTIONS
      : HPC_PROFILE_SECTIONS;
  const sectionStatuses = isSecondaryUpperClass
    ? getHpcSecondaryProfileStatuses(record)
    : isCommonUpperClass
      ? getHpcCommonProfileStatuses(record)
      : normalizeHpcSectionStatuses(record);
  const completedSections = profileSections.filter(
    (section) => sectionStatuses[section.id] === "Completed"
  ).length;
  const inProgressSections = profileSections.filter(
    (section) => sectionStatuses[section.id] === "In Progress"
  ).length;
  const pendingSections =
    profileSections.length - completedSections - inProgressSections;
  const completionPercentage =
    Math.round((completedSections / profileSections.length) * 100);
  const overallStatus = getHpcStatus(record);
  const photo =
    student?.stdPhoto ||
    student?.photoUrl ||
    student?.photo ||
    "";
  const lastUpdated =
    record?.updatedAt ||
    record?.completedAt ||
    record?.createdAt ||
    "";

  const startOrContinueAssessment = () => {
    if (isSecondaryUpperClass) {
      navigate(
        `/hpc-secondary/student-introduction/${stageId}/${parsedClassNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(
          academicYear
        )}&studentName=${encodeURIComponent(studentName)}`
      );
      return;
    }
    if (isCommonUpperClass) {
      navigate(
        `/hpc-common/student-introduction/${stageId}/${parsedClassNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(
          academicYear
        )}&studentName=${encodeURIComponent(studentName)}`
      );
      return;
    }
    navigate(
      `/hpc-introduction/${stageId}/${classNumber}/${encodeURIComponent(
        decodedStudentKey
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  const saveAndContinueProgress = () => {
    const now = new Date().toISOString();
    const baseRecord =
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
    const nextRecord = {
      ...baseRecord,
      studentKey: decodedStudentKey,
      studentName,
      academicYear,
      className,
      division,
      stageId,
      udiseNumber,
      status: "In Progress",
      inProgress: true,
      sectionStatuses,
      completedSections,
      updatedAt: now,
      createdAt: baseRecord.createdAt || now,
    };
    try {
      const savedRecord = saveHpcRecord(udiseNumber, nextRecord);
      setRecord(savedRecord);
      setActionMessage(
        language === "English"
          ? "HPC progress record started and ready to continue."
          : "HPC प्रगती नोंद सुरू झाली आणि पुढे चालू ठेवता येईल."
      );
    } catch (error) {
      console.error("Unable to start or continue HPC profile:", error);
      setActionMessage(
        language === "English"
          ? "HPC progress could not be saved."
          : "HPC प्रगती जतन करता आली नाही."
      );
    }
  };

  const viewHpcCard = () => {
    if (isSecondaryUpperClass) {
      navigate(
        `/hpc-secondary-preview/${stageId}/${parsedClassNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(
          academicYear
        )}&studentName=${encodeURIComponent(studentName)}`
      );
      return;
    }
    if (isCommonUpperClass) {
      navigate(
        `/hpc-common-preview/${stageId}/${parsedClassNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(
          academicYear
        )}&studentName=${encodeURIComponent(studentName)}`
      );
      return;
    }
    if (isFoundationalClassOneOrTwo) {
      navigate(
        `/hpc-preview/${stageId}/${classNumber}/${encodeURIComponent(
          decodedStudentKey
        )}?academicYear=${encodeURIComponent(
          academicYear
        )}&studentName=${encodeURIComponent(studentName)}`
      );
      return;
    }
    document
      .getElementById("hpc-profile-sections")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Person />
          <span>{language === "English" ? "Loading student HPC profile..." : "विद्यार्थी HPC प्रोफाइल लोड होत आहे..."}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      {errorMessage && (
        <p className="hpc-error" role="alert">{errorMessage}</p>
      )}

      <section className="hpc-selection-toolbar hpc-profile-topbar">
        <button
          type="button"
          className="hpc-back-button"
          onClick={() =>
            navigate(
              `/hpc-students/${stageId}/${classNumber}?academicYear=${encodeURIComponent(academicYear)}`
            )
          }
        >
          <ChevronLeft />
          {language === "English" ? "Back to Student List" : "विद्यार्थी यादीवर परत"}
        </button>
        <div className="hpc-profile-actions" aria-label="HPC profile actions">
          {overallStatus === "Not Started" ? (
            <button type="button" className="hpc-primary-action" onClick={startOrContinueAssessment}>
              <PlayArrow />
              {language === "English" ? "Start Assessment" : "मूल्यांकन सुरू करा"}
            </button>
          ) : overallStatus === "In Progress" ? (
            <button type="button" className="hpc-primary-action" onClick={startOrContinueAssessment}>
              <PlayArrow />
              {language === "English" ? "Continue Assessment" : "मूल्यांकन सुरू ठेवा"}
            </button>
          ) : null}
          <button
            type="button"
            className="hpc-secondary-action"
            onClick={viewHpcCard}
            disabled={
              overallStatus === "Not Started" &&
              !isSecondaryUpperClass &&
              !isCommonUpperClass &&
              !isFoundationalClassOneOrTwo
            }
          >
            <Description />
            {language === "English" ? "View HPC Card" : "HPC कार्ड पहा"}
          </button>
        </div>
      </section>

      <section className="hpc-profile-header hpc-profile-hero">
        <div className="hpc-profile-identity">
          {photo ? (
            <img src={photo} alt={studentName} className="hpc-profile-photo" />
          ) : (
            <span className="hpc-profile-photo-placeholder">
              <Person />
            </span>
          )}
          <div>
            <span className="hpc-kicker">
              {language === "English" ? "INDIVIDUAL HPC PROFILE" : "विद्यार्थीविषयक HPC प्रोफाइल"}
            </span>
            <h1>{studentName}</h1>
            <p>
              {language === "English" ? "Admission No." : "प्रवेश क्रमांक"}: {getAdmissionNumber(student || {})}
            </p>
          </div>
        </div>
        <div className="hpc-profile-meta">
          <div>
            <span>{language === "English" ? "Roll Number" : "हजेरी क्रमांक"}</span>
            <strong>{getRollNumber(student || {})}</strong>
          </div>
          <div>
            <span>{language === "English" ? "Class & Division" : "वर्ग व तुकडी"}</span>
            <strong>{className} · {division}</strong>
          </div>
          <div>
            <span>{language === "English" ? "Educational Stage" : "शैक्षणिक स्तर"}</span>
            <strong>{language === "English" ? stage?.title : stage?.marathiTitle}</strong>
          </div>
          <div>
            <span>{language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}</span>
            <strong>{academicYear || "-"}</strong>
          </div>
        </div>
      </section>

      {actionMessage && (
        <p className="hpc-action-message" role="status">{actionMessage}</p>
      )}

      <section className="hpc-profile-overview" aria-label="HPC progress overview">
        <div className="hpc-section-heading">
          <div>
            <span>{language === "English" ? "PROGRESS OVERVIEW" : "प्रगती आढावा"}</span>
            <h2>{language === "English" ? "HPC completion" : "HPC पूर्णता"}</h2>
          </div>
          <span className={`hpc-profile-status hpc-profile-status-${overallStatus.toLowerCase().replaceAll(" ", "-")}`}>
            {overallStatus}
          </span>
        </div>
        <div className="hpc-profile-progress-grid">
          <div className="hpc-profile-completion">
            <div
              className="hpc-profile-progress-ring"
              style={{ "--hpc-progress": `${completionPercentage * 3.6}deg` }}
              role="img"
              aria-label={`${completionPercentage}% HPC completion`}
            >
              <div>
                <strong>{completionPercentage}%</strong>
                <span>{language === "English" ? "Complete" : "पूर्ण"}</span>
              </div>
            </div>
          </div>
          <div className="hpc-profile-stat-grid">
            <ProfileStat
              icon={<Assessment />}
              label="Total Assessment Areas"
              marathi="एकूण मूल्यांकन क्षेत्रे"
              value={profileSections.length}
            />
            <ProfileStat
              icon={<TrendingUp />}
              label="Completed Areas"
              marathi="पूर्ण क्षेत्रे"
              value={completedSections}
            />
            <ProfileStat
              icon={<HourglassEmpty />}
              label="Pending Areas"
              marathi="प्रलंबित क्षेत्रे"
              value={pendingSections}
            />
            <ProfileStat
              icon={<Description />}
              label="Last Updated"
              marathi="शेवटचे अद्यतन"
              value={formatDate(lastUpdated)}
            />
          </div>
        </div>
      </section>

      <section
        id="hpc-profile-sections"
        className="hpc-profile-sections"
        aria-label="HPC profile sections"
      >
        <div className="hpc-section-heading">
          <div>
            <span>{language === "English" ? "ASSESSMENT SECTIONS" : "मूल्यांकन विभाग"}</span>
            <h2>{language === "English" ? "HPC Profile Overview" : "HPC प्रोफाइल आढावा"}</h2>
          </div>
        </div>
        <div className="hpc-profile-section-grid">
          {profileSections.map((section) => {
            const status = sectionStatuses[section.id];
            const isIntroductionSection =
              section.id === "studentIntroduction" ||
              section.id === "generalInformation";
            const isSurroundingsSection =
              section.id === "myselfAndSurroundings";
            const isPhysicalHealthSection =
              section.id === "physicalHealthDevelopment";
            const isSocialEmotionalSection =
              section.id === "socialEmotionalEthicalDevelopment";
            const isCognitiveSection =
              section.id === "cognitiveDevelopment";
            const isLanguageLiteracySection =
              section.id === "languageLiteracyDevelopment";
            const isCreativityCulturalSection =
              section.id === "creativityCulturalDevelopment";
            const isPositiveLearningSection =
              section.id === "positiveLearningHabits";
            const isDevelopmentAreaSection =
              section.id === "developmentAreaAssessment";
            const isAcademicYearSummarySection =
              section.id === "academicYearSummary";
            const isAnnualFeedbackSection =
              section.id === "annualComprehensiveFeedback";
            const isMyRecordsSection = section.id === "myRecords";
            const isClassOneFinalSection =
              (parsedClassNumber === 1 || parsedClassNumber === 2) &&
              (isAcademicYearSummarySection ||
                isAnnualFeedbackSection ||
                isMyRecordsSection);
            const isLinkedSection =
              isSecondaryUpperClass || isCommonUpperClass
                ? true
                : isIntroductionSection ||
                  isSurroundingsSection ||
                  isPhysicalHealthSection ||
                  isSocialEmotionalSection ||
                  isCognitiveSection ||
                  isLanguageLiteracySection ||
                  isCreativityCulturalSection ||
                  isPositiveLearningSection ||
                  isDevelopmentAreaSection ||
                  isClassOneFinalSection;
            const openSection = () => {
              if (isSecondaryUpperClass) {
                navigate(
                  `/hpc-secondary/${section.defaultPageId}/${stageId}/${parsedClassNumber}/${encodeURIComponent(
                    decodedStudentKey
                  )}?academicYear=${encodeURIComponent(
                    academicYear
                  )}&studentName=${encodeURIComponent(studentName)}`
                );
                return;
              }
              if (isCommonUpperClass) {
                navigate(
                  `/hpc-common/${section.defaultPageId}/${stageId}/${parsedClassNumber}/${encodeURIComponent(
                    decodedStudentKey
                  )}?academicYear=${encodeURIComponent(
                    academicYear
                  )}&studentName=${encodeURIComponent(studentName)}`
                );
                return;
              }
              navigate(
                isAcademicYearSummarySection
                  ? `/hpc-academic-summary/${stageId}/${classNumber}/${encodeURIComponent(
                      decodedStudentKey
                    )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                      studentName
                    )}`
                  : isAnnualFeedbackSection
                    ? `/hpc-annual-feedback/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isMyRecordsSection
                    ? `/hpc-my-records/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                : isSurroundingsSection
                  ? `/hpc-surroundings/${stageId}/${classNumber}/${encodeURIComponent(
                      decodedStudentKey
                    )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                      studentName
                    )}`
                  : isPhysicalHealthSection
                    ? `/hpc-physical-health/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isDevelopmentAreaSection
                    ? `/hpc-development-assessment/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isSocialEmotionalSection
                    ? `/hpc-social-emotional/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isCognitiveSection
                    ? `/hpc-cognitive/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isLanguageLiteracySection
                    ? `/hpc-language-literacy/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isCreativityCulturalSection
                    ? `/hpc-creativity-cultural/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : isPositiveLearningSection
                    ? `/hpc-positive-learning/${stageId}/${classNumber}/${encodeURIComponent(
                        decodedStudentKey
                      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                        studentName
                      )}`
                  : `/hpc-introduction/${stageId}/${classNumber}/${encodeURIComponent(
                      decodedStudentKey
                    )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
                      studentName
                    )}`
              );
            };
            return (
              <article
                className={`hpc-profile-section-card${isLinkedSection ? " hpc-profile-section-clickable" : ""}`}
                key={section.id}
                onClick={isLinkedSection ? openSection : undefined}
                role={isLinkedSection ? "button" : undefined}
                tabIndex={isLinkedSection ? 0 : undefined}
                onKeyDown={
                  isLinkedSection
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          openSection();
                        }
                      }
                    : undefined
                }
              >
                <span className={`hpc-profile-section-icon hpc-profile-section-${status.toLowerCase().replaceAll(" ", "-")}`}>
                  <Description />
                </span>
                <div>
                  <strong>{language === "English" ? section.name : section.marathiName}</strong>
                  <HpcStatusBadge status={status} />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};

const ProfileStat = ({ icon, label, marathi, value }) => {
  const language = localStorage.getItem("language") || "English";
  return (
    <article className="hpc-profile-stat">
      <span>{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{language === "English" ? label : marathi}</small>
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

export default HpcStudentProfilePlaceholder;
