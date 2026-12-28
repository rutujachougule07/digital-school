import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FaBookOpen,
  FaCalendarAlt,
  FaCheckCircle,
  FaClipboardCheck,
  FaDownload,
  FaEdit,
  FaExchangeAlt,
  FaEye,
  FaFilePdf,
  FaPlus,
  FaSave,
  FaTimes,
  FaTrash,
  FaUserCheck,
} from 'react-icons/fa';
import {
  DEFAULT_SCHOOL_SUBJECTS,
  PERFORMANCE_LEVELS,
  TEACHING_DIARY_TABS,
  TEACHING_METHODS,
  canTeacherModifyRecord,
  computeSyllabusProgress,
  deleteLearningAssessment,
  deleteLessonPlan,
  deleteTeachingEntry,
  fetchSubjectsForClass,
  formatSchoolAddress,
  getClassDivData,
  getCurrentAcademicYear,
  getDiaryRoleContext,
  getDivisionOptions,
  getSchoolInfo,
  getTodayIsoDate,
  loadIntegratedHomeworkRecords,
  loadLearningAssessments,
  loadLessonPlans,
  loadSyllabusRecords,
  loadTeacherTimetable,
  loadTeachers,
  loadTeachingEntries,
  markPlanConverted,
  resolveUdiseNumber,
  reviewTeachingEntry,
  saveLearningAssessment,
  saveLessonPlan,
  saveSyllabusConfig,
  saveTeachingEntry,
} from './teachingDiaryService';
import {
  DIARY_REPORT_TYPES,
  buildTeachingDiaryReport,
  exportDiaryReportPdf,
} from './teachingDiaryReports';
import TeachingDiaryPdfModal from './TeachingDiaryPdfModal';
import './TeachingDiary.css';

const PAGE_SIZE = 8;

function mergeCollectionById(loaded = [], current = [], idField) {
  const byId = new Map();
  (loaded || []).forEach((item) => {
    if (item?.[idField]) byId.set(String(item[idField]), item);
  });
  (current || []).forEach((item) => {
    if (item?.[idField]) byId.set(String(item[idField]), item);
  });
  return [...byId.values()];
}

function buildEmptyEntryForm(roleCtx, defaultYear) {
  return {
    entryId: '',
    academicYear: defaultYear,
    date: getTodayIsoDate(),
    teacherId: roleCtx.teacherId,
    teacherName: roleCtx.teacherName,
    className: '',
    division: '',
    subject: '',
    periodNumber: '1',
    periodTime: '',
    chapterName: '',
    topicName: '',
    subtopic: '',
    learningObjectives: '',
    teachingMethod: TEACHING_METHODS[0],
    teachingAids: '',
    teachingDuration: '40 mins',
    taughtToday: '',
    classroomActivities: '',
    questionsAsked: '',
    studentParticipation: 'Good',
    learningOutcomes: '',
    difficultiesFaced: '',
    teacherRemarks: '',
    classworkDetails: '',
    homeworkDetails: '',
    homeworkSubmissionDate: '',
    linkedHomeworkId: '',
    linkedPlanId: '',
    syllabusCompleted: true,
    status: 'draft',
    reviewStatus: 'pending',
    reviewRemarks: '',
    auditLog: [],
    createdAt: '',
  };
}

function buildEmptyPlanForm(roleCtx, defaultYear) {
  return {
    planId: '',
    academicYear: defaultYear,
    plannedDate: getTodayIsoDate(),
    teacherId: roleCtx.teacherId,
    teacherName: roleCtx.teacherName,
    className: '',
    division: '',
    subject: '',
    chapter: '',
    topic: '',
    learningObjectives: '',
    teachingMethod: TEACHING_METHODS[0],
    teachingMaterials: '',
    expectedLearningOutcomes: '',
    remarks: '',
    status: 'planned',
    auditLog: [],
  };
}

function buildEmptyAssessmentForm(roleCtx, defaultYear) {
  return {
    assessmentId: '',
    academicYear: defaultYear,
    date: getTodayIsoDate(),
    teacherId: roleCtx.teacherId,
    teacherName: roleCtx.teacherName,
    className: '',
    division: '',
    subject: '',
    entryId: '',
    chapterTopic: '',
    oralAssessment: '',
    writtenAssessment: '',
    classroomActivities: '',
    studentParticipation: 'Good',
    learningDifficulties: '',
    improvementRequired: '',
    generalClassPerformance: 'Good',
    auditLog: [],
  };
}

