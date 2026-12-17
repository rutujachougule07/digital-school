import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FaArrowLeft,
  FaArrowRight,
  FaBookOpen,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaDownload,
  FaEdit,
  FaEye,
  FaFileAlt,
  FaPlus,
  FaPrint,
  FaSearch,
  FaTrash,
  FaUsers,
  FaUserTie,
} from 'react-icons/fa';
import './DailyParipathManagement.css';

const CLASS_OPTIONS = [
  'Class I',
  'Class II',
  'Class III',
  'Class IV',
  'Class V',
  'Class VI',
  'Class VII',
  'Class VIII',
];
const DIVISION_OPTIONS = ['A', 'B', 'C', 'D'];
const TEACHERS = [
  'Meera Joshi',
  'Amol Deshmukh',
  'Pooja Patil',
  'Rahul Kulkarni',
  'Sneha Shinde',
  'Vijay More',
];
const FIRST_NAMES = [
  'Aarav', 'Anaya', 'Vihaan', 'Ira', 'Aditya', 'Saanvi', 'Atharv', 'Sara',
  'Reyansh', 'Myra', 'Arjun', 'Aadhya', 'Kabir', 'Ishita', 'Rudra', 'Kiara',
  'Vivaan', 'Pari', 'Krishna', 'Riya', 'Dhruv', 'Anvi', 'Shaurya', 'Tara',
  'Om', 'Nitya', 'Vedant', 'Prisha', 'Neel', 'Aarohi', 'Yash', 'Mira',
];
const LAST_NAMES = [
  'Patil', 'Jadhav', 'Shinde', 'Kulkarni', 'Deshmukh', 'More', 'Pawar', 'Joshi',
];
const CONTENT_TYPES = [
  { id: 'prayer', label: 'Daily Prayer', description: 'Prayers and verses for the morning assembly.' },
  { id: 'thought', label: 'Thought of the Day', description: 'A short thought to start the school day.' },
  { id: 'news', label: 'Daily News', description: 'School, national and world news highlights.' },
  { id: 'gk', label: 'GK Questions and Answers', description: 'Quick general knowledge questions for students.' },
  { id: 'speech', label: 'Speech Topics', description: 'Topics for student speeches and presentations.' },
  { id: 'special', label: "Today's Special Information", description: 'Important events and observances for the day.' },
];
const TABS = [
  { id: 'create', label: 'Create Paripath', icon: FaFileAlt },
  { id: 'schedule', label: 'Create Schedule', icon: FaClock },
  { id: 'reports', label: 'Reports', icon: FaCalendarAlt },
];

