import {
  formatSchoolAddress,
  getClassDivData,
  getCurrentAcademicYear,
  getCurrentStaffInfo,
  getDatabaseUrl,
  getDivisionOptions,
  getSchoolInfo,
  getTodayIsoDate,
  loadAllStudents,
  loadHomeworks,
  safeKey,
  saveHomeworkRecord,
  fetchSubjectsForClass,
  DEFAULT_SCHOOL_SUBJECTS,
} from '../Homework/homeworkService';
import {
  loadTeachers,
  resolveUdiseNumber,
} from './teacherServiceBookService';

const DIARY_DB_NAME = 'DigitalSchoolTeachingDiaryDB';
const DIARY_STORES = ['entries', 'plans', 'syllabus', 'assessments'];
const LOCAL_CACHE_PREFIX = 'td_cache_';
const ADMIN_STATUS_TOKEN =
  'DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764';

export const TEACHING_DIARY_TABS = [
  { key: 'daily', label: 'Daily Teaching Entry', marathi: 'दैनिक अध्यापन नोंद' },
  { key: 'planning', label: 'Lesson Planning', marathi: 'पाठ नियोजन' },
  { key: 'syllabus', label: 'Completed Syllabus', marathi: 'पूर्ण झालेला अभ्यासक्रम' },
  { key: 'homework', label: 'Homework & Classwork Record', marathi: 'गृहपाठ व वर्गकार्य नोंद' },
  { key: 'assessment', label: 'Student Learning Assessment', marathi: 'विद्यार्थी अध्ययन मूल्यमापन' },
  { key: 'reports', label: 'Teaching Diary Reports', marathi: 'अध्यापन अहवाल' },
];

export const TEACHING_METHODS = [
  'Interactive Lecture & Discussion',
  'Activity / Experiential Learning',
  'Demonstration & Visual Aids',
  'Group Work & Peer Learning',
  'Problem Solving / Inquiry-Based',
  'Storytelling & Role Play',
  'ICT / Digital Presentation',
  'Practical / Lab Activity',
];

export const PERFORMANCE_LEVELS = [
  'Excellent',
  'Good',
  'Satisfactory',
  'Needs Support',
];

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export {
  DEFAULT_SCHOOL_SUBJECTS,
  fetchSubjectsForClass,
  formatSchoolAddress,
  getClassDivData,
  getCurrentAcademicYear,
  getCurrentStaffInfo,
  getDivisionOptions,
  getSchoolInfo,
  getTodayIsoDate,
  loadTeachers,
  resolveUdiseNumber,
};

export function getWeekdayName(dateStr) {
  if (!dateStr) return WEEKDAYS[new Date().getDay()];
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return WEEKDAYS[dt.getDay()] || '';
  }
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? '' : WEEKDAYS[dt.getDay()];
}

export function getDiaryRoleContext() {
  const staff = getCurrentStaffInfo();
  const role = String(localStorage.getItem('role') || staff.role || '').trim().toLowerCase();
  const userStatus = localStorage.getItem('userStatus') || '';
  const isAdmin = role === 'admin' || userStatus === ADMIN_STATUS_TOKEN;
  const isPrincipal = role === 'principal' || role === 'headmaster' || role === 'hm';
  const isReviewer = isAdmin || isPrincipal;
  const isTeacher = role === 'teacher' || (!isReviewer && Boolean(localStorage.getItem('editable') === 'true' || staff.name));

  let selectedPages = [];
  try {
    const parsed = JSON.parse(localStorage.getItem('selectedPages') || '[]');
    if (Array.isArray(parsed)) selectedPages = parsed;
  } catch {
    selectedPages = [];
  }

  const canAccess =
    isReviewer ||
    isTeacher ||
    selectedPages.includes('/teaching-diary');

  return {
    canAccess,
    isAdmin,
    isPrincipal,
    isReviewer,
    isTeacher: role === 'teacher',
    role: role || 'teacher',
    teacherName: staff.name || localStorage.getItem('userName') || 'Teacher',
    teacherId: String(staff.mobile || localStorage.getItem('adminmob') || staff.name || 'teacher').trim(),
  };
}