function TeachingDiary() {
  const udiseNumber = resolveUdiseNumber(localStorage.getItem('udiseNumber'));
  const roleCtx = useMemo(() => getDiaryRoleContext(), []);
  const defaultYear = useMemo(() => getCurrentAcademicYear(), []);
  const todayDate = useMemo(() => getTodayIsoDate(), []);
  const { classes, divisions } = useMemo(() => getClassDivData(), []);
  const isMarathi = (localStorage.getItem('language') || '').toLowerCase() === 'marathi';

  const [activeTab, setActiveTab] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState(null);

  const [schoolInfo, setSchoolInfo] = useState({ schoolName: 'Digital School' });
  const [teachers, setTeachers] = useState([]);
  const [entries, setEntries] = useState([]);
  const [plans, setPlans] = useState([]);
  const [syllabusConfigs, setSyllabusConfigs] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [homeworkRecords, setHomeworkRecords] = useState([]);
  const [timetable, setTimetable] = useState({ weekday: '', todaySlots: [], allSlots: [], assignedClasses: [] });

  // Dynamic subject list cache for active forms
  const [availableSubjects, setAvailableSubjects] = useState(DEFAULT_SCHOOL_SUBJECTS);

  // Dashboard & Global Filters
  const [filters, setFilters] = useState({
    academicYear: defaultYear,
    teacher: roleCtx.isReviewer ? '' : roleCtx.teacherName,
    className: '',
    division: '',
    subject: '',
    fromDate: '',
    toDate: '',
    search: '',
  });
  const [page, setPage] = useState(1);

  // Form states
  const [entryForm, setEntryForm] = useState(() => buildEmptyEntryForm(roleCtx, defaultYear));
  const [planForm, setPlanForm] = useState(() => buildEmptyPlanForm(roleCtx, defaultYear));
  const [syllabusForm, setSyllabusForm] = useState({
    academicYear: defaultYear,
    className: '',
    division: 'All',
    subject: '',
    totalChapters: '10',
    completedChapterInput: '',
    explicitCompletedChapters: [],
  });
  const [assessmentForm, setAssessmentForm] = useState(() =>
    buildEmptyAssessmentForm(roleCtx, defaultYear)
  );

  // Modals: View Entry, Principal Review, PDF Export, Delete Confirm
  const [viewEntry, setViewEntry] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ reviewStatus: 'reviewed', reviewRemarks: '' });
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Reports tab state
  const [reportType, setReportType] = useState('daily');

  const notify = useCallback((text, type = 'success') => {
    setBanner({ text, type });
  }, []);

  const refreshHomeworkRecords = useCallback(
    async (currentEntries) => {
      const merged = await loadIntegratedHomeworkRecords(udiseNumber, currentEntries);
      setHomeworkRecords(merged);
    },
    [udiseNumber]
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!roleCtx.canAccess) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [
          school,
          loadedTeachers,
          loadedEntries,
          loadedPlans,
          loadedSyllabus,
          loadedAssessments,
          loadedTimetable,
        ] = await Promise.all([
          getSchoolInfo(udiseNumber === 'default' ? '' : udiseNumber),
          loadTeachers(udiseNumber),
          loadTeachingEntries(udiseNumber),
          loadLessonPlans(udiseNumber),
          loadSyllabusRecords(udiseNumber),
          loadLearningAssessments(udiseNumber),
          loadTeacherTimetable(udiseNumber, roleCtx.teacherName, todayDate),
        ]);
        if (!active) return;
        setSchoolInfo(school || { schoolName: 'Digital School' });
        setTeachers(loadedTeachers);
        setEntries((prev) => mergeCollectionById(loadedEntries, prev, 'entryId'));
        setPlans((prev) => mergeCollectionById(loadedPlans, prev, 'planId'));
        setSyllabusConfigs((prev) => mergeCollectionById(loadedSyllabus, prev, 'syllabusId'));
        setAssessments((prev) => mergeCollectionById(loadedAssessments, prev, 'assessmentId'));
        setTimetable(loadedTimetable);
        await refreshHomeworkRecords(loadedEntries);
      } catch (err) {
        if (active) notify(`Unable to load Teaching Diary data: ${err.message}`, 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [udiseNumber, roleCtx.canAccess, roleCtx.teacherName, todayDate, refreshHomeworkRecords, notify]);

  const activeFormClass =
    activeTab === 'daily'
      ? entryForm.className
      : activeTab === 'planning'
        ? planForm.className
        : activeTab === 'syllabus'
          ? syllabusForm.className
          : activeTab === 'assessment'
            ? assessmentForm.className
            : filters.className;

  const activeFormDivision =
    activeTab === 'daily'
      ? entryForm.division
      : activeTab === 'planning'
        ? planForm.division
        : activeTab === 'assessment'
          ? assessmentForm.division
          : '';

  useEffect(() => {
    if (!activeFormClass) {
      setAvailableSubjects(DEFAULT_SCHOOL_SUBJECTS);
      return;
    }
    let active = true;
    fetchSubjectsForClass({
      udiseNumber: udiseNumber === 'default' ? '' : udiseNumber,
      academicYear: defaultYear,
      className: activeFormClass,
      division: activeFormDivision,
    })
      .then((list) => {
        if (active && Array.isArray(list) && list.length) {
          setAvailableSubjects(list);
        }
      })
      .catch(() => {
        if (active) setAvailableSubjects(DEFAULT_SCHOOL_SUBJECTS);
      });
    return () => {
      active = false;
    };
  }, [udiseNumber, defaultYear, activeFormClass, activeFormDivision]);

  // Role-scoped datasets
  const permittedEntries = useMemo(() => {
    if (roleCtx.isReviewer) return entries;
    return entries.filter((item) => canTeacherModifyRecord(item, roleCtx));
  }, [entries, roleCtx]);

  const permittedPlans = useMemo(() => {
    if (roleCtx.isReviewer) return plans;
    return plans.filter((item) => canTeacherModifyRecord(item, roleCtx));
  }, [plans, roleCtx]);

  const permittedAssessments = useMemo(() => {
    if (roleCtx.isReviewer) return assessments;
    return assessments.filter((item) => canTeacherModifyRecord(item, roleCtx));
  }, [assessments, roleCtx]);

  const permittedHomework = useMemo(() => {
    if (roleCtx.isReviewer) return homeworkRecords;
    return homeworkRecords.filter(
      (item) =>
        !item.teacherName ||
        String(item.teacherName).toLowerCase() === roleCtx.teacherName.toLowerCase()
    );
  }, [homeworkRecords, roleCtx]);

  const matchesFilters = useCallback(
    (item, dateField = 'date') => {
      const itemYear = item.academicYear || defaultYear;
      if (filters.academicYear && itemYear !== filters.academicYear) return false;
      if (
        filters.teacher &&
        !String(item.teacherName || '')
          .toLowerCase()
          .includes(filters.teacher.toLowerCase())
      ) {
        return false;
      }
      if (filters.className && item.className !== filters.className) return false;
      if (filters.division && item.division !== filters.division) return false;
      if (filters.subject && item.subject !== filters.subject) return false;
      const dt = item[dateField] || '';
      if (filters.fromDate && dt < filters.fromDate) return false;
      if (filters.toDate && dt > filters.toDate) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = [
          item.teacherName,
          item.className,
          item.subject,
          item.chapterName || item.chapter,
          item.topicName || item.topic,
          item.taughtToday,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [filters, defaultYear]
  );

  const filteredEntries = useMemo(
    () => permittedEntries.filter((e) => matchesFilters(e, 'date')),
    [permittedEntries, matchesFilters]
  );

  const syllabusProgressRows = useMemo(
    () =>
      computeSyllabusProgress({
        syllabusConfigs,
        entries: permittedEntries,
        academicYear: filters.academicYear,
        className: filters.className,
        division: filters.division,
        subject: filters.subject,
      }),
    [syllabusConfigs, permittedEntries, filters]
  );

  const pageCount = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const pagedEntries = filteredEntries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const schoolName = schoolInfo?.schoolName || 'Digital School';
  const schoolAddress = formatSchoolAddress(schoolInfo || {});

  // Timetable quick-start handler
  const startFromTimetableSlot = (slot) => {
    setEntryForm({
      ...buildEmptyEntryForm(roleCtx, defaultYear),
      date: todayDate,
      teacherName: slot.teacherName || roleCtx.teacherName,
      className: slot.className || '',
      division: slot.division || '',
      subject: slot.subject || '',
      periodNumber: slot.periodNumber || '1',
      periodTime: slot.periodTime || '',
    });
    setActiveTab('daily');
    notify(
      `Pre-filled Period ${slot.periodNumber} (${slot.className}${
        slot.division ? ` - ${slot.division}` : ''
      }, ${slot.subject}).`
    );
  };

  // Daily Entry handlers
  const handleSaveDailyEntry = async (status) => {
    if (busy) return;
    setBusy(true);
    try {
      const saved = await saveTeachingEntry(
        udiseNumber,
        {
          ...entryForm,
          status,
        },
        entries
      );
      const nextEntries = [
        saved,
        ...entries.filter((item) => item.entryId !== saved.entryId),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setEntries(nextEntries);

      if (entryForm.linkedPlanId && status === 'submitted') {
        const plan = plans.find((p) => p.planId === entryForm.linkedPlanId);
        if (plan) {
          const updatedPlan = await markPlanConverted(udiseNumber, plan, saved.entryId);
          if (updatedPlan) {
            setPlans((prev) =>
              prev.map((p) => (p.planId === updatedPlan.planId ? updatedPlan : p))
            );
          }
        }
      }

      await refreshHomeworkRecords(nextEntries);
      setEntryForm(buildEmptyEntryForm(roleCtx, defaultYear));
      notify(
        status === 'draft'
          ? 'Teaching Diary saved as draft.'
          : 'Daily Teaching Entry saved and synced successfully.'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleEditEntry = (entry) => {
    setEntryForm({
      ...buildEmptyEntryForm(roleCtx, defaultYear),
      ...entry,
    });
    setActiveTab('daily');
  };

  // Lesson Planning handlers
  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const saved = await saveLessonPlan(udiseNumber, planForm);
      setPlans((prev) => [saved, ...prev.filter((p) => p.planId !== saved.planId)]);
      setPlanForm(buildEmptyPlanForm(roleCtx, defaultYear));
      notify('Lesson plan saved.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConvertPlanToEntry = (plan) => {
    setEntryForm({
      ...buildEmptyEntryForm(roleCtx, defaultYear),
      academicYear: plan.academicYear || defaultYear,
      date: plan.plannedDate || todayDate,
      teacherId: plan.teacherId || roleCtx.teacherId,
      teacherName: plan.teacherName || roleCtx.teacherName,
      className: plan.className || '',
      division: plan.division || '',
      subject: plan.subject || '',
      chapterName: plan.chapter || '',
      topicName: plan.topic || '',
      learningObjectives: plan.learningObjectives || '',
      teachingMethod: plan.teachingMethod || TEACHING_METHODS[0],
      teachingAids: plan.teachingMaterials || '',
      learningOutcomes: plan.expectedLearningOutcomes || '',
      teacherRemarks: plan.remarks || '',
      linkedPlanId: plan.planId,
    });
    setActiveTab('daily');
    notify(`Loaded Lesson Plan "${plan.chapter}" into Daily Teaching Entry.`);
  };

  // Syllabus handler
  const handleSaveSyllabus = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const chaptersList = syllabusForm.completedChapterInput
        ? syllabusForm.completedChapterInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : syllabusForm.explicitCompletedChapters;

      const saved = await saveSyllabusConfig(udiseNumber, {
        ...syllabusForm,
        explicitCompletedChapters: chaptersList,
      });
      setSyllabusConfigs((prev) => [
        saved,
        ...prev.filter((item) => item.syllabusId !== saved.syllabusId),
      ]);
      notify(`Syllabus targets updated for ${saved.className} · ${saved.subject}.`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Assessment handler
  const handleSaveAssessment = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const saved = await saveLearningAssessment(udiseNumber, assessmentForm);
      setAssessments((prev) => [
        saved,
        ...prev.filter((item) => item.assessmentId !== saved.assessmentId),
      ]);
      setAssessmentForm(buildEmptyAssessmentForm(roleCtx, defaultYear));
      notify('Student learning assessment saved.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Principal Review handler
  const handleSubmitReview = async (statusValue) => {
    if (!reviewTarget || busy) return;
    setBusy(true);
    try {
      const updated = await reviewTeachingEntry(udiseNumber, reviewTarget, {
        reviewStatus: statusValue,
        reviewRemarks: reviewForm.reviewRemarks,
      });
      setEntries((prev) => prev.map((e) => (e.entryId === updated.entryId ? updated : e)));
      setReviewTarget(null);
      notify(
        statusValue === 'reviewed'
          ? `Entry marked as Reviewed.`
          : `Entry marked as Needs Correction.`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Confirmed Delete handler
  const handleConfirmedDelete = async () => {
    if (!deleteConfirm || busy) return;
    setBusy(true);
    try {
      if (deleteConfirm.type === 'entry') {
        await deleteTeachingEntry(udiseNumber, deleteConfirm.id);
        const nextEntries = entries.filter((e) => e.entryId !== deleteConfirm.id);
        setEntries(nextEntries);
        await refreshHomeworkRecords(nextEntries);
        notify('Teaching entry deleted.');
      } else if (deleteConfirm.type === 'plan') {
        await deleteLessonPlan(udiseNumber, deleteConfirm.id);
        setPlans((prev) => prev.filter((p) => p.planId !== deleteConfirm.id));
        notify('Lesson plan deleted.');
      } else if (deleteConfirm.type === 'assessment') {
        await deleteLearningAssessment(udiseNumber, deleteConfirm.id);
        setAssessments((prev) => prev.filter((a) => a.assessmentId !== deleteConfirm.id));
        notify('Learning assessment deleted.');
      }
      setDeleteConfirm(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Reports computation
  const activeReport = useMemo(
    () =>
      buildTeachingDiaryReport({
        type: reportType,
        entries: filteredEntries,
        syllabusRows: syllabusProgressRows,
      }),
    [reportType, filteredEntries, syllabusProgressRows]
  );

  if (!roleCtx.canAccess) {
    return (
      <main className="td-page main-content-of-page">
        <div className="td-panel">
          <div className="td-empty">
            <strong>Access not granted</strong>
            <span>Ask your school administrator to grant access to the Teaching Diary module.</span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="td-page main-content-of-page">
      <div className="td-shell">
        <header className="td-hero">
          <div className="td-hero-brand">
            <div className="td-hero-icon" aria-hidden="true">
              <FaBookOpen />
            </div>
            <div>
              <span className="td-eyebrow">
                {isMarathi ? 'शिक्षण दैनंदिनी' : 'ACADEMIC TEACHING RECORD'}
              </span>
              <h1>Teaching Diary</h1>
              <p>
                Daily period-wise teaching log, lesson planning, syllabus progress, assessments,
                and principal review.
              </p>
            </div>
          </div>

          <div className="td-hero-actions">
            <span className="td-year-pill">
              <FaCalendarAlt aria-hidden="true" /> Year: <strong>{filters.academicYear}</strong>
            </span>
            <button
              type="button"
              className="td-btn td-btn-light"
              onClick={() => setPdfModalOpen(true)}
            >
              <FaFilePdf aria-hidden="true" /> Generate Teaching Diary PDF
            </button>
            <button
              type="button"
              className="td-btn td-btn-primary"
              onClick={() => {
                setEntryForm(buildEmptyEntryForm(roleCtx, defaultYear));
                setActiveTab('daily');
              }}
            >
              <FaPlus aria-hidden="true" /> New Daily Entry
            </button>
          </div>
        </header>

        <nav className="td-section-nav" aria-label="Teaching Diary Sections">
          <div className="td-section-nav-left">
            <span className="td-section-pill">
              Section {Math.max(1, TEACHING_DIARY_TABS.findIndex((t) => t.key === activeTab) + 1)}{' '}
              of {TEACHING_DIARY_TABS.length}
            </span>
            <label className="td-section-dropdown">
              <span className="td-sr-only">Select Teaching Diary Section</span>
              <select
                aria-label="Select Teaching Diary Section"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
              >
                {TEACHING_DIARY_TABS.map((tab, idx) => (
                  <option key={tab.key} value={tab.key}>
                    {String(idx + 1).padStart(2, '0')}. {isMarathi ? tab.marathi : tab.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="td-row-actions">
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={TEACHING_DIARY_TABS.findIndex((t) => t.key === activeTab) <= 0}
              onClick={() => {
                const idx = TEACHING_DIARY_TABS.findIndex((t) => t.key === activeTab);
                if (idx > 0) setActiveTab(TEACHING_DIARY_TABS[idx - 1].key);
              }}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={
                TEACHING_DIARY_TABS.findIndex((t) => t.key === activeTab) >=
                TEACHING_DIARY_TABS.length - 1
              }
              onClick={() => {
                const idx = TEACHING_DIARY_TABS.findIndex((t) => t.key === activeTab);
                if (idx < TEACHING_DIARY_TABS.length - 1) {
                  setActiveTab(TEACHING_DIARY_TABS[idx + 1].key);
                }
              }}
            >
              Next →
            </button>
          </div>
        </nav>

        {banner && (
          <div
            className={`td-alert ${
              banner.type === 'error'
                ? 'td-alert-error'
                : banner.type === 'info'
                  ? 'td-alert-info'
                  : 'td-alert-success'
            }`}
            role="status"
          >
            <span>{banner.text}</span>
            <button
              type="button"
              className="td-btn td-btn-sm td-btn-light"
              aria-label="Dismiss message"
              onClick={() => setBanner(null)}
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Shared Filter Bar on Reports */}
        {activeTab === 'reports' && (
          <section className="td-panel" aria-label="Teaching Diary Filters">
            <div className="td-filter-grid">
              <label className="td-field">
                <span>Academic Year</span>
                <select
                  aria-label="Filter Academic Year"
                  value={filters.academicYear}
                  onChange={(e) => setFilters((f) => ({ ...f, academicYear: e.target.value }))}
                >
                  <option value={defaultYear}>{defaultYear}</option>
                  <option value="2025-2026">2025-2026</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="">All Years</option>
                </select>
              </label>

              <label className="td-field">
                <span>Teacher</span>
                {roleCtx.isReviewer ? (
                  <select
                    aria-label="Filter Teacher"
                    value={filters.teacher}
                    onChange={(e) => setFilters((f) => ({ ...f, teacher: e.target.value }))}
                  >
                    <option value="">All Teachers</option>
                    {teachers.map((t) => (
                      <option key={t.teacherId || t.name} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type="text" readOnly value={roleCtx.teacherName} aria-label="Filter Teacher" />
                )}
              </label>

              <label className="td-field">
                <span>Class</span>
                <select
                  aria-label="Filter Class"
                  value={filters.className}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, className: e.target.value, division: '' }))
                  }
                >
                  <option value="">All Classes</option>
                  {classes.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Division</span>
                <select
                  aria-label="Filter Division"
                  value={filters.division}
                  onChange={(e) => setFilters((f) => ({ ...f, division: e.target.value }))}
                >
                  <option value="">All Divisions</option>
                  {getDivisionOptions(filters.className, divisions).map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Subject</span>
                <select
                  aria-label="Filter Subject"
                  value={filters.subject}
                  onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))}
                >
                  <option value="">All Subjects</option>
                  {DEFAULT_SCHOOL_SUBJECTS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Search</span>
                <input
                  type="text"
                  placeholder="Chapter, topic, teacher..."
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>From Date</span>
                <input
                  type="date"
                  value={filters.fromDate}
                  onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>To Date</span>
                <input
                  type="date"
                  value={filters.toDate}
                  onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
                />
              </label>
            </div>
          </section>
        )}

        {/* TAB 1: DAILY TEACHING ENTRY */}
        {activeTab === 'daily' && (
          <>
            {timetable.todaySlots.length > 0 && (
              <section className="td-panel">
                <div className="td-panel-head">
                  <div>
                    <h2>Today&apos;s Timetable ({timetable.weekday || 'Today'})</h2>
                    <p>
                      Click Start Entry to auto-fill class, division, subject, and period into
                      Daily Teaching Entry.
                    </p>
                  </div>
                </div>
                <div className="td-timetable-grid">
                  {timetable.todaySlots.map((slot) => (
                    <div className="td-timetable-card" key={slot.id}>
                      <div>
                        <strong>
                          Period {slot.periodNumber} · {slot.subject}
                        </strong>
                        <div>
                          <span>
                            {slot.className}
                            {slot.division ? ` - ${slot.division}` : ''}
                            {slot.periodTime ? ` · ${slot.periodTime}` : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="td-btn td-btn-primary td-btn-sm"
                        onClick={() => startFromTimetableSlot(slot)}
                      >
                        <FaPlus aria-hidden="true" /> Start Entry
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="td-panel">
            <div className="td-panel-head">
              <div>
                <h2>{entryForm.entryId ? 'Edit Daily Teaching Entry' : 'Daily Teaching Entry'}</h2>
                <p>
                  Record period-wise actual classroom teaching, learning outcomes, and homework.
                </p>
              </div>
              {timetable.todaySlots.length > 0 && (
                <div className="td-row-actions">
                  {timetable.todaySlots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      className="td-btn td-btn-light td-btn-sm"
                      onClick={() => startFromTimetableSlot(slot)}
                    >
                      P{slot.periodNumber}: {slot.className} {slot.subject}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="td-form-section-title">1. Basic Information</div>
            <div className="td-form-grid">
              <label className="td-field">
                <span>Date *</span>
                <input
                  type="date"
                  aria-label="Entry Date"
                  value={entryForm.date}
                  onChange={(e) => setEntryForm((f) => ({ ...f, date: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Teacher Name</span>
                {roleCtx.isReviewer && teachers.length > 0 ? (
                  <select
                    aria-label="Entry Teacher"
                    value={entryForm.teacherName}
                    onChange={(e) => {
                      const picked = teachers.find((t) => t.name === e.target.value);
                      setEntryForm((f) => ({
                        ...f,
                        teacherName: e.target.value,
                        teacherId: picked?.teacherId || f.teacherId,
                      }));
                    }}
                  >
                    <option value={roleCtx.teacherName}>{roleCtx.teacherName}</option>
                    {teachers
                      .filter((t) => t.name !== roleCtx.teacherName)
                      .map((t) => (
                        <option key={t.teacherId || t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    aria-label="Entry Teacher"
                    value={entryForm.teacherName}
                  />
                )}
              </label>

              <label className="td-field">
                <span>Class *</span>
                <select
                  aria-label="Entry Class"
                  value={entryForm.className}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, className: e.target.value, division: '' }))
                  }
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Division</span>
                <select
                  aria-label="Entry Division"
                  value={entryForm.division}
                  onChange={(e) => setEntryForm((f) => ({ ...f, division: e.target.value }))}
                >
                  <option value="">Select Division</option>
                  {getDivisionOptions(entryForm.className, divisions).map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Subject *</span>
                <select
                  aria-label="Entry Subject"
                  value={entryForm.subject}
                  onChange={(e) => setEntryForm((f) => ({ ...f, subject: e.target.value }))}
                >
                  <option value="">Select Subject</option>
                  {availableSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Period Number *</span>
                <input
                  type="text"
                  aria-label="Period Number"
                  placeholder="e.g. 1"
                  value={entryForm.periodNumber}
                  onChange={(e) => setEntryForm((f) => ({ ...f, periodNumber: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Period Time</span>
                <input
                  type="text"
                  aria-label="Period Time"
                  placeholder="e.g. 10:15 AM - 10:55 AM"
                  value={entryForm.periodTime}
                  onChange={(e) => setEntryForm((f) => ({ ...f, periodTime: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Teaching Duration</span>
                <input
                  type="text"
                  aria-label="Teaching Duration"
                  placeholder="e.g. 40 mins"
                  value={entryForm.teachingDuration}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, teachingDuration: e.target.value }))
                  }
                />
              </label>
            </div>

            <div className="td-form-section-title">2. Lesson Details</div>
            <div className="td-form-grid cols-3">
              <label className="td-field">
                <span>Chapter Name</span>
                <input
                  type="text"
                  aria-label="Chapter Name"
                  placeholder="e.g. Chapter 4: Fractions"
                  value={entryForm.chapterName}
                  onChange={(e) => setEntryForm((f) => ({ ...f, chapterName: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Topic Name</span>
                <input
                  type="text"
                  aria-label="Topic Name"
                  placeholder="e.g. Equivalent Fractions"
                  value={entryForm.topicName}
                  onChange={(e) => setEntryForm((f) => ({ ...f, topicName: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Subtopic</span>
                <input
                  type="text"
                  aria-label="Subtopic"
                  value={entryForm.subtopic}
                  onChange={(e) => setEntryForm((f) => ({ ...f, subtopic: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Teaching Method</span>
                <select
                  aria-label="Teaching Method"
                  value={entryForm.teachingMethod}
                  onChange={(e) => setEntryForm((f) => ({ ...f, teachingMethod: e.target.value }))}
                >
                  {TEACHING_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field td-field-span-2">
                <span>Teaching Aids / Materials (TLM / ICT)</span>
                <input
                  type="text"
                  aria-label="Teaching Aids"
                  placeholder="Blackboard, Fraction strips, Charts, Smartboard..."
                  value={entryForm.teachingAids}
                  onChange={(e) => setEntryForm((f) => ({ ...f, teachingAids: e.target.value }))}
                />
              </label>

              <label className="td-field td-field-wide">
                <span>Learning Objectives</span>
                <textarea
                  rows={2}
                  aria-label="Learning Objectives"
                  value={entryForm.learningObjectives}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, learningObjectives: e.target.value }))
                  }
                />
              </label>
            </div>

            <div className="td-form-section-title">3. Actual Teaching Record</div>
            <div className="td-form-grid cols-2">
              <label className="td-field td-field-wide">
                <span>What Was Taught Today</span>
                <textarea
                  rows={3}
                  aria-label="What Was Taught Today"
                  placeholder="Summarize concepts explained and worked examples covered in class..."
                  value={entryForm.taughtToday}
                  onChange={(e) => setEntryForm((f) => ({ ...f, taughtToday: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Classroom Activities</span>
                <textarea
                  rows={2}
                  aria-label="Classroom Activities"
                  value={entryForm.classroomActivities}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, classroomActivities: e.target.value }))
                  }
                />
              </label>

              <label className="td-field">
                <span>Questions Asked</span>
                <textarea
                  rows={2}
                  aria-label="Questions Asked"
                  value={entryForm.questionsAsked}
                  onChange={(e) => setEntryForm((f) => ({ ...f, questionsAsked: e.target.value }))}
                />
              </label>

              <label className="td-field">
                <span>Student Participation</span>
                <select
                  aria-label="Student Participation"
                  value={entryForm.studentParticipation}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, studentParticipation: e.target.value }))
                  }
                >
                  {PERFORMANCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </label>

              <label className="td-field">
                <span>Learning Outcomes</span>
                <input
                  type="text"
                  aria-label="Learning Outcomes"
                  value={entryForm.learningOutcomes}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, learningOutcomes: e.target.value }))
                  }
                />
              </label>

              <label className="td-field">
                <span>Difficulties Faced</span>
                <input
                  type="text"
                  aria-label="Difficulties Faced"
                  value={entryForm.difficultiesFaced}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, difficultiesFaced: e.target.value }))
                  }
                />
              </label>

              <label className="td-field">
                <span>Teacher Remarks</span>
                <input
                  type="text"
                  aria-label="Teacher Remarks"
                  value={entryForm.teacherRemarks}
                  onChange={(e) => setEntryForm((f) => ({ ...f, teacherRemarks: e.target.value }))}
                />
              </label>
            </div>

            <div className="td-form-section-title">4. Classwork &amp; Homework</div>
            <div className="td-form-grid cols-3">
              <label className="td-field">
                <span>Classwork Details</span>
                <textarea
                  rows={2}
                  aria-label="Classwork Details"
                  value={entryForm.classworkDetails}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, classworkDetails: e.target.value }))
                  }
                />
              </label>

              <label className="td-field">
                <span>Homework Details (Synced with Homework Module)</span>
                <textarea
                  rows={2}
                  aria-label="Homework Details"
                  value={entryForm.homeworkDetails}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, homeworkDetails: e.target.value }))
                  }
                />
              </label>

              <label className="td-field">
                <span>Homework Submission Date</span>
                <input
                  type="date"
                  aria-label="Homework Submission Date"
                  value={entryForm.homeworkSubmissionDate}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, homeworkSubmissionDate: e.target.value }))
                  }
                />
              </label>
            </div>

            <label className="td-check-row">
              <input
                type="checkbox"
                checked={entryForm.syllabusCompleted !== false}
                onChange={(e) =>
                  setEntryForm((f) => ({ ...f, syllabusCompleted: e.target.checked }))
                }
              />
              <span>Mark chapter/topic completed in Syllabus progress when saved</span>
            </label>

            <div className="td-form-actions">
              {entryForm.entryId && (
                <button
                  type="button"
                  className="td-btn td-btn-light"
                  onClick={() => setViewEntry(entryForm)}
                >
                  <FaEye aria-hidden="true" /> View
                </button>
              )}
              <button
                type="button"
                className="td-btn td-btn-primary"
                disabled={busy}
                onClick={() => handleSaveDailyEntry('submitted')}
              >
                <FaCheckCircle aria-hidden="true" /> Save Entry
              </button>
            </div>
          </section>

            {/* Saved Daily Teaching Entries Table */}
            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h3>Saved Daily Teaching Entries</h3>
                  <p>Period-wise actual teaching logs, status, and Principal review feedback.</p>
                </div>
              </div>

              {loading ? (
                <div className="td-empty">
                  <strong>Loading Teaching Diary records…</strong>
                </div>
              ) : pagedEntries.length === 0 ? (
                <div className="td-empty">
                  <strong>No teaching entries found</strong>
                  <span>Save your first period-wise teaching entry above.</span>
                </div>
              ) : (
                <>
                  <div className="td-table-wrap">
                    <table className="td-table">
                      <thead>
                        <tr>
                          <th>Date &amp; Period</th>
                          <th>Teacher</th>
                          <th>Class / Div</th>
                          <th>Subject</th>
                          <th>Chapter &amp; Topic</th>
                          <th>Status</th>
                          <th>Principal Review</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedEntries.map((entry) => (
                          <tr key={entry.entryId}>
                            <td>
                              <strong>{entry.date}</strong>
                              <div>
                                <small>
                                  Period {entry.periodNumber}
                                  {entry.periodTime ? ` (${entry.periodTime})` : ''}
                                </small>
                              </div>
                            </td>
                            <td>{entry.teacherName}</td>
                            <td>
                              {entry.className}
                              {entry.division ? ` - ${entry.division}` : ''}
                            </td>
                            <td>{entry.subject}</td>
                            <td>
                              <strong>{entry.chapterName || '—'}</strong>
                              {entry.topicName && (
                                <div>
                                  <small>{entry.topicName}</small>
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={`td-badge ${entry.status}`}>
                                {entry.status === 'submitted' ? 'Completed' : 'Draft'}
                              </span>
                            </td>
                            <td>
                              <span className={`td-badge ${entry.reviewStatus || 'pending'}`}>
                                {entry.reviewStatus === 'reviewed'
                                  ? 'Reviewed'
                                  : entry.reviewStatus === 'needs_correction'
                                    ? 'Needs Correction'
                                    : 'Pending Review'}
                              </span>
                              {entry.reviewRemarks && (
                                <div>
                                  <small>{entry.reviewRemarks}</small>
                                </div>
                              )}
                            </td>
                            <td>
                              <div className="td-action-icons">
                                <button
                                  type="button"
                                  className="td-icon-action is-view"
                                  title="View"
                                  aria-label={`View entry ${entry.chapterName || entry.subject}`}
                                  onClick={() => setViewEntry(entry)}
                                >
                                  <FaEye aria-hidden="true" />
                                </button>
                                {canTeacherModifyRecord(entry, roleCtx) && (
                                  <button
                                    type="button"
                                    className="td-icon-action is-edit"
                                    title="Edit"
                                    aria-label={`Edit entry ${entry.chapterName || entry.subject}`}
                                    onClick={() => handleEditEntry(entry)}
                                  >
                                    <FaEdit aria-hidden="true" />
                                  </button>
                                )}
                                {canTeacherModifyRecord(entry, roleCtx) && (
                                  <button
                                    type="button"
                                    className="td-icon-action is-delete"
                                    title="Delete"
                                    aria-label={`Delete entry ${entry.chapterName || entry.subject}`}
                                    onClick={() =>
                                      setDeleteConfirm({
                                        type: 'entry',
                                        id: entry.entryId,
                                        label: `${entry.date} · ${entry.subject} (Period ${entry.periodNumber})`,
                                      })
                                    }
                                  >
                                    <FaTrash aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="td-pagination">
                    <span>
                      Showing {(page - 1) * PAGE_SIZE + 1}–
                      {Math.min(page * PAGE_SIZE, filteredEntries.length)} of{' '}
                      {filteredEntries.length} entries
                    </span>
                    <div>
                      <button
                        type="button"
                        className="td-btn td-btn-light td-btn-sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>
                      <span>
                        Page {page} of {pageCount}
                      </span>
                      <button
                        type="button"
                        className="td-btn td-btn-light td-btn-sm"
                        disabled={page >= pageCount}
                        onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        )}

        {/* TAB 3: LESSON PLANNING */}
        {activeTab === 'planning' && (
          <>
            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h2>Lesson Planning (Upcoming Lessons)</h2>
                  <p>
                    Plan upcoming lessons separately. Planned lessons do not count toward Completed
                    Syllabus until converted and saved as a Daily Teaching Entry.
                  </p>
                </div>
              </div>
              <form onSubmit={handleSavePlan}>
                <div className="td-form-grid">
                  <label className="td-field">
                    <span>Planned Date *</span>
                    <input
                      type="date"
                      aria-label="Planned Date"
                      value={planForm.plannedDate}
                      onChange={(e) => setPlanForm((f) => ({ ...f, plannedDate: e.target.value }))}
                    />
                  </label>
                  <label className="td-field">
                    <span>Class *</span>
                    <select
                      aria-label="Plan Class"
                      value={planForm.className}
                      onChange={(e) =>
                        setPlanForm((f) => ({ ...f, className: e.target.value, division: '' }))
                      }
                    >
                      <option value="">Select Class</option>
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Division</span>
                    <select
                      aria-label="Plan Division"
                      value={planForm.division}
                      onChange={(e) => setPlanForm((f) => ({ ...f, division: e.target.value }))}
                    >
                      <option value="">Select Division</option>
                      {getDivisionOptions(planForm.className, divisions).map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Subject *</span>
                    <select
                      aria-label="Plan Subject"
                      value={planForm.subject}
                      onChange={(e) => setPlanForm((f) => ({ ...f, subject: e.target.value }))}
                    >
                      <option value="">Select Subject</option>
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Chapter *</span>
                    <input
                      type="text"
                      aria-label="Plan Chapter"
                      value={planForm.chapter}
                      onChange={(e) => setPlanForm((f) => ({ ...f, chapter: e.target.value }))}
                    />
                  </label>
                  <label className="td-field">
                    <span>Topic</span>
                    <input
                      type="text"
                      aria-label="Plan Topic"
                      value={planForm.topic}
                      onChange={(e) => setPlanForm((f) => ({ ...f, topic: e.target.value }))}
                    />
                  </label>
                  <label className="td-field">
                    <span>Teaching Method</span>
                    <select
                      aria-label="Plan Teaching Method"
                      value={planForm.teachingMethod}
                      onChange={(e) =>
                        setPlanForm((f) => ({ ...f, teachingMethod: e.target.value }))
                      }
                    >
                      {TEACHING_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Teaching Materials</span>
                    <input
                      type="text"
                      aria-label="Teaching Materials"
                      value={planForm.teachingMaterials}
                      onChange={(e) =>
                        setPlanForm((f) => ({ ...f, teachingMaterials: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Learning Objectives</span>
                    <textarea
                      rows={2}
                      aria-label="Plan Learning Objectives"
                      value={planForm.learningObjectives}
                      onChange={(e) =>
                        setPlanForm((f) => ({ ...f, learningObjectives: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Expected Learning Outcomes</span>
                    <textarea
                      rows={2}
                      aria-label="Expected Learning Outcomes"
                      value={planForm.expectedLearningOutcomes}
                      onChange={(e) =>
                        setPlanForm((f) => ({ ...f, expectedLearningOutcomes: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-wide">
                    <span>Remarks</span>
                    <input
                      type="text"
                      aria-label="Plan Remarks"
                      value={planForm.remarks}
                      onChange={(e) => setPlanForm((f) => ({ ...f, remarks: e.target.value }))}
                    />
                  </label>
                </div>
                <div className="td-form-actions">
                  {planForm.planId && (
                    <button
                      type="button"
                      className="td-btn td-btn-light"
                      onClick={() => setPlanForm(buildEmptyPlanForm(roleCtx, defaultYear))}
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" className="td-btn td-btn-primary" disabled={busy}>
                    <FaSave aria-hidden="true" /> {planForm.planId ? 'Update Lesson Plan' : 'Save Lesson Plan'}
                  </button>
                </div>
              </form>
            </section>

            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h3>Saved Lesson Plans</h3>
                  <p>Convert any planned lesson directly into a Daily Teaching Entry once taught.</p>
                </div>
              </div>
              {permittedPlans.length === 0 ? (
                <div className="td-empty">
                  <strong>No lesson plans created yet</strong>
                </div>
              ) : (
                <div className="td-table-wrap">
                  <table className="td-table">
                    <thead>
                      <tr>
                        <th>Planned Date</th>
                        <th>Class / Div</th>
                        <th>Subject</th>
                        <th>Chapter &amp; Topic</th>
                        <th>Method &amp; Materials</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {permittedPlans.map((plan) => (
                        <tr key={plan.planId}>
                          <td>{plan.plannedDate}</td>
                          <td>
                            {plan.className}
                            {plan.division ? ` - ${plan.division}` : ''}
                          </td>
                          <td>{plan.subject}</td>
                          <td>
                            <strong>{plan.chapter}</strong>
                            {plan.topic && (
                              <div>
                                <small>{plan.topic}</small>
                              </div>
                            )}
                          </td>
                          <td>
                            {plan.teachingMethod}
                            {plan.teachingMaterials && (
                              <div>
                                <small>{plan.teachingMaterials}</small>
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`td-badge ${plan.status}`}>
                              {plan.status === 'converted' ? 'Converted to Entry' : 'Planned'}
                            </span>
                          </td>
                          <td>
                            <div className="td-row-actions">
                              <button
                                type="button"
                                className="td-btn td-btn-primary td-btn-sm"
                                onClick={() => handleConvertPlanToEntry(plan)}
                              >
                                <FaExchangeAlt aria-hidden="true" /> Convert to Daily Entry
                              </button>
                              <button
                                type="button"
                                className="td-btn td-btn-light td-btn-sm"
                                onClick={() => setPlanForm(plan)}
                              >
                                <FaEdit aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="td-btn td-btn-danger td-btn-sm"
                                aria-label={`Delete plan ${plan.chapter}`}
                                onClick={() =>
                                  setDeleteConfirm({
                                    type: 'plan',
                                    id: plan.planId,
                                    label: `${plan.plannedDate} · ${plan.chapter}`,
                                  })
                                }
                              >
                                <FaTrash aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 4: COMPLETED SYLLABUS */}
        {activeTab === 'syllabus' && (
          <>
            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h2>Configure Subject Total Chapters</h2>
                  <p>
                    Set total chapters per subject and optionally record completed chapters. Completed
                    Daily Teaching Entries automatically update subject progress (planned lessons are
                    excluded).
                  </p>
                </div>
              </div>
              <form onSubmit={handleSaveSyllabus}>
                <div className="td-form-grid">
                  <label className="td-field">
                    <span>Class *</span>
                    <select
                      aria-label="Syllabus Class"
                      value={syllabusForm.className}
                      onChange={(e) =>
                        setSyllabusForm((f) => ({ ...f, className: e.target.value }))
                      }
                    >
                      <option value="">Select Class</option>
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Division</span>
                    <select
                      aria-label="Syllabus Division"
                      value={syllabusForm.division}
                      onChange={(e) =>
                        setSyllabusForm((f) => ({ ...f, division: e.target.value }))
                      }
                    >
                      <option value="All">All</option>
                      {getDivisionOptions(syllabusForm.className, divisions).map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Subject *</span>
                    <select
                      aria-label="Syllabus Subject"
                      value={syllabusForm.subject}
                      onChange={(e) => setSyllabusForm((f) => ({ ...f, subject: e.target.value }))}
                    >
                      <option value="">Select Subject</option>
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Total Chapters *</span>
                    <input
                      type="number"
                      min="1"
                      aria-label="Total Chapters"
                      value={syllabusForm.totalChapters}
                      onChange={(e) =>
                        setSyllabusForm((f) => ({ ...f, totalChapters: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-wide">
                    <span>Explicitly Completed Chapters (comma-separated, optional)</span>
                    <input
                      type="text"
                      aria-label="Explicitly Completed Chapters"
                      placeholder="e.g. Ch 1 Numbers, Ch 2 Addition"
                      value={syllabusForm.completedChapterInput}
                      onChange={(e) =>
                        setSyllabusForm((f) => ({ ...f, completedChapterInput: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="td-form-actions">
                  <button type="submit" className="td-btn td-btn-primary" disabled={busy}>
                    <FaSave aria-hidden="true" /> Update Syllabus Progress
                  </button>
                </div>
              </form>
            </section>

            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h3>Subject-wise Syllabus Progress</h3>
                </div>
              </div>
              {syllabusProgressRows.length === 0 ? (
                <div className="td-empty">
                  <strong>No syllabus records yet</strong>
                  <span>
                    Configure total chapters above or save completed Daily Teaching Entries.
                  </span>
                </div>
              ) : (
                <div className="td-table-wrap">
                  <table className="td-table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Division</th>
                        <th>Subject</th>
                        <th>Total Chapters</th>
                        <th>Completed Chapters</th>
                        <th>Pending Chapters</th>
                        <th>Completion %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syllabusProgressRows.map((row) => (
                        <tr key={row.syllabusId}>
                          <td>{row.className}</td>
                          <td>{row.division}</td>
                          <td>
                            <strong>{row.subject}</strong>
                          </td>
                          <td>{row.totalChapters}</td>
                          <td>
                            {row.completedChapters}
                            {row.completedChaptersList.length > 0 && (
                              <div>
                                <small>{row.completedChaptersList.join(', ')}</small>
                              </div>
                            )}
                          </td>
                          <td>{row.pendingChapters}</td>
                          <td>
                            <div className="td-progress-wrap">
                              <div className="td-progress-track">
                                <div
                                  className="td-progress-fill"
                                  style={{ width: `${row.completionPercentage}%` }}
                                />
                              </div>
                              <strong>{row.completionPercentage}%</strong>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 5: HOMEWORK & CLASSWORK RECORD */}
        {activeTab === 'homework' && (
          <section className="td-panel">
            <div className="td-panel-head">
              <div>
                <h2>Homework &amp; Classwork Record</h2>
                <p>
                  Unified, deduplicated view of classwork and homework synced from Daily Teaching
                  Entries and the Homework module.
                </p>
              </div>
            </div>

            {permittedHomework.length === 0 ? (
              <div className="td-empty">
                <strong>No classwork or homework records found</strong>
                <span>Add homework details in Daily Teaching Entry to populate automatically.</span>
              </div>
            ) : (
              <div className="td-table-wrap">
                <table className="td-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Class / Div</th>
                      <th>Subject</th>
                      <th>Chapter</th>
                      <th>Classwork Details</th>
                      <th>Homework Description</th>
                      <th>Submission Date</th>
                      <th>Remarks / Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permittedHomework.map((item) => (
                      <tr key={item.id}>
                        <td>{item.date}</td>
                        <td>
                          {item.className}
                          {item.division ? ` - ${item.division}` : ''}
                        </td>
                        <td>{item.subject}</td>
                        <td>{item.chapter}</td>
                        <td>{item.classworkDetails}</td>
                        <td>{item.homeworkDescription}</td>
                        <td>{item.submissionDate}</td>
                        <td>
                          <span className="td-badge planned">{item.source}</span>
                          {item.remarks !== '—' && (
                            <div>
                              <small>{item.remarks}</small>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 6: STUDENT LEARNING ASSESSMENT */}
        {activeTab === 'assessment' && (
          <>
            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h2>Student Learning Assessment</h2>
                  <p>
                    Record oral/written assessments, participation, difficulties, and remedial
                    needs linked to teaching entries.
                  </p>
                </div>
              </div>
              <form onSubmit={handleSaveAssessment}>
                <div className="td-form-grid">
                  <label className="td-field">
                    <span>Date</span>
                    <input
                      type="date"
                      aria-label="Assessment Date"
                      value={assessmentForm.date}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, date: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field">
                    <span>Class *</span>
                    <select
                      aria-label="Assessment Class"
                      value={assessmentForm.className}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, className: e.target.value, division: '' }))
                      }
                    >
                      <option value="">Select Class</option>
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Division</span>
                    <select
                      aria-label="Assessment Division"
                      value={assessmentForm.division}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, division: e.target.value }))
                      }
                    >
                      <option value="">Select Division</option>
                      {getDivisionOptions(assessmentForm.className, divisions).map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Subject *</span>
                    <select
                      aria-label="Assessment Subject"
                      value={assessmentForm.subject}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, subject: e.target.value }))
                      }
                    >
                      <option value="">Select Subject</option>
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Linked Daily Teaching Entry (optional)</span>
                    <select
                      aria-label="Linked Teaching Entry"
                      value={assessmentForm.entryId}
                      onChange={(e) => {
                        const matched = permittedEntries.find(
                          (ent) => ent.entryId === e.target.value
                        );
                        setAssessmentForm((f) => ({
                          ...f,
                          entryId: e.target.value,
                          className: matched?.className || f.className,
                          division: matched?.division || f.division,
                          subject: matched?.subject || f.subject,
                          chapterTopic: matched
                            ? `${matched.chapterName} ${matched.topicName}`.trim()
                            : f.chapterTopic,
                        }));
                      }}
                    >
                      <option value="">Select Teaching Entry</option>
                      {permittedEntries.map((ent) => (
                        <option key={ent.entryId} value={ent.entryId}>
                          {ent.date} · P{ent.periodNumber} · {ent.className} {ent.subject} (
                          {ent.chapterName || 'Entry'})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>Student Participation</span>
                    <select
                      aria-label="Assessment Participation"
                      value={assessmentForm.studentParticipation}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, studentParticipation: e.target.value }))
                      }
                    >
                      {PERFORMANCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field">
                    <span>General Class Performance</span>
                    <select
                      aria-label="General Class Performance"
                      value={assessmentForm.generalClassPerformance}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({
                          ...f,
                          generalClassPerformance: e.target.value,
                        }))
                      }
                    >
                      {PERFORMANCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Oral Assessment</span>
                    <textarea
                      rows={2}
                      aria-label="Oral Assessment"
                      value={assessmentForm.oralAssessment}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, oralAssessment: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Written Assessment</span>
                    <textarea
                      rows={2}
                      aria-label="Written Assessment"
                      value={assessmentForm.writtenAssessment}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, writtenAssessment: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Classroom Activities Observed</span>
                    <textarea
                      rows={2}
                      aria-label="Assessment Classroom Activities"
                      value={assessmentForm.classroomActivities}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, classroomActivities: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-span-2">
                    <span>Learning Difficulties &amp; Remedial / Improvement Required</span>
                    <textarea
                      rows={2}
                      aria-label="Learning Difficulties and Improvement Required"
                      value={assessmentForm.learningDifficulties}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, learningDifficulties: e.target.value }))
                      }
                    />
                  </label>
                  <label className="td-field td-field-wide">
                    <span>Improvement Action Plan</span>
                    <input
                      type="text"
                      aria-label="Improvement Required"
                      value={assessmentForm.improvementRequired}
                      onChange={(e) =>
                        setAssessmentForm((f) => ({ ...f, improvementRequired: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="td-form-actions">
                  {assessmentForm.assessmentId && (
                    <button
                      type="button"
                      className="td-btn td-btn-light"
                      onClick={() =>
                        setAssessmentForm(buildEmptyAssessmentForm(roleCtx, defaultYear))
                      }
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" className="td-btn td-btn-primary" disabled={busy}>
                    <FaClipboardCheck aria-hidden="true" />{' '}
                    {assessmentForm.assessmentId ? 'Update Assessment' : 'Save Assessment'}
                  </button>
                </div>
              </form>
            </section>

            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h3>Recorded Student Learning Assessments</h3>
                </div>
              </div>
              {permittedAssessments.length === 0 ? (
                <div className="td-empty">
                  <strong>No learning assessments recorded yet</strong>
                </div>
              ) : (
                <div className="td-table-wrap">
                  <table className="td-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class / Subject</th>
                        <th>Oral &amp; Written Assessment</th>
                        <th>Participation &amp; Performance</th>
                        <th>Difficulties &amp; Improvement</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {permittedAssessments.map((item) => (
                        <tr key={item.assessmentId}>
                          <td>{item.date}</td>
                          <td>
                            <strong>
                              {item.className}
                              {item.division ? ` - ${item.division}` : ''}
                            </strong>
                            <div>
                              <small>{item.subject}</small>
                            </div>
                          </td>
                          <td>
                            <div>Oral: {item.oralAssessment || '—'}</div>
                            <div>Written: {item.writtenAssessment || '—'}</div>
                          </td>
                          <td>
                            <span className="td-badge submitted">{item.generalClassPerformance}</span>
                            <div>
                              <small>Participation: {item.studentParticipation}</small>
                            </div>
                          </td>
                          <td>
                            <div>{item.learningDifficulties || '—'}</div>
                            {item.improvementRequired && (
                              <small>Plan: {item.improvementRequired}</small>
                            )}
                          </td>
                          <td>
                            <div className="td-row-actions">
                              <button
                                type="button"
                                className="td-btn td-btn-light td-btn-sm"
                                onClick={() => setAssessmentForm(item)}
                              >
                                <FaEdit aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="td-btn td-btn-danger td-btn-sm"
                                aria-label={`Delete assessment ${item.subject}`}
                                onClick={() =>
                                  setDeleteConfirm({
                                    type: 'assessment',
                                    id: item.assessmentId,
                                    label: `${item.date} · ${item.className} ${item.subject}`,
                                  })
                                }
                              >
                                <FaTrash aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 7: REPORTS & PRINCIPAL REVIEW */}
        {activeTab === 'reports' && (
          <>
            <section className="td-panel">
              <div className="td-panel-head">
                <div>
                  <h2>Teaching Diary Reports</h2>
                  <p>
                    Generate daily, weekly, monthly, teacher-wise, class-wise, subject-wise,
                    syllabus, and pending entry reports.
                  </p>
                </div>
                <div className="td-report-header-actions">
                  <label className="td-field td-report-select">
                    <span className="td-sr-only">Select Report Type</span>
                    <select
                      aria-label="Select Report Type"
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                    >
                      {DIARY_REPORT_TYPES.map((rep) => (
                        <option key={rep.key} value={rep.key}>
                          {rep.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="td-btn td-btn-primary td-btn-sm"
                    onClick={() =>
                      exportDiaryReportPdf({
                        ...activeReport,
                        schoolName,
                        academicYear: filters.academicYear,
                      })
                    }
                  >
                    <FaDownload aria-hidden="true" /> PDF Download
                  </button>
                </div>
              </div>

              {activeReport.rows.length === 0 ? (
                <div className="td-empty">
                  <strong>No records available for {activeReport.title}</strong>
                </div>
              ) : (
                <div className="td-table-wrap">
                  <table className="td-table">
                    <thead>
                      <tr>
                        {activeReport.columns.map((col) => (
                          <th key={col}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeReport.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* View Daily Entry Modal */}
      {viewEntry && (
        <div
          className="td-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewEntry(null);
          }}
        >
          <div className="td-modal" role="dialog" aria-modal="true" aria-label="Teaching Entry Details">
            <div className="td-modal-head">
              <div>
                <h2>
                  {viewEntry.className}
                  {viewEntry.division ? ` - ${viewEntry.division}` : ''} · {viewEntry.subject}
                </h2>
                <p>
                  {viewEntry.date} | Period {viewEntry.periodNumber}
                  {viewEntry.periodTime ? ` (${viewEntry.periodTime})` : ''} · {viewEntry.teacherName}
                </p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close details"
                onClick={() => setViewEntry(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-detail-grid">
              <div className="td-detail-item">
                <span>Chapter &amp; Topic</span>
                <strong>
                  {viewEntry.chapterName || '—'} {viewEntry.topicName ? `· ${viewEntry.topicName}` : ''}
                </strong>
              </div>
              <div className="td-detail-item">
                <span>Teaching Method &amp; Aids</span>
                <strong>
                  {viewEntry.teachingMethod || '—'}
                  {viewEntry.teachingAids ? ` · ${viewEntry.teachingAids}` : ''}
                </strong>
              </div>
              <div className="td-detail-item wide">
                <span>Learning Objectives</span>
                <strong>{viewEntry.learningObjectives || '—'}</strong>
              </div>
              <div className="td-detail-item wide">
                <span>What Was Taught Today</span>
                <strong>{viewEntry.taughtToday || '—'}</strong>
              </div>
              <div className="td-detail-item">
                <span>Classroom Activities &amp; Participation</span>
                <strong>
                  {viewEntry.classroomActivities || '—'} ({viewEntry.studentParticipation || 'Good'})
                </strong>
              </div>
              <div className="td-detail-item">
                <span>Learning Outcomes &amp; Difficulties</span>
                <strong>
                  {viewEntry.learningOutcomes || '—'}
                  {viewEntry.difficultiesFaced ? ` · Difficulties: ${viewEntry.difficultiesFaced}` : ''}
                </strong>
              </div>
              <div className="td-detail-item">
                <span>Classwork</span>
                <strong>{viewEntry.classworkDetails || '—'}</strong>
              </div>
              <div className="td-detail-item">
                <span>Homework</span>
                <strong>
                  {viewEntry.homeworkDetails || '—'}
                  {viewEntry.homeworkSubmissionDate
                    ? ` (Due: ${viewEntry.homeworkSubmissionDate})`
                    : ''}
                </strong>
              </div>
              <div className="td-detail-item wide">
                <span>Teacher Remarks &amp; Principal Review</span>
                <strong>
                  Teacher: {viewEntry.teacherRemarks || '—'}
                  {viewEntry.reviewRemarks
                    ? `\nPrincipal (${viewEntry.reviewStatus}): ${viewEntry.reviewRemarks}`
                    : ''}
                </strong>
              </div>
            </div>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setViewEntry(null)}
              >
                Close
              </button>
              {roleCtx.isReviewer && viewEntry.status === 'submitted' && (
                <button
                  type="button"
                  className="td-btn td-btn-primary"
                  onClick={() => {
                    const target = viewEntry;
                    setViewEntry(null);
                    setReviewTarget(target);
                    setReviewForm({
                      reviewStatus: target.reviewStatus || 'reviewed',
                      reviewRemarks: target.reviewRemarks || '',
                    });
                  }}
                >
                  <FaUserCheck aria-hidden="true" /> Review
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Principal Review Modal */}
      {reviewTarget && (
        <div
          className="td-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReviewTarget(null);
          }}
        >
          <div className="td-modal" role="dialog" aria-modal="true" aria-label="Principal Review">
            <div className="td-modal-head">
              <div>
                <h2>Principal Review</h2>
                <p>
                  {reviewTarget.teacherName} · {reviewTarget.date} · {reviewTarget.className}{' '}
                  {reviewTarget.subject}
                </p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close review modal"
                onClick={() => setReviewTarget(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <label className="td-field">
              <span>Principal Review Remarks</span>
              <textarea
                rows={3}
                aria-label="Principal Review Remarks"
                placeholder="Write constructive feedback or correction note..."
                value={reviewForm.reviewRemarks}
                onChange={(e) =>
                  setReviewForm((f) => ({ ...f, reviewRemarks: e.target.value }))
                }
              />
            </label>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setReviewTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="td-btn td-btn-warning"
                disabled={busy}
                onClick={() => handleSubmitReview('needs_correction')}
              >
                Mark Needs Correction
              </button>
              <button
                type="button"
                className="td-btn td-btn-success"
                disabled={busy}
                onClick={() => handleSubmitReview('reviewed')}
              >
                <FaCheckCircle aria-hidden="true" /> Mark Reviewed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="td-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeleteConfirm(null);
          }}
        >
          <div className="td-modal" style={{ width: 'min(480px, 100%)' }} role="dialog" aria-modal="true" aria-label="Confirm Deletion">
            <div className="td-modal-head">
              <div>
                <h2>Confirm Deletion</h2>
                <p>Are you sure you want to delete {deleteConfirm.label}?</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Cancel delete"
                onClick={() => setDeleteConfirm(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="td-btn td-btn-danger"
                disabled={busy}
                onClick={handleConfirmedDelete}
              >
                <FaTrash aria-hidden="true" /> Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Teaching Diary A4 PDF Modal */}
      <TeachingDiaryPdfModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        entries={permittedEntries}
        schoolInfo={schoolInfo}
        schoolAddress={schoolAddress}
        academicYear={filters.academicYear}
        defaultTeacher={roleCtx.teacherName}
        teachers={teachers}
        isReviewer={roleCtx.isReviewer}
        onStatusNotice={notify}
      />
    </main>
  );
}

export default TeachingDiary;