function getLocalDate(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function shiftDate(date, offset) {
  const shifted = new Date(`${date}T12:00:00`);
  shifted.setDate(shifted.getDate() + offset);
  return getLocalDate(shifted);
}

const TODAY = getLocalDate();
const YESTERDAY = shiftDate(TODAY, -1);
const TOMORROW = shiftDate(TODAY, 1);
const STUDENTS = CLASS_OPTIONS.flatMap((className, classIndex) =>
  DIVISION_OPTIONS.map((division, divisionIndex) => {
    const index = classIndex * DIVISION_OPTIONS.length + divisionIndex;
    return {
      id: `student-${classIndex + 1}-${division}`,
      name: `${FIRST_NAMES[index]} ${LAST_NAMES[(classIndex + divisionIndex) % LAST_NAMES.length]}`,
      className,
      division,
      rollNo: String(divisionIndex + 1).padStart(2, '0'),
    };
  })
);

const INITIAL_ACTIVITIES = [
  { id: 'activity-1', name: 'Prayer', description: 'Opening prayer and morning reflection.', sequence: 1, startTime: '07:30', duration: 3, assignedTo: 'All Classes', assignedTeacher: 'Meera Joshi' },
  { id: 'activity-2', name: 'National Pledge', description: 'Recitation of the national pledge.', sequence: 2, startTime: '07:33', duration: 2, assignedTo: 'All Classes', assignedTeacher: 'Meera Joshi' },
  { id: 'activity-3', name: 'Thought of the Day', description: 'A student shares an inspiring thought.', sequence: 3, startTime: '07:35', duration: 3, assignedTo: 'Class III - A', assignedTeacher: 'Pooja Patil' },
  { id: 'activity-4', name: 'News Reading', description: 'Student presentation of the day’s news.', sequence: 4, startTime: '07:38', duration: 4, assignedTo: 'Class VII - B', assignedTeacher: 'Rahul Kulkarni' },
  { id: 'activity-5', name: 'General Knowledge', description: 'A quick question round for the assembly.', sequence: 5, startTime: '07:42', duration: 4, assignedTo: 'Class V - C', assignedTeacher: 'Sneha Shinde' },
  { id: 'activity-6', name: "Today's Special", description: 'A short presentation about today’s observance.', sequence: 6, startTime: '07:46', duration: 3, assignedTo: 'All Classes', assignedTeacher: 'Amol Deshmukh' },
  { id: 'activity-7', name: 'Student Speech', description: 'A student speech on a selected topic.', sequence: 7, startTime: '07:49', duration: 5, assignedTo: 'Class VIII - A', assignedTeacher: 'Vijay More' },
  { id: 'activity-8', name: 'Important Announcements', description: 'School notices and reminders.', sequence: 8, startTime: '07:54', duration: 3, assignedTo: 'All Classes', assignedTeacher: 'Meera Joshi' },
  { id: 'activity-9', name: 'National Anthem', description: 'Closing national anthem.', sequence: 9, startTime: '07:57', duration: 3, assignedTo: 'All Classes', assignedTeacher: 'Meera Joshi' },
];

const INITIAL_ASSIGNMENTS = [
  { id: 'assignment-1', date: TODAY, studentId: 'student-5-A', activityId: 'activity-1', status: 'completed' },
  { id: 'assignment-2', date: TODAY, studentId: 'student-5-B', activityId: 'activity-3', status: 'completed' },
  { id: 'assignment-3', date: TODAY, studentId: 'student-7-A', activityId: 'activity-4', status: 'pending' },
  { id: 'assignment-4', date: TODAY, studentId: 'student-6-B', activityId: 'activity-5', status: 'pending' },
  { id: 'assignment-5', date: TODAY, studentId: 'student-8-A', activityId: 'activity-7', status: 'pending' },
  { id: 'assignment-6', date: YESTERDAY, studentId: 'student-4-A', activityId: 'activity-3', status: 'completed' },
  { id: 'assignment-7', date: YESTERDAY, studentId: 'student-6-C', activityId: 'activity-4', status: 'completed' },
  { id: 'assignment-8', date: TOMORROW, studentId: 'student-3-D', activityId: 'activity-7', status: 'pending' },
];

const INITIAL_ACTIVITY_STATUSES = {
  [TODAY]: {
    'activity-1': 'completed',
    'activity-2': 'completed',
    'activity-3': 'completed',
    'activity-4': 'completed',
  },
  [YESTERDAY]: {
    'activity-1': 'completed',
    'activity-2': 'completed',
    'activity-3': 'completed',
  },
};

const INITIAL_TEACHER_ASSIGNMENTS = [
  { date: TODAY, teacherName: 'Meera Joshi', responsibilities: 'Coordinate the assembly, guide student presenters and confirm the microphone and speaker setup.' },
  { date: YESTERDAY, teacherName: 'Amol Deshmukh', responsibilities: 'Review the assembly sequence and supervise the student lineup.' },
  { date: TOMORROW, teacherName: 'Pooja Patil', responsibilities: 'Check the prepared content and support students before the assembly.' },
];

const INITIAL_CONTENT = [
  { id: 'content-prayer-1', type: 'prayer', title: 'Morning Prayer', body: 'Dear God, guide us to learn with curiosity, act with kindness and make the most of this day.', date: TODAY },
  { id: 'content-thought-1', type: 'thought', title: 'Small steps, big change', body: 'Great things are done by a series of small things brought together.', date: TODAY },
  { id: 'content-news-1', type: 'news', title: 'School News Brief', body: 'The inter-house reading competition will be held in the library this Friday. Students should report by 10:00 AM.', date: TODAY },
  { id: 'content-gk-1', type: 'gk', title: 'Our Solar System', body: 'Question: Which planet is known as the Red Planet?\nAnswer: Mars.', date: TODAY },
  { id: 'content-speech-1', type: 'speech', title: 'The value of teamwork', body: 'A short two-minute speech about listening, sharing responsibility and helping a team succeed.', date: TODAY },
  { id: 'content-special-1', type: 'special', title: 'National Mathematics Day', body: 'December 22 is observed as National Mathematics Day in India to honour mathematician Srinivasa Ramanujan.', date: TODAY },
];

function formatDate(date) {
  if (!date) return '—';
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(time) {
  if (!time) return '—';
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function createActivityForm(activity, activities) {
  if (activity) {
    return {
      ...activity,
      sequence: String(activity.sequence),
      duration: String(activity.duration),
    };
  }
  return {
    id: '',
    name: '',
    description: '',
    sequence: String(activities.length + 1),
    startTime: '08:00',
    duration: '3',
    assignedTo: 'All Classes',
    assignedTeacher: TEACHERS[0],
  };
}

function StatusBadge({ status }) {
  return (
    <span className={`dpm-status-badge ${status === 'completed' ? 'is-completed' : 'is-pending'}`}>
      {status === 'completed' ? 'Completed' : 'Pending'}
    </span>
  );
}

export default function DailyParipathManagement() {
  const [activeTab, setActiveTab] = useState('create');
  const activities = INITIAL_ACTIVITIES;
  const [dateSchedules, setDateSchedules] = useState({});
  const [scheduleDate, setScheduleDate] = useState(TODAY);
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);
  const [activityStatuses, setActivityStatuses] = useState(INITIAL_ACTIVITY_STATUSES);
  const [contents, setContents] = useState(INITIAL_CONTENT);
  const [teacherAssignments, setTeacherAssignments] = useState(INITIAL_TEACHER_ASSIGNMENTS);
  const [notice, setNotice] = useState('');
  const [activitySearch, setActivitySearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [participationDate, setParticipationDate] = useState(TODAY);
  const [assignmentDrafts, setAssignmentDrafts] = useState({});
  const [historySearch, setHistorySearch] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const [historyClass, setHistoryClass] = useState('');
  const [reportMode, setReportMode] = useState('daily');
  const [reportDate, setReportDate] = useState(TODAY);
  const [reportMonth, setReportMonth] = useState(TODAY.slice(0, 7));
  const [reportStartDate, setReportStartDate] = useState(TODAY);
  const [reportEndDate, setReportEndDate] = useState(TODAY);
  const [reportClass, setReportClass] = useState('');
  const [activityForm, setActivityForm] = useState(null);
  const [contentForm, setContentForm] = useState(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardDate, setWizardDate] = useState(TODAY);
  const [wizardStep, setWizardStep] = useState(0);
  const [wizardEntries, setWizardEntries] = useState([]);
  const [createdParipaths, setCreatedParipaths] = useState([]);
  const [selectedCreatedParipath, setSelectedCreatedParipath] = useState(null);
  const noticeTimer = useRef(null);
  const [teacherForm, setTeacherForm] = useState({
    date: TODAY,
    teacherName: 'Meera Joshi',
    responsibilities: '',
  });
  const reportRef = useRef(null);
  const generatedParipathRef = useRef(null);

  const getActivitiesForDate = (date) => dateSchedules[date] || activities;
  const getSortedActivitiesForDate = (date) =>
    [...getActivitiesForDate(date)].sort((a, b) => Number(a.sequence) - Number(b.sequence));
  const sortedActivities = useMemo(
    () => [...activities].sort((a, b) => Number(a.sequence) - Number(b.sequence)),
    [activities]
  );
  const sortedScheduleActivities = useMemo(
    () => getSortedActivitiesForDate(scheduleDate),
    [dateSchedules, activities, scheduleDate]
  );
  const todayAssignments = useMemo(
    () => assignments.filter((assignment) => assignment.date === TODAY),
    [assignments]
  );
  const assignedStudentCount = new Set(todayAssignments.map((assignment) => assignment.studentId)).size;
  const completedActivityCount = sortedActivities.filter(
    (activity) => activityStatuses[TODAY]?.[activity.id] === 'completed'
  ).length;

  const filteredActivities = sortedScheduleActivities.filter((activity) =>
    `${activity.name} ${activity.description} ${activity.assignedTeacher} ${activity.assignedTo}`
      .toLowerCase()
      .includes(activitySearch.toLowerCase())
  );

  const visibleStudents = selectedClass && selectedDivision
    ? STUDENTS.filter(
        (student) => student.className === selectedClass && student.division === selectedDivision
      )
    : [];
  const visibleAssignments = assignments.filter((assignment) => {
    const student = STUDENTS.find((item) => item.id === assignment.studentId);
    return assignment.date === participationDate &&
      student?.className === selectedClass &&
      student?.division === selectedDivision;
  });
  const filteredHistory = assignments.filter((assignment) => {
    const student = STUDENTS.find((item) => item.id === assignment.studentId);
    const activity = activities.find((item) => item.id === assignment.activityId);
    const searchText = `${student?.name || ''} ${activity?.name || ''}`.toLowerCase();
    return (!historyDate || assignment.date === historyDate) &&
      (!historyClass || student?.className === historyClass) &&
      searchText.includes(historySearch.toLowerCase());
  }).sort((a, b) => b.date.localeCompare(a.date));

  const todayTeacher = teacherAssignments.find((assignment) => assignment.date === TODAY);
  const upcomingActivities = sortedActivities.slice(0, 5);
  const availableReportDates = useMemo(() => [...new Set([
    ...assignments.map((assignment) => assignment.date),
    ...teacherAssignments.map((assignment) => assignment.date),
    ...Object.keys(activityStatuses),
    ...Object.keys(dateSchedules),
    ...createdParipaths.map((record) => record.date),
  ])].sort((a, b) => b.localeCompare(a)), [
    assignments,
    teacherAssignments,
    activityStatuses,
    dateSchedules,
    createdParipaths,
  ]);
  const reportDates = reportMode === 'daily'
    ? (reportDate ? [reportDate] : [])
    : reportMode === 'monthly'
      ? availableReportDates.filter((date) => date.slice(0, 7) === reportMonth)
      : reportStartDate && reportEndDate && reportStartDate <= reportEndDate
        ? availableReportDates.filter((date) => date >= reportStartDate && date <= reportEndDate)
        : [];
  const reportRows = reportDates.flatMap((date) => {
    const dateAssignments = assignments.filter((assignment) => {
      if (assignment.date !== date) return false;
      if (!reportClass) return true;
      const student = STUDENTS.find((item) => item.id === assignment.studentId);
      return student?.className === reportClass;
    });
    return getSortedActivitiesForDate(date).map((activity) => {
      const assigned = dateAssignments.filter((assignment) => assignment.activityId === activity.id);
      const assignedNames = assigned
        .map((assignment) => STUDENTS.find((student) => student.id === assignment.studentId)?.name)
        .filter(Boolean);
      return {
        date,
        activity,
        assignedNames,
        teacherName: activity.assignedTeacher || teacherAssignments.find((item) => item.date === date)?.teacherName || '—',
        status: activityStatuses[date]?.[activity.id] || 'pending',
      };
    });
  });
  const reportStudents = new Set(reportRows.flatMap((row) =>
    assignments
      .filter((assignment) => assignment.date === row.date && assignment.activityId === row.activity.id)
      .filter((assignment) => {
        if (!reportClass) return true;
        const student = STUDENTS.find((item) => item.id === assignment.studentId);
        return student?.className === reportClass;
      })
      .map((assignment) => assignment.studentId)
  )).size;
  const reportCompletedCount = reportRows.filter((row) => row.status === 'completed').length;
  const reportPendingCount = reportRows.length - reportCompletedCount;
  const reportTeacherNames = [...new Set(reportRows.map((row) => row.teacherName).filter((name) => name && name !== '—'))];
  const reportPeriodLabel = reportMode === 'daily'
    ? formatDate(reportDate)
    : reportMode === 'monthly'
      ? reportMonth
        ? new Date(`${reportMonth}-01T12:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
        : 'Select a month'
      : `${formatDate(reportStartDate)} - ${formatDate(reportEndDate)}`;
  const reportFilePeriod = reportMode === 'daily'
    ? reportDate
    : reportMode === 'monthly'
      ? reportMonth || 'month'
      : `${reportStartDate}-to-${reportEndDate}`;
  const displayDate = formatDate(TODAY);

  const notify = (message) => {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(''), 3500);
  };

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  const buildWizardEntries = (date, dateActivities) => dateActivities.map((activity) => {
    const name = activity.name.toLowerCase();
    const contentType = name.includes('prayer') ? 'prayer'
      : name.includes('thought') ? 'thought'
        : name.includes('news') ? 'news'
          : name.includes('knowledge') || name.includes('gk') ? 'gk'
            : name.includes('special') ? 'special'
              : name.includes('speech') ? 'speech'
                : '';
    const savedContent = contentType && (
      contents.find((item) => item.type === contentType && item.date === date) ||
      contents.find((item) => item.type === contentType)
    );
    return {
      activityId: activity.id,
      name: activity.name,
      title: savedContent?.title || activity.name,
      sequence: activity.sequence,
      startTime: activity.startTime,
      duration: activity.duration,
      content: savedContent?.body || activity.description || '',
    };
  });

  const startParipathWizard = (date = scheduleDate, existingRecord = null) => {
    setActiveTab('create');
    const dateActivities = getSortedActivitiesForDate(date);
    if (dateActivities.length === 0) {
      notify('Add at least one activity to the schedule before creating a Paripath.');
      return;
    }
    setScheduleDate(date);
    setWizardDate(date);
    setWizardStep(0);
    setWizardEntries(existingRecord
      ? existingRecord.entries.map((entry) => ({ ...entry }))
      : buildWizardEntries(date, dateActivities));
    setIsWizardOpen(true);
  };

  const updateWizardEntry = (field, value) => {
    setWizardEntries((current) => current.map((entry, index) =>
      index === wizardStep ? { ...entry, [field]: value } : entry
    ));
  };

  const createParipath = () => {
    const record = {
      id: `paripath-${Date.now()}`,
      date: wizardDate,
      entries: wizardEntries.map((entry) => ({ ...entry })),
      createdAt: new Date().toISOString(),
    };
    setCreatedParipaths((current) => [
      record,
      ...current.filter((savedParipath) => savedParipath.date !== wizardDate),
    ]);
    setIsWizardOpen(false);
    setSelectedCreatedParipath(record);
    notify(`Daily Paripath created for ${formatDate(wizardDate)}.`);
  };

  const submitWizardStep = (event) => {
    event.preventDefault();
    if (wizardStep === wizardEntries.length - 1) {
      createParipath();
      return;
    }
    setWizardStep((current) => current + 1);
  };

  const downloadCreatedParipath = async () => {
    if (!selectedCreatedParipath || !generatedParipathRef.current) {
      notify('The created Paripath is not ready to download.');
      return;
    }
    try {
      const module = await import('html2pdf.js');
      const html2pdf = module.default || module;
      await html2pdf()
        .set({
          margin: 8,
          filename: `daily-paripath-${selectedCreatedParipath.date}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(generatedParipathRef.current)
        .save();
      notify('Created Daily Paripath downloaded.');
    } catch (error) {
      console.error('Created Daily Paripath PDF error:', error);
      notify(`PDF download failed: ${error.message}`);
    }
  };

  const saveActivity = (event) => {
    event.preventDefault();
    const saved = {
      ...activityForm,
      id: activityForm.id || `activity-${Date.now()}`,
      sequence: Number(activityForm.sequence),
      duration: Number(activityForm.duration),
    };
    setDateSchedules((current) => {
      const currentSchedule = current[scheduleDate] || activities;
      const nextSchedule = activityForm.id
        ? currentSchedule.map((activity) => activity.id === saved.id ? saved : activity)
        : [...currentSchedule, saved];
      return { ...current, [scheduleDate]: nextSchedule };
    });
    if (activityForm.id) {
      notify(`${saved.name} updated.`);
    } else {
      notify(`${saved.name} added to the schedule.`);
    }
    setActivityForm(null);
  };

  const deleteActivity = (activityId) => {
    const activity = getActivitiesForDate(scheduleDate).find((item) => item.id === activityId);
    setDateSchedules((current) => {
      const currentSchedule = current[scheduleDate] || activities;
      return {
        ...current,
        [scheduleDate]: currentSchedule.filter((item) => item.id !== activityId),
      };
    });
    setAssignments((current) => current.filter((item) =>
      item.date !== scheduleDate || item.activityId !== activityId
    ));
    setActivityStatuses((current) => {
      const nextStatuses = { ...(current[scheduleDate] || {}) };
      delete nextStatuses[activityId];
      return { ...current, [scheduleDate]: nextStatuses };
    });
    notify(`${activity?.name || 'Activity'} deleted.`);
  };

  const addStudentAssignment = (student) => {
    const activityId = assignmentDrafts[student.id] || sortedActivities[0]?.id;
    if (!activityId) {
      notify('Add an activity to the schedule before assigning students.');
      return;
    }
    const alreadyAssigned = assignments.some(
      (item) => item.date === participationDate && item.studentId === student.id && item.activityId === activityId
    );
    if (alreadyAssigned) {
      notify(`${student.name} is already assigned to this activity.`);
      return;
    }
    setAssignments((current) => [
      ...current,
      {
        id: `assignment-${Date.now()}-${student.id}`,
        date: participationDate,
        studentId: student.id,
        activityId,
        status: 'pending',
      },
    ]);
    notify(`${student.name} assigned to ${activities.find((item) => item.id === activityId)?.name}.`);
  };

  const updateAssignmentStatus = (assignmentId) => {
    setAssignments((current) => current.map((assignment) =>
      assignment.id === assignmentId
        ? { ...assignment, status: assignment.status === 'completed' ? 'pending' : 'completed' }
        : assignment
    ));
  };

  const removeAssignment = (assignmentId) => {
    setAssignments((current) => current.filter((assignment) => assignment.id !== assignmentId));
    notify('Student assignment removed.');
  };

  const saveContent = (event) => {
    event.preventDefault();
    if (contentForm.id) {
      setContents((current) => current.map((item) => item.id === contentForm.id ? contentForm : item));
      notify('Content updated.');
    } else {
      setContents((current) => [...current, { ...contentForm, id: `content-${Date.now()}`, date: TODAY }]);
      notify('Content added.');
    }
    setContentForm(null);
  };

  const saveTeacherAssignment = (event) => {
    event.preventDefault();
    if (!teacherForm.responsibilities.trim()) {
      notify('Add the teacher’s daily responsibilities.');
      return;
    }
    setTeacherAssignments((current) => [
      ...current.filter((assignment) => assignment.date !== teacherForm.date),
      { ...teacherForm },
    ].sort((a, b) => b.date.localeCompare(a.date)));
    notify(`Teacher in-charge assigned for ${formatDate(teacherForm.date)}.`);
  };

  const toggleActivityStatus = (date, activityId) => {
    setActivityStatuses((current) => ({
      ...current,
      [date]: {
        ...(current[date] || {}),
        [activityId]: current[date]?.[activityId] === 'completed' ? 'pending' : 'completed',
      },
    }));
  };

  const downloadReport = async () => {
    if (!reportRef.current) {
      notify('The report is not ready to download.');
      return;
    }
    try {
      const module = await import('html2pdf.js');
      const html2pdf = module.default || module;
      await html2pdf()
        .set({
          margin: 10,
          filename: `daily-paripath-${reportFilePeriod}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
        })
        .from(reportRef.current)
        .save();
      notify('Daily Paripath report downloaded.');
    } catch (error) {
      console.error('Daily Paripath PDF error:', error);
      notify(`PDF download failed: ${error.message}`);
    }
  };

  const renderModal = () => {
    if (activityForm) {
      return (
        <div className="dpm-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActivityForm(null);
        }}>
          <div className="dpm-modal" role="dialog" aria-modal="true" aria-label={activityForm.id ? 'Edit activity' : 'Add new activity'}>
            <div className="dpm-modal-heading">
              <div><h2>{activityForm.id ? 'Edit Activity' : 'Add New Activity'}</h2><p>Set the timing and people responsible for this activity.</p></div>
              <button type="button" className="dpm-icon-button" aria-label="Close activity form" onClick={() => setActivityForm(null)}>×</button>
            </div>
            <form onSubmit={saveActivity}>
              <div className="dpm-form-grid">
                <label className="dpm-field dpm-field-wide"><span>Activity Name</span><input required value={activityForm.name} onChange={(event) => setActivityForm({ ...activityForm, name: event.target.value })} /></label>
                <label className="dpm-field dpm-field-wide"><span>Activity Description</span><textarea rows="3" value={activityForm.description} onChange={(event) => setActivityForm({ ...activityForm, description: event.target.value })} /></label>
                <label className="dpm-field"><span>Activity Sequence</span><input type="number" min="1" required value={activityForm.sequence} onChange={(event) => setActivityForm({ ...activityForm, sequence: event.target.value })} /></label>
                <label className="dpm-field"><span>Start Time</span><input type="time" required value={activityForm.startTime} onChange={(event) => setActivityForm({ ...activityForm, startTime: event.target.value })} /></label>
                <label className="dpm-field"><span>Duration (minutes)</span><input type="number" min="1" required value={activityForm.duration} onChange={(event) => setActivityForm({ ...activityForm, duration: event.target.value })} /></label>
                <label className="dpm-field"><span>Assigned Student / Class</span><select value={activityForm.assignedTo} onChange={(event) => setActivityForm({ ...activityForm, assignedTo: event.target.value })}><option>All Classes</option>{CLASS_OPTIONS.map((className) => <React.Fragment key={className}><option value={className}>{className}</option>{DIVISION_OPTIONS.map((division) => <option key={`${className}-${division}`} value={`${className} - ${division}`}>{className} - {division}</option>)}</React.Fragment>)}</select></label>
                <label className="dpm-field dpm-field-wide"><span>Assigned Teacher</span><select value={activityForm.assignedTeacher} onChange={(event) => setActivityForm({ ...activityForm, assignedTeacher: event.target.value })}>{TEACHERS.map((teacher) => <option key={teacher}>{teacher}</option>)}</select></label>
              </div>
              <div className="dpm-modal-actions">
                <button type="button" className="dpm-button dpm-button-secondary" onClick={() => setActivityForm(null)}>Cancel</button>
                <button type="submit" className="dpm-button dpm-button-primary">{activityForm.id ? 'Save Changes' : 'Add Activity'}</button>
              </div>
            </form>
          </div>
        </div>
      );
    }
    if (contentForm) {
      const contentType = CONTENT_TYPES.find((type) => type.id === contentForm.type);
      return (
        <div className="dpm-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setContentForm(null);
        }}>
          <div className="dpm-modal" role="dialog" aria-modal="true" aria-label={contentForm.id ? 'Edit content' : `Add ${contentType?.label}`}>
            <div className="dpm-modal-heading">
              <div><h2>{contentForm.id ? 'Edit Content' : `Add ${contentType?.label}`}</h2><p>Keep this assembly content ready for the selected activity.</p></div>
              <button type="button" className="dpm-icon-button" aria-label="Close content form" onClick={() => setContentForm(null)}>×</button>
            </div>
            <form onSubmit={saveContent}>
              <div className="dpm-form-grid">
                <label className="dpm-field dpm-field-wide"><span>Title</span><input required value={contentForm.title} onChange={(event) => setContentForm({ ...contentForm, title: event.target.value })} /></label>
                <label className="dpm-field dpm-field-wide"><span>Content</span><textarea required rows="6" value={contentForm.body} onChange={(event) => setContentForm({ ...contentForm, body: event.target.value })} /></label>
              </div>
              <div className="dpm-modal-actions">
                <button type="button" className="dpm-button dpm-button-secondary" onClick={() => setContentForm(null)}>Cancel</button>
                <button type="submit" className="dpm-button dpm-button-primary">{contentForm.id ? 'Save Changes' : 'Add Content'}</button>
              </div>
            </form>
          </div>
        </div>
      );
    }
    return null;
  };

  const currentWizardEntry = wizardEntries[wizardStep];
  const renderWizard = () => {
    if (!isWizardOpen || !currentWizardEntry) return null;
    const isLastStep = wizardStep === wizardEntries.length - 1;
    const progress = ((wizardStep + 1) / wizardEntries.length) * 100;
    return (
      <div className="dpm-modal-backdrop dpm-wizard-backdrop" role="presentation">
        <section
          className="dpm-wizard-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Create Daily Paripath - ${currentWizardEntry.name}`}
        >
          <div className="dpm-modal-heading">
            <div>
              <span className="dpm-section-kicker">PAGE {wizardStep + 1} OF {wizardEntries.length}</span>
              <h2>Create Daily Paripath</h2>
              <p>Fill in each activity page. Your complete Paripath will be created at the end.</p>
            </div>
            <button type="button" className="dpm-icon-button" aria-label="Close Paripath creator" onClick={() => setIsWizardOpen(false)}>×</button>
          </div>
          <div className="dpm-wizard-progress" aria-label={`Step ${wizardStep + 1} of ${wizardEntries.length}`}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <form onSubmit={submitWizardStep}>
            <div className="dpm-wizard-page-heading">
              <span className="dpm-wizard-page-number">{String(currentWizardEntry.sequence).padStart(2, '0')}</span>
              <div>
                <span className="dpm-section-kicker">ACTIVITY {wizardStep + 1}</span>
                <h3>{currentWizardEntry.name}</h3>
                <p>{formatTime(currentWizardEntry.startTime)} · {currentWizardEntry.duration} minutes</p>
              </div>
            </div>
            <div className="dpm-form-grid dpm-wizard-fields">
              <label className="dpm-field dpm-field-wide">
                <span>Title</span>
                <input
                  aria-label="Activity title"
                  required
                  value={currentWizardEntry.title}
                  onChange={(event) => updateWizardEntry('title', event.target.value)}
                />
              </label>
              <label className="dpm-field dpm-field-wide">
                <span>Content</span>
                <textarea
                  aria-label="Activity content"
                  required
                  rows="6"
                  placeholder={`Enter the content for ${currentWizardEntry.name}...`}
                  value={currentWizardEntry.content}
                  onChange={(event) => updateWizardEntry('content', event.target.value)}
                />
              </label>
            </div>
            <div className="dpm-wizard-footer">
              <button type="button" className="dpm-button dpm-button-secondary" onClick={() => setIsWizardOpen(false)}>Cancel</button>
              <div className="dpm-wizard-navigation">
                {wizardStep > 0 && (
                  <button type="button" className="dpm-button dpm-button-outline" onClick={() => setWizardStep((step) => step - 1)}>
                    <FaArrowLeft /> Previous
                  </button>
                )}
                <button type="submit" className="dpm-button dpm-button-primary">
                  {isLastStep ? <FaCheckCircle /> : null}
                  {isLastStep ? 'Create Paripath' : 'Save & Next'}
                  {!isLastStep ? <FaArrowRight /> : null}
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    );
  };

  const renderCreatedParipath = () => {
    if (!selectedCreatedParipath) return null;
    return (
      <div className="dpm-modal-backdrop dpm-generated-backdrop" role="presentation">
        <section
          className="dpm-generated-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Generated Daily Paripath for ${formatDate(selectedCreatedParipath.date)}`}
        >
          <div className="dpm-modal-heading dpm-generated-modal-heading">
            <div>
              <span className="dpm-section-kicker">PARIPATH CREATED</span>
              <h2>Daily Paripath · {formatDate(selectedCreatedParipath.date)}</h2>
              <p>Each activity is arranged on its own page in the sequence you entered.</p>
            </div>
            <div className="dpm-report-actions">
              <button type="button" className="dpm-button dpm-button-outline" onClick={() => window.print()}><FaPrint /> Print Pages</button>
              <button type="button" className="dpm-button dpm-button-primary" onClick={downloadCreatedParipath}><FaDownload /> Download PDF</button>
              <button type="button" className="dpm-icon-button" aria-label="Close generated Paripath" onClick={() => setSelectedCreatedParipath(null)}>×</button>
            </div>
          </div>
          <div className="dpm-generated-scroll">
            <div className="dpm-generated-pages" ref={generatedParipathRef}>
              {selectedCreatedParipath.entries.map((entry, index) => (
                <article className="dpm-generated-page" key={`${entry.activityId}-${index}`}>
                  <div className="dpm-generated-page-top">
                    <span>DIGITAL SCHOOL · MORNING ASSEMBLY</span>
                    <span>PAGE {index + 1} OF {selectedCreatedParipath.entries.length}</span>
                  </div>
                  <div className="dpm-generated-page-title">
                    <span className="dpm-generated-sequence">{String(entry.sequence).padStart(2, '0')}</span>
                    <div><span className="dpm-section-kicker">DAILY PARIPATH · {formatDate(selectedCreatedParipath.date)}</span><h3>{entry.title}</h3></div>
                  </div>
                  <div className="dpm-generated-content">
                    <span>CONTENT</span>
                    <p>{entry.content}</p>
                  </div>
                  <div className="dpm-generated-page-footer">Daily Paripath · {formatDate(selectedCreatedParipath.date)}</div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  };

  return (
    <main className="dpm-page main-content-of-page">
      <header className="dpm-page-header">
        <div>
          <div className="dpm-eyebrow">MORNING ASSEMBLY</div>
          <h1>Daily Paripath</h1>
          <p>Create the schedule, fill in each activity page and download the complete Paripath.</p>
        </div>
        <div className="dpm-today-pill"><FaCalendarAlt aria-hidden="true" /><span><small>Today's Paripath Date</small><strong>{displayDate}</strong></span></div>
      </header>

      <nav className="dpm-tabs" aria-label="Daily Paripath sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} className={`dpm-tab${activeTab === id ? ' is-active' : ''}`} aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>

      {notice && <div className="dpm-notice" role="status">{notice}</div>}

      {activeTab === 'overview' && (
        <div className="dpm-section-stack">
          <div className="dpm-create-paripath-callout">
            <div>
              <span className="dpm-section-kicker">READY TO PLAN TODAY?</span>
              <strong>Fill each activity page and create the complete Paripath.</strong>
            </div>
            <button type="button" className="dpm-button dpm-button-primary" onClick={() => startParipathWizard(TODAY)}>
              <FaPlus /> Create Today's Paripath
            </button>
          </div>
          <section className="dpm-metric-grid" aria-label="Today's Paripath summary">
            <article className="dpm-metric-card"><span className="dpm-metric-icon is-blue"><FaCalendarAlt /></span><div><span>Today's Paripath Date</span><strong>{displayDate}</strong><small>Morning assembly</small></div></article>
            <article className="dpm-metric-card"><span className="dpm-metric-icon is-violet"><FaBookOpen /></span><div><span>Total Activities</span><strong>{activities.length}</strong><small>On the running order</small></div></article>
            <article className="dpm-metric-card"><span className="dpm-metric-icon is-green"><FaUsers /></span><div><span>Today's Assigned Students</span><strong>{assignedStudentCount}</strong><small>Across all activities</small></div></article>
            <article className="dpm-metric-card"><span className="dpm-metric-icon is-amber"><FaCheckCircle /></span><div><span>Completed Activities</span><strong>{completedActivityCount}<small> / {activities.length}</small></strong><small>Marked complete today</small></div></article>
          </section>

          <section className="dpm-panel dpm-dashboard-grid">
            <div className="dpm-panel-content">
              <div className="dpm-section-heading"><div><span className="dpm-section-kicker">NEXT ASSEMBLY</span><h2>Upcoming Paripath Schedule</h2><p>Tomorrow’s planned activity sequence</p></div><span className="dpm-date-chip">{formatDate(TOMORROW)}</span></div>
              <div className="dpm-upcoming-list">
                {upcomingActivities.map((activity) => (
                  <div className="dpm-upcoming-row" key={activity.id}><span className="dpm-sequence">{String(activity.sequence).padStart(2, '0')}</span><span className="dpm-upcoming-time">{formatTime(activity.startTime)}</span><strong>{activity.name}</strong><span className="dpm-upcoming-duration">{activity.duration} min</span></div>
                ))}
              </div>
              <button type="button" className="dpm-text-button" onClick={() => setActiveTab('schedule')}>View full schedule <span aria-hidden="true">→</span></button>
            </div>
            <aside className="dpm-teacher-card">
              <span className="dpm-teacher-icon"><FaUserTie /></span>
              <span className="dpm-section-kicker">TODAY'S COORDINATOR</span>
              <h3>{todayTeacher?.teacherName || 'Not assigned'}</h3>
              <p>{todayTeacher?.responsibilities || 'Assign a teacher to coordinate today’s morning assembly.'}</p>
              <button type="button" className="dpm-button dpm-button-outline" onClick={() => setActiveTab('teacher')}>Manage teacher in-charge</button>
            </aside>
          </section>
          <section className="dpm-panel">
            <div className="dpm-section-heading dpm-panel-heading">
              <div><span className="dpm-section-kicker">ASSEMBLY PAGES</span><h2>Created Paripaths</h2><p>Open a saved page-wise assembly or create a new one.</p></div>
              <button type="button" className="dpm-button dpm-button-primary" onClick={() => startParipathWizard(scheduleDate)}><FaPlus /> Create Paripath</button>
            </div>
            {createdParipaths.length === 0 ? (
              <div className="dpm-empty-state">No Paripath pages created yet. Start the page-by-page creator to prepare one.</div>
            ) : (
              <div className="dpm-created-list">
                {createdParipaths.map((record) => {
                  const createdTime = new Date(record.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
                  return (
                    <div className="dpm-created-row" key={record.id}>
                      <span className="dpm-created-icon"><FaFileAlt /></span>
                      <div><strong>Daily Paripath · {formatDate(record.date)}</strong><span>{record.entries.length} activity pages · Created at {createdTime}</span></div>
                      <button type="button" className="dpm-button dpm-button-outline dpm-button-small" aria-label={`View Paripath created at ${createdTime}`} onClick={() => setSelectedCreatedParipath(record)}><FaEye /> View Pages</button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          <div className="dpm-dashboard-note"><span className="dpm-note-dot" /> Demo data is for preview; changes are kept in this page session only.</div>
        </div>
      )}

      {activeTab === 'schedule' && (
        <section className="dpm-panel">
          <div className="dpm-section-heading dpm-panel-heading">
            <div><span className="dpm-section-kicker">PLAN THE RUNNING ORDER</span><h2>Daily Paripath Schedule</h2><p>Arrange activities, timing and the people responsible.</p></div>
            <div className="dpm-schedule-actions">
              <button type="button" className="dpm-button dpm-button-outline" onClick={() => setActivityForm(createActivityForm(null, sortedScheduleActivities))}><FaPlus /> Add New Activity</button>
              <button type="button" className="dpm-button dpm-button-primary" onClick={() => startParipathWizard(scheduleDate)}><FaFileAlt /> Create Paripath</button>
            </div>
          </div>
          <div className="dpm-filter-row">
            <label className="dpm-field">
              <span>Schedule date</span>
              <input aria-label="Schedule date" type="date" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} />
            </label>
            <span className="dpm-muted">Changes apply only to {formatDate(scheduleDate)}.</span>
          </div>
          <div className="dpm-toolbar">
            <label className="dpm-search"><FaSearch aria-hidden="true" /><input aria-label="Search activities" placeholder="Search activities, teacher or class..." value={activitySearch} onChange={(event) => setActivitySearch(event.target.value)} /></label>
            <span className="dpm-result-count">{filteredActivities.length} activities</span>
          </div>
          <div className="dpm-table-wrap">
            <table className="dpm-table">
              <thead><tr><th>Seq.</th><th>Activity</th><th>Time</th><th>Duration</th><th>Assigned Student / Class</th><th>Assigned Teacher</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredActivities.map((activity) => (
                  <tr key={activity.id}>
                    <td><span className="dpm-sequence">{String(activity.sequence).padStart(2, '0')}</span></td>
                    <td><strong>{activity.name}</strong><small className="dpm-cell-description">{activity.description}</small></td>
                    <td>{formatTime(activity.startTime)}</td><td>{activity.duration} min</td>
                    <td><span className="dpm-class-chip">{activity.assignedTo}</span></td><td>{activity.assignedTeacher}</td>
                    <td><div className="dpm-row-actions"><button type="button" className="dpm-action-button" aria-label={`Edit ${activity.name}`} onClick={() => setActivityForm(createActivityForm(activity, sortedScheduleActivities))}><FaEdit /> Edit</button><button type="button" className="dpm-action-button is-delete" aria-label={`Delete ${activity.name}`} onClick={() => deleteActivity(activity.id)}><FaTrash /> Delete</button></div></td>
                  </tr>
                ))}
                {filteredActivities.length === 0 && <tr><td colSpan="7"><div className="dpm-empty-state">No activities match your search.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'create' && (
        <div className="dpm-section-stack">
          <section className="dpm-panel dpm-create-paripath-panel">
            <div className="dpm-section-heading dpm-panel-heading dpm-create-panel-heading">
              <div className="dpm-create-heading-copy">
                <span className="dpm-create-heading-icon"><FaFileAlt aria-hidden="true" /></span>
                <div>
                  <span className="dpm-section-kicker">PAGE-WISE ASSEMBLY BUILDER</span>
                  <h2>Create Daily Paripath</h2>
                  <p>Choose a date, review the running order, then add a title and content to each activity.</p>
                </div>
              </div>
              <div className="dpm-schedule-actions">
                <button type="button" className="dpm-button dpm-button-outline" onClick={() => setActiveTab('schedule')}>
                  <FaClock /> Manage Schedule
                </button>
                <button type="button" className="dpm-button dpm-button-primary" disabled={sortedScheduleActivities.length === 0} onClick={() => startParipathWizard(scheduleDate)}>
                  <FaFileAlt /> Start Page-wise Entry
                </button>
              </div>
            </div>
            <div className="dpm-create-date-bar">
              <span className="dpm-create-date-icon"><FaCalendarAlt aria-hidden="true" /></span>
              <label className="dpm-field">
                <span>Paripath date</span>
                <input aria-label="Paripath date" type="date" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} />
              </label>
              <p>Schedule and Paripath content are saved for the selected date.</p>
              <span className="dpm-create-activity-count"><strong>{sortedScheduleActivities.length}</strong><span>activities</span></span>
            </div>
            {sortedScheduleActivities.length === 0 ? (
              <div className="dpm-empty-state dpm-create-empty-state">
                <span className="dpm-empty-icon"><FaClock /></span>
                <strong>No activities scheduled for this date</strong>
                <span>Add activities to prepare the page-wise Paripath.</span>
                <button type="button" className="dpm-button dpm-button-outline" onClick={() => setActiveTab('schedule')}>Open schedule</button>
              </div>
            ) : (
              <div className="dpm-page-activity-list" aria-label="Scheduled activity pages">
                {sortedScheduleActivities.map((activity, index) => (
                  <article className="dpm-page-activity-row" key={activity.id}>
                    <span className="dpm-page-activity-number">{String(index + 1).padStart(2, '0')}</span>
                    <div className="dpm-page-activity-copy">
                      <div className="dpm-page-activity-title">
                        <strong>{activity.name}</strong>
                        <span className="dpm-page-label">PAGE {String(index + 1).padStart(2, '0')}</span>
                      </div>
                      <div className="dpm-page-activity-meta">
                        <span><FaClock aria-hidden="true" /> {formatTime(activity.startTime)} <i>·</i> {activity.duration} min</span>
                        <span><FaUsers aria-hidden="true" /> {activity.assignedTo}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          {createdParipaths.length > 0 && (
            <section className="dpm-panel">
              <div className="dpm-section-heading dpm-panel-heading"><div><span className="dpm-section-kicker">COMPLETED</span><h2>Created Paripaths</h2><p>Open a saved page-wise assembly and download it again.</p></div></div>
              <div className="dpm-created-list">
                {createdParipaths.map((record) => {
                  const createdTime = new Date(record.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
                  return <div className="dpm-created-row" key={record.id}><span className="dpm-created-icon"><FaFileAlt /></span><div><strong>Daily Paripath · {formatDate(record.date)}</strong><span>{record.entries.length} content pages · Created at {createdTime}</span></div><button type="button" className="dpm-button dpm-button-outline dpm-button-small" aria-label={`Edit Paripath for ${formatDate(record.date)}`} onClick={() => startParipathWizard(record.date, record)}><FaEdit /> Edit</button><button type="button" className="dpm-button dpm-button-outline dpm-button-small" aria-label={`View Paripath created at ${createdTime}`} onClick={() => setSelectedCreatedParipath(record)}><FaEye /> View / Download</button></div>;
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'participation' && (
        <div className="dpm-section-stack">
          <section className="dpm-panel">
            <div className="dpm-section-heading dpm-panel-heading"><div><span className="dpm-section-kicker">STUDENT ROSTER</span><h2>Student Participation</h2><p>Select a class and division to view students and assign assembly activities.</p></div></div>
            <div className="dpm-filter-row">
              <label className="dpm-field"><span>Class</span><select aria-label="Participation class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}><option value="">Select class</option>{CLASS_OPTIONS.map((className) => <option key={className}>{className}</option>)}</select></label>
              <label className="dpm-field"><span>Division</span><select aria-label="Participation division" value={selectedDivision} onChange={(event) => setSelectedDivision(event.target.value)}><option value="">Select division</option>{DIVISION_OPTIONS.map((division) => <option key={division}>{division}</option>)}</select></label>
              <label className="dpm-field"><span>Paripath Date</span><input aria-label="Participation date" type="date" value={participationDate} onChange={(event) => setParticipationDate(event.target.value)} /></label>
              {selectedClass && selectedDivision && <span className="dpm-class-chip dpm-student-count">{visibleStudents.length} students</span>}
            </div>
            {!selectedClass || !selectedDivision ? (
              <div className="dpm-empty-state dpm-filter-prompt"><span className="dpm-empty-icon"><FaUsers /></span><strong>Choose a class and division</strong><span>The matching student list will appear here.</span></div>
            ) : visibleStudents.length === 0 ? (
              <div className="dpm-empty-state">No demo students are listed for this class and division.</div>
            ) : (
              <div className="dpm-table-wrap">
                <table className="dpm-table">
                  <thead><tr><th>Roll No.</th><th>Student</th><th>Class / Division</th><th>Assigned Activities</th><th>Assign Activity</th><th>Action</th></tr></thead>
                  <tbody>
                    {visibleStudents.map((student) => {
                      const studentAssignments = visibleAssignments.filter((assignment) => assignment.studentId === student.id);
                      return (
                        <tr key={student.id}>
                          <td>{student.rollNo}</td><td><strong>{student.name}</strong></td><td>{student.className} - {student.division}</td>
                          <td><div className="dpm-assignment-chips">{studentAssignments.length ? studentAssignments.map((assignment) => {
                            const activity = activities.find((item) => item.id === assignment.activityId);
                            return <span className="dpm-assignment-chip" key={assignment.id}>{activity?.name || 'Removed activity'}<button type="button" aria-label={`Remove ${activity?.name || 'activity'} assignment for ${student.name}`} onClick={() => removeAssignment(assignment.id)}>×</button></span>;
                          }) : <span className="dpm-muted">No activity assigned</span>}</div></td>
                          <td><select aria-label={`Select activity for ${student.name}`} value={assignmentDrafts[student.id] || sortedActivities[0]?.id || ''} onChange={(event) => setAssignmentDrafts({ ...assignmentDrafts, [student.id]: event.target.value })}>{sortedActivities.map((activity) => <option key={activity.id} value={activity.id}>{activity.name}</option>)}</select></td>
                          <td><button type="button" className="dpm-button dpm-button-small dpm-button-outline" onClick={() => addStudentAssignment(student)}>Assign</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="dpm-panel">
            <div className="dpm-section-heading dpm-panel-heading"><div><span className="dpm-section-kicker">PARTICIPATION LOG</span><h2>Participation History</h2><p>Review and update student participation records.</p></div></div>
            <div className="dpm-toolbar dpm-history-filters">
              <label className="dpm-search"><FaSearch aria-hidden="true" /><input aria-label="Search participation history" placeholder="Search student or activity..." value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} /></label>
              <label className="dpm-compact-filter"><span>Date</span><input aria-label="History date filter" type="date" value={historyDate} onChange={(event) => setHistoryDate(event.target.value)} /></label>
              <label className="dpm-compact-filter"><span>Class</span><select aria-label="History class filter" value={historyClass} onChange={(event) => setHistoryClass(event.target.value)}><option value="">All classes</option>{CLASS_OPTIONS.map((className) => <option key={className}>{className}</option>)}</select></label>
            </div>
            <div className="dpm-table-wrap">
              <table className="dpm-table">
                <thead><tr><th>Date</th><th>Student</th><th>Class / Division</th><th>Activity</th><th>Status</th><th>Update</th></tr></thead>
                <tbody>
                  {filteredHistory.map((assignment) => {
                    const student = STUDENTS.find((item) => item.id === assignment.studentId);
                    const activity = activities.find((item) => item.id === assignment.activityId);
                    if (!student) return null;
                    return <tr key={assignment.id}><td>{formatDate(assignment.date)}</td><td><strong>{student.name}</strong></td><td>{student.className} - {student.division}</td><td>{activity?.name || 'Removed activity'}</td><td><StatusBadge status={assignment.status} /></td><td><button type="button" className="dpm-action-button" onClick={() => updateAssignmentStatus(assignment.id)}>{assignment.status === 'completed' ? 'Mark pending' : 'Mark completed'}</button></td></tr>;
                  })}
                  {filteredHistory.length === 0 && <tr><td colSpan="6"><div className="dpm-empty-state">No participation history matches these filters.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="dpm-section-stack">
          <section className="dpm-panel dpm-content-intro"><span className="dpm-content-intro-icon"><FaBookOpen /></span><div><h2>Assembly Content Library</h2><p>Prepare and manage reusable content for daily Paripath activities.</p></div></section>
          <div className="dpm-content-grid">
            {CONTENT_TYPES.map((type) => {
              const entries = contents.filter((item) => item.type === type.id);
              return (
                <section className="dpm-panel dpm-content-section" key={type.id}>
                  <div className="dpm-content-heading"><div><span className="dpm-content-label">{type.label}</span><p>{type.description}</p></div><button type="button" className="dpm-icon-action" aria-label={`Add ${type.label}`} onClick={() => setContentForm({ id: '', type: type.id, title: '', body: '' })}><FaPlus /></button></div>
                  <div className="dpm-content-entries">
                    {entries.length ? entries.map((entry) => (
                      <article className="dpm-content-entry" key={entry.id}>
                        <div className="dpm-content-entry-meta"><strong>{entry.title}</strong><time>{formatDate(entry.date)}</time></div>
                        <p>{entry.body}</p>
                        <div className="dpm-row-actions"><button type="button" className="dpm-action-button" aria-label={`Edit ${entry.title}`} onClick={() => setContentForm({ ...entry })}><FaEdit /> Edit</button><button type="button" className="dpm-action-button is-delete" aria-label={`Delete ${entry.title}`} onClick={() => { setContents((current) => current.filter((item) => item.id !== entry.id)); notify(`${entry.title} deleted.`); }}><FaTrash /> Delete</button></div>
                      </article>
                    )) : <div className="dpm-empty-state">No content added yet.</div>}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'teacher' && (
        <div className="dpm-section-stack">
          <section className="dpm-panel">
            <div className="dpm-section-heading dpm-panel-heading"><div><span className="dpm-section-kicker">DAILY COORDINATION</span><h2>Teacher In-Charge</h2><p>Assign a teacher and record the responsibilities for each assembly day.</p></div></div>
            <form className="dpm-teacher-form" onSubmit={saveTeacherAssignment}>
              <label className="dpm-field"><span>Assigned Date</span><input required type="date" value={teacherForm.date} onChange={(event) => setTeacherForm({ ...teacherForm, date: event.target.value })} /></label>
              <label className="dpm-field"><span>Teacher</span><select required value={teacherForm.teacherName} onChange={(event) => setTeacherForm({ ...teacherForm, teacherName: event.target.value })}>{TEACHERS.map((teacher) => <option key={teacher}>{teacher}</option>)}</select></label>
              <label className="dpm-field dpm-field-wide"><span>Daily Responsibilities</span><textarea rows="3" required placeholder="Coordinate the assembly and support student presenters..." value={teacherForm.responsibilities} onChange={(event) => setTeacherForm({ ...teacherForm, responsibilities: event.target.value })} /></label>
              <button type="submit" className="dpm-button dpm-button-primary"><FaUserTie /> Assign Teacher</button>
            </form>
          </section>
          <section className="dpm-panel">
            <div className="dpm-section-heading dpm-panel-heading"><div><span className="dpm-section-kicker">DUTY ROSTER</span><h2>Teacher Assignment History</h2><p>Daily teacher assignments and assembly responsibilities.</p></div></div>
            <div className="dpm-teacher-roster">
              {[...teacherAssignments].sort((a, b) => b.date.localeCompare(a.date)).map((assignment) => (
                <article className="dpm-teacher-roster-card" key={assignment.date}>
                  <span className="dpm-teacher-roster-icon"><FaUserTie /></span>
                  <div className="dpm-teacher-roster-main"><div><span className="dpm-section-kicker">ASSIGNED TEACHER</span><h3>{assignment.teacherName}</h3></div><span className={`dpm-date-chip${assignment.date === TODAY ? ' is-today' : ''}`}>{assignment.date === TODAY ? 'Today · ' : ''}{formatDate(assignment.date)}</span><p><strong>Responsibilities:</strong> {assignment.responsibilities}</p></div>
                  <button type="button" className="dpm-action-button" aria-label={`Edit teacher assignment for ${formatDate(assignment.date)}`} onClick={() => setTeacherForm({ ...assignment })}><FaEdit /> Edit</button>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'reports' && (
        <section className="dpm-panel">
          <div className="dpm-section-heading dpm-panel-heading">
            <div><span className="dpm-section-kicker">PARIPATH REPORTS</span><h2>{reportMode === 'daily' ? 'Daily Report' : reportMode === 'monthly' ? 'Monthly Report' : 'Date Range Report'}</h2><p>Select a report period and download the matching Paripath records.</p></div>
            <div className="dpm-report-actions"><button type="button" className="dpm-button dpm-button-outline" onClick={() => window.print()}><FaPrint /> Print</button><button type="button" className="dpm-button dpm-button-primary" disabled={reportRows.length === 0} onClick={downloadReport}><FaDownload /> Download PDF</button></div>
          </div>
          <div className="dpm-report-mode" aria-label="Report period">
            <button type="button" aria-pressed={reportMode === 'daily'} className={reportMode === 'daily' ? 'is-selected' : ''} onClick={() => setReportMode('daily')}>Daily Report</button>
            <button type="button" aria-pressed={reportMode === 'monthly'} className={reportMode === 'monthly' ? 'is-selected' : ''} onClick={() => setReportMode('monthly')}>Monthly Report</button>
            <button type="button" aria-pressed={reportMode === 'range'} className={reportMode === 'range' ? 'is-selected' : ''} onClick={() => setReportMode('range')}>From Date - To Date</button>
          </div>
          <div className="dpm-filter-row dpm-report-filters">
            {reportMode === 'daily' && <label className="dpm-field"><span>Report Date</span><input aria-label="Report date" type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} /></label>}
            {reportMode === 'monthly' && <label className="dpm-field"><span>Report Month</span><input aria-label="Report month" type="month" value={reportMonth} onChange={(event) => setReportMonth(event.target.value)} /></label>}
            {reportMode === 'range' && (
              <>
                <label className="dpm-field"><span>From Date</span><input aria-label="Report from date" type="date" value={reportStartDate} onChange={(event) => setReportStartDate(event.target.value)} /></label>
                <label className="dpm-field"><span>To Date</span><input aria-label="Report to date" type="date" value={reportEndDate} onChange={(event) => setReportEndDate(event.target.value)} /></label>
              </>
            )}
            <label className="dpm-field"><span>Class Filter</span><select aria-label="Report class filter" value={reportClass} onChange={(event) => setReportClass(event.target.value)}><option value="">All classes</option>{CLASS_OPTIONS.map((className) => <option key={className}>{className}</option>)}</select></label>
          </div>
          <div className="dpm-report-summary">
            <div><span>Activity Records</span><strong>{reportRows.length}</strong></div><div><span>Participating Students</span><strong>{reportStudents}</strong></div><div><span>Completed</span><strong>{reportCompletedCount}</strong></div><div><span>Pending</span><strong>{reportPendingCount}</strong></div>
            <div><span>Assigned Teachers</span><strong title={reportTeacherNames.join(', ')}>{reportTeacherNames.length ? reportTeacherNames.join(', ') : 'Not assigned'}</strong></div>
          </div>
          <div className="dpm-report-printable" ref={reportRef}>
            <div className="dpm-print-heading"><h2>Daily Paripath {reportMode === 'daily' ? 'Daily Report' : reportMode === 'monthly' ? 'Monthly Report' : 'Date Range Report'}</h2><p>{reportPeriodLabel}{reportClass ? ` · ${reportClass}` : ' · All classes'}</p></div>
            <div className="dpm-table-wrap">
              <table className="dpm-table">
                <thead><tr><th>Date</th><th>Seq.</th><th>Activity Conducted</th><th>Participating Students</th><th>Assigned Teacher</th><th>Status</th><th className="dpm-no-print">Update Status</th></tr></thead>
                <tbody>
                  {reportRows.map(({ date, activity, assignedNames, teacherName, status }) => (
                    <tr key={`${date}-${activity.id}`}><td>{formatDate(date)}</td><td>{String(activity.sequence).padStart(2, '0')}</td><td><strong>{activity.name}</strong><small className="dpm-cell-description">{formatTime(activity.startTime)} · {activity.duration} min</small></td><td>{assignedNames.length ? assignedNames.join(', ') : <span className="dpm-muted">No student assigned</span>}</td><td>{teacherName}</td><td><StatusBadge status={status} /></td><td className="dpm-no-print"><button type="button" className="dpm-action-button" onClick={() => toggleActivityStatus(date, activity.id)}>{status === 'completed' ? 'Mark pending' : 'Mark completed'}</button></td></tr>
                  ))}
                  {reportRows.length === 0 && <tr><td colSpan="7"><div className="dpm-empty-state">{reportMode === 'range' && reportStartDate > reportEndDate ? 'From Date must be on or before To Date.' : 'No Paripath records found for this period.'}</div></td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="dpm-report-footnote"><span><span className="dpm-note-dot" /> Demo report data · {reportPeriodLabel}</span><span>{reportRows.length} activity records · {reportStudents} students</span></div>
        </section>
      )}

      {renderModal()}
      {renderWizard()}
      {renderCreatedParipath()}
    </main>
  );
}