export function canTeacherModifyRecord(record, roleCtx) {
  if (!record || !roleCtx) return false;
  if (roleCtx.isReviewer) return true;
  const recordOwner = String(record.teacherId || '').trim().toLowerCase();
  const recordName = String(record.teacherName || '').trim().toLowerCase();
  const userId = String(roleCtx.teacherId || '').trim().toLowerCase();
  const userName = String(roleCtx.teacherName || '').trim().toLowerCase();
  return (userId && recordOwner === userId) || (userName && recordName === userName);
}

async function databaseRequest(path, method = 'GET', body) {
  const url = `${getDatabaseUrl()}/${path}.json`;
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(detail || `Database request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

function openDiaryDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DIARY_DB_NAME, 1);
    req.onerror = () => reject(req.error || new Error('Unable to open Teaching Diary DB'));
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      DIARY_STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'storageKey' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
  });
}

function readLocalStorageStore(udise, storeName) {
  try {
    const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${udise}_${storeName}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageStore(udise, storeName, items) {
  try {
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${udise}_${storeName}`, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

async function readLocalStore(udiseNumber, storeName) {
  const udise = resolveUdiseNumber(udiseNumber);
  try {
    const db = await openDiaryDB();
    if (!db) return readLocalStorageStore(udise, storeName);
    return await new Promise((resolve) => {
      const tx = db.transaction([storeName], 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result || []).filter(
          (item) => String(item.udiseNumber || '') === String(udise)
        );
        resolve(rows);
      };
      req.onerror = () => {
        db.close();
        resolve(readLocalStorageStore(udise, storeName));
      };
    });
  } catch {
    return readLocalStorageStore(udise, storeName);
  }
}

async function putLocalItem(udiseNumber, storeName, idField, record) {
  const udise = resolveUdiseNumber(udiseNumber);
  const fullRecord = {
    ...record,
    udiseNumber: udise,
    storageKey: `${udise}::${record[idField]}`,
  };

  const currentCache = readLocalStorageStore(udise, storeName).filter(
    (item) => String(item[idField]) !== String(record[idField])
  );
  writeLocalStorageStore(udise, storeName, [fullRecord, ...currentCache]);

  try {
    const db = await openDiaryDB();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction([storeName], 'readwrite');
      tx.objectStore(storeName).put(fullRecord);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // localStorage fallback already updated
  }
}

async function removeLocalItem(udiseNumber, storeName, idField, id) {
  const udise = resolveUdiseNumber(udiseNumber);
  const nextCache = readLocalStorageStore(udise, storeName).filter(
    (item) => String(item[idField]) !== String(id)
  );
  writeLocalStorageStore(udise, storeName, nextCache);

  try {
    const db = await openDiaryDB();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction([storeName], 'readwrite');
      tx.objectStore(storeName).delete(`${udise}::${id}`);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}

async function loadMergedCollection(udiseNumber, remoteSubPath, storeName, idField) {
  const udise = resolveUdiseNumber(udiseNumber);
  const localRows = await readLocalStore(udise, storeName);
  const byId = new Map();
  localRows.forEach((item) => {
    if (item && item[idField]) byId.set(String(item[idField]), item);
  });

  if (udise !== 'default') {
    try {
      const remoteData = await databaseRequest(
        `schoolRegister/${safeKey(udise)}/teachingDiary/${remoteSubPath}`
      );
      if (remoteData && typeof remoteData === 'object') {
        Object.entries(remoteData).forEach(([key, value]) => {
          if (!value || typeof value !== 'object') return;
          const id = String(value[idField] || key);
          const existing = byId.get(id);
          if (
            !existing ||
            new Date(value.updatedAt || 0).getTime() >=
              new Date(existing.updatedAt || 0).getTime()
          ) {
            byId.set(id, { ...value, [idField]: id });
          }
        });
      }
    } catch (err) {
      console.warn(`Remote load failed for ${remoteSubPath}:`, err);
    }
  }

  return [...byId.values()].sort(
    (a, b) =>
      new Date(b.date || b.plannedDate || b.updatedAt || 0).getTime() -
      new Date(a.date || a.plannedDate || a.updatedAt || 0).getTime()
  );
}

async function saveMergedItem(udiseNumber, remoteSubPath, storeName, idField, record) {
  const udise = resolveUdiseNumber(udiseNumber);
  const id = String(record[idField]);
  await putLocalItem(udise, storeName, idField, record);

  if (udise !== 'default') {
    try {
      await databaseRequest(
        `schoolRegister/${safeKey(udise)}/teachingDiary/${remoteSubPath}/${safeKey(id)}`,
        'PUT',
        record
      );
    } catch (err) {
      console.warn(`Remote save skipped/failed for ${remoteSubPath}:`, err);
    }
  }
  return record;
}

async function deleteMergedItem(udiseNumber, remoteSubPath, storeName, idField, id) {
  const udise = resolveUdiseNumber(udiseNumber);
  await removeLocalItem(udise, storeName, idField, id);

  if (udise !== 'default') {
    try {
      await databaseRequest(
        `schoolRegister/${safeKey(udise)}/teachingDiary/${remoteSubPath}/${safeKey(id)}`,
        'DELETE'
      );
    } catch (err) {
      console.warn(`Remote delete failed for ${remoteSubPath}:`, err);
    }
  }
}

export async function loadTeachingEntries(udiseNumber) {
  return loadMergedCollection(udiseNumber, 'entries', 'entries', 'entryId');
}

export async function loadLessonPlans(udiseNumber) {
  return loadMergedCollection(udiseNumber, 'plans', 'plans', 'planId');
}

export async function loadSyllabusRecords(udiseNumber) {
  return loadMergedCollection(udiseNumber, 'syllabus', 'syllabus', 'syllabusId');
}

export async function loadLearningAssessments(udiseNumber) {
  return loadMergedCollection(udiseNumber, 'assessments', 'assessments', 'assessmentId');
}

export function findDuplicateDiaryEntry(entries, candidate) {
  const norm = (val) => String(val || '').trim().toLowerCase();
  return (entries || []).find((item) => {
    if (candidate.entryId && item.entryId === candidate.entryId) return false;
    return (
      norm(item.date) === norm(candidate.date) &&
      norm(item.teacherName) === norm(candidate.teacherName) &&
      norm(item.className) === norm(candidate.className) &&
      norm(item.division) === norm(candidate.division) &&
      norm(item.subject) === norm(candidate.subject) &&
      norm(item.periodNumber) === norm(candidate.periodNumber)
    );
  });
}

function appendAuditEntry(existingLog = [], action, note = '') {
  const staff = getCurrentStaffInfo();
  return [
    ...(Array.isArray(existingLog) ? existingLog : []),
    {
      action,
      by: staff.name || 'Staff',
      role: staff.role || 'teacher',
      at: new Date().toISOString(),
      note,
    },
  ].slice(-25);
}

export async function saveTeachingEntry(udiseNumber, payload, existingEntries = []) {
  const date = String(payload.date || '').trim();
  const className = String(payload.className || '').trim();
  const division = String(payload.division || '').trim();
  const subject = String(payload.subject || '').trim();
  const periodNumber = String(payload.periodNumber || '').trim();

  if (!date || !className || !subject || !periodNumber) {
    throw new Error('Date, Class, Subject, and Period Number are required.');
  }

  const duplicate = findDuplicateDiaryEntry(existingEntries, {
    ...payload,
    date,
    className,
    division,
    subject,
    periodNumber,
  });
  if (duplicate) {
    throw new Error(
      `A diary entry already exists for ${date}, Period ${periodNumber} (${className}${
        division ? ` - ${division}` : ''
      }, ${subject}). Edit the existing entry instead.`
    );
  }

  const now = new Date().toISOString();
  const staff = getCurrentStaffInfo();
  const entryId =
    payload.entryId || `td_ent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const isDraft = payload.status === 'draft';

  const record = {
    entryId,
    udiseNumber: resolveUdiseNumber(udiseNumber),
    academicYear: String(payload.academicYear || getCurrentAcademicYear()),
    date,
    teacherId: String(payload.teacherId || staff.mobile || staff.name || 'teacher').trim(),
    teacherName: String(payload.teacherName || staff.name || 'Teacher').trim(),
    className,
    division,
    subject,
    periodNumber,
    periodTime: String(payload.periodTime || '').trim(),
    chapterName: String(payload.chapterName || '').trim(),
    topicName: String(payload.topicName || '').trim(),
    subtopic: String(payload.subtopic || '').trim(),
    learningObjectives: String(payload.learningObjectives || '').trim(),
    teachingMethod: String(payload.teachingMethod || '').trim(),
    teachingAids: String(payload.teachingAids || '').trim(),
    teachingDuration: String(payload.teachingDuration || '').trim(),
    taughtToday: String(payload.taughtToday || '').trim(),
    classroomActivities: String(payload.classroomActivities || '').trim(),
    questionsAsked: String(payload.questionsAsked || '').trim(),
    studentParticipation: String(payload.studentParticipation || 'Good').trim(),
    learningOutcomes: String(payload.learningOutcomes || '').trim(),
    difficultiesFaced: String(payload.difficultiesFaced || '').trim(),
    teacherRemarks: String(payload.teacherRemarks || '').trim(),
    classworkDetails: String(payload.classworkDetails || '').trim(),
    homeworkDetails: String(payload.homeworkDetails || '').trim(),
    homeworkSubmissionDate: String(payload.homeworkSubmissionDate || '').trim(),
    linkedHomeworkId: payload.linkedHomeworkId || '',
    linkedPlanId: payload.linkedPlanId || '',
    syllabusCompleted: !isDraft && payload.syllabusCompleted !== false,
    status: isDraft ? 'draft' : 'submitted',
    reviewStatus: payload.reviewStatus || 'pending',
    reviewRemarks: payload.reviewRemarks || '',
    reviewedBy: payload.reviewedBy || '',
    reviewedAt: payload.reviewedAt || '',
    auditLog: appendAuditEntry(
      payload.auditLog,
      payload.entryId ? (isDraft ? 'updated_draft' : 'updated_entry') : isDraft ? 'created_draft' : 'created_entry',
      `${className}${division ? `-${division}` : ''} · ${subject} · P${periodNumber}`
    ),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };

  // Sync Homework details with the existing Homework module when saved as submitted
  if (!isDraft && record.homeworkDetails) {
    try {
      const linkedHwId = await syncDiaryHomeworkToModule(udiseNumber, record);
      if (linkedHwId) {
        record.linkedHomeworkId = linkedHwId;
      }
    } catch (err) {
      console.warn('Homework sync skipped:', err);
    }
  }

  return saveMergedItem(udiseNumber, 'entries', 'entries', 'entryId', record);
}

export async function reviewTeachingEntry(udiseNumber, entry, { reviewStatus, reviewRemarks }) {
  if (!entry?.entryId) throw new Error('Teaching entry is required for review.');
  const staff = getCurrentStaffInfo();
  const now = new Date().toISOString();
  const updated = {
    ...entry,
    reviewStatus: reviewStatus === 'needs_correction' ? 'needs_correction' : 'reviewed',
    reviewRemarks: String(reviewRemarks || '').trim(),
    reviewedBy: staff.name || 'Principal',
    reviewedAt: now,
    updatedAt: now,
    auditLog: appendAuditEntry(
      entry.auditLog,
      reviewStatus === 'needs_correction' ? 'marked_needs_correction' : 'marked_reviewed',
      String(reviewRemarks || '').trim()
    ),
  };
  return saveMergedItem(udiseNumber, 'entries', 'entries', 'entryId', updated);
}

export async function deleteTeachingEntry(udiseNumber, entryId) {
  return deleteMergedItem(udiseNumber, 'entries', 'entries', 'entryId', entryId);
}

export async function saveLessonPlan(udiseNumber, payload) {
  const plannedDate = String(payload.plannedDate || '').trim();
  const className = String(payload.className || '').trim();
  const subject = String(payload.subject || '').trim();
  const chapter = String(payload.chapter || '').trim();
  if (!plannedDate || !className || !subject || !chapter) {
    throw new Error('Planned Date, Class, Subject, and Chapter are required.');
  }
  const now = new Date().toISOString();
  const staff = getCurrentStaffInfo();
  const planId = payload.planId || `td_plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    planId,
    udiseNumber: resolveUdiseNumber(udiseNumber),
    academicYear: String(payload.academicYear || getCurrentAcademicYear()),
    plannedDate,
    teacherId: String(payload.teacherId || staff.mobile || staff.name || 'teacher').trim(),
    teacherName: String(payload.teacherName || staff.name || 'Teacher').trim(),
    className,
    division: String(payload.division || '').trim(),
    subject,
    chapter,
    topic: String(payload.topic || '').trim(),
    learningObjectives: String(payload.learningObjectives || '').trim(),
    teachingMethod: String(payload.teachingMethod || '').trim(),
    teachingMaterials: String(payload.teachingMaterials || '').trim(),
    expectedLearningOutcomes: String(payload.expectedLearningOutcomes || '').trim(),
    remarks: String(payload.remarks || '').trim(),
    status: payload.status || 'planned',
    convertedEntryId: payload.convertedEntryId || '',
    auditLog: appendAuditEntry(
      payload.auditLog,
      payload.planId ? 'updated_plan' : 'created_plan',
      `${className} · ${subject} · ${chapter}`
    ),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };
  return saveMergedItem(udiseNumber, 'plans', 'plans', 'planId', record);
}

export async function markPlanConverted(udiseNumber, plan, convertedEntryId) {
  if (!plan?.planId) return null;
  const updated = {
    ...plan,
    status: 'converted',
    convertedEntryId,
    updatedAt: new Date().toISOString(),
    auditLog: appendAuditEntry(plan.auditLog, 'converted_to_entry', `Entry ${convertedEntryId}`),
  };
  return saveMergedItem(udiseNumber, 'plans', 'plans', 'planId', updated);
}

export async function deleteLessonPlan(udiseNumber, planId) {
  return deleteMergedItem(udiseNumber, 'plans', 'plans', 'planId', planId);
}

export async function saveSyllabusConfig(udiseNumber, payload) {
  const academicYear = String(payload.academicYear || getCurrentAcademicYear());
  const className = String(payload.className || '').trim();
  const division = String(payload.division || 'All').trim();
  const subject = String(payload.subject || '').trim();
  if (!className || !subject) {
    throw new Error('Class and Subject are required for Syllabus tracking.');
  }
  const syllabusId =
    payload.syllabusId ||
    `${academicYear}__${className}__${division}__${subject}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  const record = {
    syllabusId,
    udiseNumber: resolveUdiseNumber(udiseNumber),
    academicYear,
    className,
    division,
    subject,
    totalChapters: Math.max(0, Number(payload.totalChapters) || 0),
    explicitCompletedChapters: Array.isArray(payload.explicitCompletedChapters)
      ? payload.explicitCompletedChapters.map((c) => String(c).trim()).filter(Boolean)
      : [],
    remarks: String(payload.remarks || '').trim(),
    updatedAt: new Date().toISOString(),
  };

  return saveMergedItem(udiseNumber, 'syllabus', 'syllabus', 'syllabusId', record);
}

export function computeSyllabusProgress({
  syllabusConfigs = [],
  entries = [],
  academicYear = '',
  className = '',
  division = '',
  subject = '',
}) {
  const map = new Map();

  const makeKey = (yr, cls, div, subj) =>
    `${yr}::${cls}::${div || 'All'}::${subj}`.toLowerCase();

  (syllabusConfigs || []).forEach((cfg) => {
    const key = makeKey(cfg.academicYear, cfg.className, cfg.division, cfg.subject);
    map.set(key, {
      syllabusId: cfg.syllabusId,
      academicYear: cfg.academicYear,
      className: cfg.className,
      division: cfg.division || 'All',
      subject: cfg.subject,
      totalChapters: Number(cfg.totalChapters) || 0,
      completedSet: new Set(
        (cfg.explicitCompletedChapters || []).map((c) => String(c).trim()).filter(Boolean)
      ),
      explicitCompletedChapters: [...(cfg.explicitCompletedChapters || [])],
    });
  });

  // Only actual completed teaching entries (never planned lessons, never drafts)
  (entries || [])
    .filter((entry) => entry.status === 'submitted' && entry.syllabusCompleted !== false)
    .forEach((entry) => {
      const yr = entry.academicYear || getCurrentAcademicYear();
      const key = makeKey(yr, entry.className, entry.division, entry.subject);
      if (!map.has(key)) {
        map.set(key, {
          syllabusId: `${yr}__${entry.className}__${entry.division || 'All'}__${entry.subject}`.replace(
            /[^a-zA-Z0-9_-]/g,
            '_'
          ),
          academicYear: yr,
          className: entry.className,
          division: entry.division || 'All',
          subject: entry.subject,
          totalChapters: 0,
          completedSet: new Set(),
          explicitCompletedChapters: [],
        });
      }
      const row = map.get(key);
      const chapterLabel = String(entry.chapterName || entry.topicName || '').trim();
      if (chapterLabel) row.completedSet.add(chapterLabel);
    });

  return [...map.values()]
    .filter((row) => {
      if (academicYear && row.academicYear !== academicYear) return false;
      if (className && row.className !== className) return false;
      if (division && row.division !== division) return false;
      if (subject && row.subject !== subject) return false;
      return true;
    })
    .map((row) => {
      const completedChapters = row.completedSet.size;
      const totalChapters = Math.max(row.totalChapters, completedChapters);
      const pendingChapters = Math.max(0, totalChapters - completedChapters);
      const completionPercentage =
        totalChapters > 0 ? Math.min(100, Math.round((completedChapters / totalChapters) * 100)) : 0;
      return {
        ...row,
        completedChaptersList: [...row.completedSet],
        completedChapters,
        totalChapters,
        pendingChapters,
        completionPercentage,
      };
    })
    .sort((a, b) => a.className.localeCompare(b.className) || a.subject.localeCompare(b.subject));
}

export async function saveLearningAssessment(udiseNumber, payload) {
  const date = String(payload.date || getTodayIsoDate()).trim();
  const className = String(payload.className || '').trim();
  const subject = String(payload.subject || '').trim();
  if (!className || !subject) {
    throw new Error('Class and Subject are required for Student Learning Assessment.');
  }
  const now = new Date().toISOString();
  const staff = getCurrentStaffInfo();
  const assessmentId =
    payload.assessmentId || `td_ass_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const record = {
    assessmentId,
    udiseNumber: resolveUdiseNumber(udiseNumber),
    academicYear: String(payload.academicYear || getCurrentAcademicYear()),
    date,
    teacherId: String(payload.teacherId || staff.mobile || staff.name || 'teacher').trim(),
    teacherName: String(payload.teacherName || staff.name || 'Teacher').trim(),
    className,
    division: String(payload.division || '').trim(),
    subject,
    entryId: String(payload.entryId || '').trim(),
    chapterTopic: String(payload.chapterTopic || '').trim(),
    oralAssessment: String(payload.oralAssessment || '').trim(),
    writtenAssessment: String(payload.writtenAssessment || '').trim(),
    classroomActivities: String(payload.classroomActivities || '').trim(),
    studentParticipation: String(payload.studentParticipation || 'Good').trim(),
    learningDifficulties: String(payload.learningDifficulties || '').trim(),
    improvementRequired: String(payload.improvementRequired || '').trim(),
    generalClassPerformance: String(payload.generalClassPerformance || 'Good').trim(),
    auditLog: appendAuditEntry(
      payload.auditLog,
      payload.assessmentId ? 'updated_assessment' : 'created_assessment',
      `${className} · ${subject}`
    ),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };

  return saveMergedItem(udiseNumber, 'assessments', 'assessments', 'assessmentId', record);
}

export async function deleteLearningAssessment(udiseNumber, assessmentId) {
  return deleteMergedItem(udiseNumber, 'assessments', 'assessments', 'assessmentId', assessmentId);
}

export async function syncDiaryHomeworkToModule(udiseNumber, entry) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  if (!entry?.homeworkDetails?.trim()) return '';

  const [existingHomeworks, allStudents] = await Promise.all([
    loadHomeworks(effectiveUdise === 'default' ? '' : effectiveUdise).catch(() => []),
    loadAllStudents(effectiveUdise === 'default' ? '' : effectiveUdise).catch(() => []),
  ]);

  const classStudents = allStudents.filter(
    (s) =>
      String(s.currentClass || '').trim() === String(entry.className || '').trim() &&
      (!entry.division || String(s.division || '').trim() === String(entry.division || '').trim())
  );

  const existingByLink = (existingHomeworks || []).find(
    (hw) =>
      (entry.linkedHomeworkId && hw.homeworkId === entry.linkedHomeworkId) ||
      (String(hw.classId || '') === String(entry.className) &&
        String(hw.divisionId || '') === String(entry.division || '') &&
        String(hw.subjectName || hw.subjectId || '') === String(entry.subject) &&
        String(hw.assignedDate || '') === String(entry.date) &&
        String(hw.descriptionText || '').trim() === String(entry.homeworkDetails || '').trim())
  );

  if (existingByLink && !entry.linkedHomeworkId) {
    return existingByLink.homeworkId;
  }

  const title = entry.topicName
    ? `${entry.subject}: ${entry.topicName}`
    : `${entry.subject} - ${entry.chapterName || 'Class Homework'}`;

  if (effectiveUdise === 'default') {
    return existingByLink?.homeworkId || '';
  }

  const savedHw = await saveHomeworkRecord(effectiveUdise, {
    homeworkId: existingByLink?.homeworkId || entry.linkedHomeworkId || undefined,
    title,
    description: `<p>${entry.homeworkDetails.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`,
    instructions: entry.classworkDetails ? `Classwork: ${entry.classworkDetails}` : '',
    topic: entry.chapterName || entry.topicName || '',
    subjectId: entry.subject,
    subjectName: entry.subject,
    classId: entry.className,
    className: entry.className,
    divisionId: entry.division,
    divisionName: entry.division,
    academicYear: entry.academicYear,
    assignedStudentIds: classStudents.map((s) => s.srNo),
    assignedStudents: classStudents.map((s) => ({ srNo: s.srNo })),
    assignedBy: entry.teacherName,
    assignedDate: entry.date,
    submissionDeadline: entry.homeworkSubmissionDate || entry.date,
    status: 'assigned',
    createdAt: existingByLink?.createdAt,
  });

  return savedHw?.homeworkId || '';
}

export async function loadIntegratedHomeworkRecords(udiseNumber, diaryEntries = []) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  const hwRows = await loadHomeworks(effectiveUdise === 'default' ? '' : effectiveUdise).catch(
    () => []
  );

  const diaryByHwId = new Map();
  const result = [];
  const seenKeys = new Set();

  (diaryEntries || []).forEach((entry) => {
    if (!entry.homeworkDetails && !entry.classworkDetails) return;
    if (entry.linkedHomeworkId) {
      diaryByHwId.set(entry.linkedHomeworkId, entry);
    }
    const key = `${entry.date}::${entry.className}::${entry.division}::${entry.subject}::${String(
      entry.homeworkDetails || entry.classworkDetails
    )
      .trim()
      .toLowerCase()}`;
    seenKeys.add(key);
    result.push({
      id: `diary_${entry.entryId}`,
      source: 'Teaching Diary',
      date: entry.date,
      className: entry.className,
      division: entry.division,
      subject: entry.subject,
      chapter: entry.chapterName || entry.topicName || '—',
      classworkDetails: entry.classworkDetails || '—',
      homeworkDescription: entry.homeworkDetails || '—',
      submissionDate: entry.homeworkSubmissionDate || '—',
      remarks: entry.teacherRemarks || '—',
      teacherName: entry.teacherName,
      status: entry.status,
    });
  });

  (hwRows || []).forEach((hw) => {
    if (diaryByHwId.has(hw.homeworkId)) return;
    const key = `${hw.assignedDate}::${hw.className || hw.classId}::${
      hw.divisionName || hw.divisionId
    }::${hw.subjectName || hw.subjectId}::${String(hw.descriptionText || '')
      .trim()
      .toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    result.push({
      id: `hw_${hw.homeworkId}`,
      source: 'Homework Module',
      date: hw.assignedDate || '—',
      className: hw.className || hw.classId || '—',
      division: hw.divisionName || hw.divisionId || '—',
      subject: hw.subjectName || hw.subjectId || '—',
      chapter: hw.topic || hw.title || '—',
      classworkDetails: '—',
      homeworkDescription: hw.descriptionText || hw.title || '—',
      submissionDate: hw.submissionDeadline || '—',
      remarks: hw.instructions || '—',
      teacherName: hw.assignedBy || 'Teacher',
      status: hw.status || 'assigned',
    });
  });

  return result.sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  );
}

export async function loadTeacherTimetable(udiseNumber, teacherName, targetDate) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  const weekday = getWeekdayName(targetDate || getTodayIsoDate());
  const slots = [];
  const normTarget = String(teacherName || '').trim().toLowerCase();

  const matchesTeacher = (name) => {
    if (!normTarget) return true;
    const candidate = String(name || '').trim().toLowerCase();
    return (
      candidate === normTarget ||
      candidate.includes(normTarget) ||
      normTarget.includes(candidate)
    );
  };

  let periodAssignData = null;
  let teacherAssignData = null;

  try {
    const cached = localStorage.getItem(`td_timetable_${effectiveUdise}`);
    if (cached) periodAssignData = JSON.parse(cached);
  } catch {
    // ignore
  }

  if (effectiveUdise !== 'default') {
    try {
      const [remotePeriods, remoteStandardAssign, remoteIcseAssign] = await Promise.all([
        databaseRequest(`schoolRegister/${safeKey(effectiveUdise)}/periodAssign`).catch(() => null),
        databaseRequest(`schoolRegister/${safeKey(effectiveUdise)}/teacherAssign`).catch(() => null),
        databaseRequest(`schoolRegister/${safeKey(effectiveUdise)}/teacherAssign/icse`).catch(
          () => null
        ),
      ]);
      if (remotePeriods) periodAssignData = remotePeriods;
      teacherAssignData = remoteStandardAssign || remoteIcseAssign;
    } catch {
      // ignore network error
    }
  }

  if (periodAssignData && typeof periodAssignData === 'object') {
    Object.entries(periodAssignData).forEach(([cls, divisions]) => {
      if (!divisions || typeof divisions !== 'object') return;
      Object.entries(divisions).forEach(([div, teachersMap]) => {
        if (!teachersMap || typeof teachersMap !== 'object') return;
        Object.entries(teachersMap).forEach(([tName, daysMap]) => {
          if (!matchesTeacher(tName) || !daysMap || typeof daysMap !== 'object') return;
          Object.entries(daysMap).forEach(([dayKey, periodsMap]) => {
            if (!periodsMap || typeof periodsMap !== 'object') return;
            Object.entries(periodsMap).forEach(([periodName, pData]) => {
              if (!pData || typeof pData !== 'object') return;
              slots.push({
                id: `${cls}_${div}_${tName}_${dayKey}_${periodName}`,
                teacherName: tName,
                weekday: dayKey,
                isToday: dayKey.toLowerCase() === weekday.toLowerCase(),
                className: cls,
                division: div === '-' ? '' : div,
                subject: pData.subject || '',
                periodNumber: String(periodName).replace(/[^0-9]/g, '') || periodName,
                periodName,
                periodTime:
                  pData.startTime && pData.endTime
                    ? `${pData.startTime} - ${pData.endTime}`
                    : pData.startTime || '',
              });
            });
          });
        });
      });
    });
  }

  const assignedClasses = [];
  const parseAssignTree = (tree) => {
    if (!tree || typeof tree !== 'object') return;
    Object.entries(tree).forEach(([tName, classesMap]) => {
      if (tName === 'icse' || !matchesTeacher(tName) || !classesMap || typeof classesMap !== 'object') {
        return;
      }
      Object.entries(classesMap).forEach(([cls, divMap]) => {
        if (!divMap || typeof divMap !== 'object') return;
        Object.entries(divMap).forEach(([div, subjMap]) => {
          if (subjMap && typeof subjMap === 'object') {
            Object.entries(subjMap).forEach(([subj, ok]) => {
              if (ok) {
                assignedClasses.push({
                  teacherName: tName,
                  className: cls,
                  division: div === '-' ? '' : div,
                  subject: subj,
                });
              }
            });
          }
        });
      });
    });
  };
  parseAssignTree(teacherAssignData);

  const todaySlots = slots
    .filter((s) => s.isToday)
    .sort((a, b) => Number(a.periodNumber || 99) - Number(b.periodNumber || 99));

  return {
    weekday,
    todaySlots,
    allSlots: slots,
    assignedClasses,
  };
}
