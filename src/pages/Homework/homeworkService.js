import {
  getClassDivData,
  getCurrentStaffInfo,
  getDivisionOptions,
  getFirebaseBaseUrl,
  isAuthorizedStaff,
  openSchoolDB,
} from '../Attendance/attendanceService';
import {
  formatSchoolAddress,
  getParentContacts,
  getSchoolInfo as fetchWarningSchoolInfo,
  validateWhatsAppNumber,
} from '../Attendance/warningLetterService';

const DEFAULT_FIREBASE_URL = 'https://digischoolweb-default-rtdb.firebaseio.com';
const HOMEWORK_DB_NAME = 'DigitalSchoolHomeworkDB';
const HOMEWORK_STORE = 'homeworks';

export const DEFAULT_SCHOOL_SUBJECTS = [
  'Marathi',
  'Hindi',
  'English',
  'Mathematics',
  'Environmental Studies (EVS)',
  'General Science',
  'Social Studies',
  'History',
  'Geography',
  'Computer / ICT',
  'Drawing & Craft',
  'General Knowledge',
];

export {
  formatSchoolAddress,
  getClassDivData,
  getCurrentStaffInfo,
  getDivisionOptions,
  getParentContacts,
  isAuthorizedStaff,
  validateWhatsAppNumber,
};

export async function getSchoolInfo(udiseNumber) {
  if (!getFirebaseBaseUrl() && udiseNumber) {
    try {
      const remote = await databaseRequest(
        `schoolRegister/${safeKey(udiseNumber)}/schoolData`
      );
      if (remote && typeof remote === 'object') {
        return {
          schoolName: localStorage.getItem('schoolName') || 'Digital School',
          schoolLogo: '',
          signature: '',
          address: '',
          taluka: '',
          jilha: '',
          pincode: '',
          mobileNumber: localStorage.getItem('mobile') || '',
          telephoneNumber: '',
          email: '',
          principalName: 'Principal',
          udiseNumber,
          ...remote,
        };
      }
    } catch {
      // fall through to existing school info loader
    }
  }
  return fetchWarningSchoolInfo(udiseNumber);
}

export function getDatabaseUrl() {
  return (getFirebaseBaseUrl() || DEFAULT_FIREBASE_URL).replace(/\/$/, '');
}

export function safeKey(value) {
  return encodeURIComponent(String(value || '').trim());
}

export function getCurrentAcademicYear() {
  const now = new Date();
  const start = now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${start}-${start + 1}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatStudentName(student) {
  return (
    [student?.stdName, student?.stdFather, student?.stdSurname]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    student?.name ||
    'Unnamed student'
  );
}

export function getStudentAdmissionNo(student) {
  return student?.registerNo || student?.admissionNo || student?.srNo || '—';
}

export function getStudentContacts(student) {
  const baseContacts = getParentContacts(student || {});
  if (student?.adharmobileNo) {
    const digits = String(student.adharmobileNo).replace(/\D/g, '');
    if (digits && !baseContacts.some((c) => c.digits === digits)) {
      baseContacts.push({
        label: 'Aadhaar Mobile',
        number: String(student.adharmobileNo).trim(),
        digits,
      });
    }
  }
  return baseContacts;
}

const ALLOWED_RICH_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'UL',
  'OL',
  'LI',
  'H1',
  'H2',
  'H3',
  'H4',
  'P',
  'BR',
  'DIV',
]);

export function sanitizeRichHtml(rawHtml = '') {
  const input = String(rawHtml || '').trim();
  if (!input) return '';
  if (typeof DOMParser === 'undefined') {
    return input.replace(/<[^>]*>/g, '');
  }
  const doc = new DOMParser().parseFromString(input, 'text/html');
  const cleanNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const tag = node.tagName.toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') {
      return null;
    }
    const fragment = document.createDocumentFragment();
    if (ALLOWED_RICH_TAGS.has(tag)) {
      const el = document.createElement(tag.toLowerCase());
      Array.from(node.childNodes).forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) el.appendChild(cleaned);
      });
      return el;
    }
    Array.from(node.childNodes).forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) fragment.appendChild(cleaned);
    });
    return fragment;
  };

  const container = document.createElement('div');
  Array.from(doc.body.childNodes).forEach((child) => {
    const cleaned = cleanNode(child);
    if (cleaned) container.appendChild(cleaned);
  });
  return container.innerHTML;
}

export function extractPlainTextFromHtml(rawHtml = '') {
  const clean = sanitizeRichHtml(rawHtml);
  if (!clean) return '';
  if (typeof DOMParser === 'undefined') {
    return clean.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(clean, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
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

function openHomeworkDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(HOMEWORK_DB_NAME, 1);
    req.onerror = () => reject(req.error || new Error('Unable to open Homework local DB'));
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(HOMEWORK_STORE)) {
        const store = db.createObjectStore(HOMEWORK_STORE, { keyPath: 'homeworkId' });
        store.createIndex('udiseNumber', 'udiseNumber', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

async function readLocalHomeworks(udiseNumber) {
  try {
    const db = await openHomeworkDB();
    if (!db) return [];
    return await new Promise((resolve) => {
      const tx = db.transaction([HOMEWORK_STORE], 'readonly');
      const store = tx.objectStore(HOMEWORK_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result || []).filter(
          (item) => !udiseNumber || String(item.udiseNumber) === String(udiseNumber)
        );
        resolve(rows);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    });
  } catch (err) {
    console.warn('Could not read local homework cache:', err);
    return [];
  }
}

async function writeLocalHomework(record) {
  try {
    const db = await openHomeworkDB();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction([HOMEWORK_STORE], 'readwrite');
      const store = tx.objectStore(HOMEWORK_STORE);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch (err) {
    console.warn('Could not cache homework locally:', err);
  }
}

async function deleteLocalHomework(homeworkId) {
  try {
    const db = await openHomeworkDB();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction([HOMEWORK_STORE], 'readwrite');
      const store = tx.objectStore(HOMEWORK_STORE);
      store.delete(homeworkId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch (err) {
    console.warn('Could not remove local homework cache:', err);
  }
}

function normalizeStudentRows(rawValue) {
  const entries = Array.isArray(rawValue)
    ? rawValue.map((item, index) => [index, item])
    : Object.entries(rawValue || {});
  return entries
    .filter(([, student]) => student && student.isActive !== false)
    .map(([key, student]) => ({
      ...student,
      srNo: String(
        student.srNo ??
          student.serialNo ??
          student.studentId ??
          (student.id ? String(student.id).split('-').pop() : key)
      ),
    }))
    .filter((s) => s.srNo && s.srNo !== 'undefined' && s.srNo !== 'null');
}

function mergeStudentRecords(localStudent, cloudStudent) {
  const merged = { ...(localStudent || {}) };
  Object.entries(cloudStudent || {}).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      merged[key] = val;
    }
  });
  return merged;
}

export async function loadAllStudents(udiseNumber) {
  let localRows = [];
  try {
    const db = await openSchoolDB();
    if (db.objectStoreNames.contains('studentData')) {
      const rawLocal = await new Promise((resolve) => {
        const tx = db.transaction(['studentData'], 'readonly');
        const req = tx.objectStore('studentData').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      localRows = normalizeStudentRows(rawLocal);
    }
    db.close();
  } catch (err) {
    console.warn('Local student store read failed:', err);
  }

  let cloudRows = [];
  if (udiseNumber) {
    try {
      const cloudData = await databaseRequest(
        `schoolRegister/${safeKey(udiseNumber)}/studentData`
      );
      cloudRows = normalizeStudentRows(cloudData);
    } catch (err) {
      console.warn('Firebase studentData fetch failed:', err);
    }
  }

  const bySrNo = new Map();
  localRows.forEach((student) => bySrNo.set(student.srNo, student));
  cloudRows.forEach((student) => {
    const existing = bySrNo.get(student.srNo);
    bySrNo.set(student.srNo, existing ? mergeStudentRecords(existing, student) : student);
  });
  return [...bySrNo.values()].sort(
    (a, b) => Number(a.rollNo || 999999) - Number(b.rollNo || 999999)
  );
}

export async function fetchDefaultAcademicYear(udiseNumber) {
  if (udiseNumber) {
    try {
      const settings = await databaseRequest(
        `schoolRegister/${safeKey(udiseNumber)}/defaultSettings`
      );
      if (settings?.defaultYear) return settings.defaultYear;
    } catch {
      // fall through to IndexedDB/computed default
    }
  }
  try {
    const db = await openSchoolDB();
    if (db.objectStoreNames.contains('defaultSettings')) {
      const local = await new Promise((resolve) => {
        const tx = db.transaction(['defaultSettings'], 'readonly');
        const req = tx.objectStore('defaultSettings').get('defaultSettings');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      db.close();
      if (local?.defaultYear) return local.defaultYear;
    } else {
      db.close();
    }
  } catch {
    // ignore
  }
  return getCurrentAcademicYear();
}

export async function fetchSubjectsForClass({ udiseNumber, academicYear, className, division }) {
  if (!udiseNumber || !className) return [];
  const year = academicYear || getCurrentAcademicYear();
  const subjects = new Set();

  const extractNames = (data) => {
    if (!data) return;
    if (Array.isArray(data)) {
      data.forEach((item) => {
        if (typeof item === 'string' && item.trim()) subjects.add(item.trim());
        else if (item?.name) subjects.add(String(item.name).trim());
      });
      return;
    }
    if (typeof data === 'object') {
      Object.entries(data)
        .sort(([a], [b]) => Number(a) - Number(b))
        .forEach(([, val]) => {
          if (typeof val === 'string' && val.trim()) subjects.add(val.trim());
          else if (val?.subject) subjects.add(String(val.subject).trim());
          else if (val?.name) subjects.add(String(val.name).trim());
        });
    }
  };

  try {
    const [standardSubjects, icseDivSubjects, icseClassSubjects, teacherAssign, icseTeacherAssign] =
      await Promise.all([
        databaseRequest(
          `schoolRegister/${safeKey(udiseNumber)}/subjectSequence/${safeKey(year)}/${safeKey(className)}`
        ).catch(() => null),
        division
          ? databaseRequest(
              `schoolRegister/${safeKey(udiseNumber)}/subjectSequence/icse/${safeKey(year)}/${safeKey(className)}/${safeKey(division)}`
            ).catch(() => null)
          : Promise.resolve(null),
        databaseRequest(
          `schoolRegister/${safeKey(udiseNumber)}/subjectSequence/icse/${safeKey(year)}/${safeKey(className)}`
        ).catch(() => null),
        databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/teacherAssign`).catch(() => null),
        databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/teacherAssign/icse`).catch(
          () => null
        ),
      ]);
    extractNames(standardSubjects);
    extractNames(icseDivSubjects);
    if (icseClassSubjects && typeof icseClassSubjects === 'object') {
      Object.values(icseClassSubjects).forEach((divVal) => extractNames(divVal));
    }

    const extractAssignedSubjects = (tree) => {
      if (!tree || typeof tree !== 'object') return;
      Object.values(tree).forEach((classesMap) => {
        if (!classesMap || typeof classesMap !== 'object') return;
        const classEntry = classesMap[className];
        if (!classEntry || typeof classEntry !== 'object') return;
        Object.entries(classEntry).forEach(([divKey, subjMap]) => {
          if (division && divKey && divKey !== division && divKey !== '-') return;
          if (subjMap && typeof subjMap === 'object') {
            Object.entries(subjMap).forEach(([subjName, assigned]) => {
              if (assigned && subjName.trim()) subjects.add(subjName.trim());
            });
          } else if (typeof subjMap === 'string' && subjMap.trim()) {
            subjects.add(subjMap.trim());
          }
        });
      });
    };
    extractAssignedSubjects(teacherAssign);
    extractAssignedSubjects(icseTeacherAssign);
  } catch (err) {
    console.warn('Subject sequence fetch failed:', err);
  }

  if (subjects.size === 0) {
    return [...DEFAULT_SCHOOL_SUBJECTS].sort((a, b) => a.localeCompare(b));
  }

  return [...subjects].sort((a, b) => a.localeCompare(b));
}

export async function loadHomeworks(udiseNumber) {
  const localRows = await readLocalHomeworks(udiseNumber);
  let remoteRows = [];
  if (udiseNumber) {
    try {
      const data = await databaseRequest(`schoolRegister/${safeKey(udiseNumber)}/homeworks`);
      if (data && typeof data === 'object') {
        remoteRows = Object.entries(data)
          .filter(([, value]) => value && typeof value === 'object')
          .map(([id, value]) => ({
            ...value,
            homeworkId: value.homeworkId || id,
          }));
      }
    } catch (err) {
      console.warn('Firebase homeworks fetch failed:', err);
    }
  }

  const byId = new Map();
  localRows.forEach((item) => byId.set(item.homeworkId, item));
  remoteRows.forEach((item) => {
    const existing = byId.get(item.homeworkId);
    if (
      !existing ||
      new Date(item.updatedAt || 0).getTime() >= new Date(existing.updatedAt || 0).getTime()
    ) {
      byId.set(item.homeworkId, item);
    }
  });

  return [...byId.values()].sort(
    (a, b) =>
      new Date(b.updatedAt || b.createdAt || 0).getTime() -
      new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
}

export function findDuplicateHomework(existingList, candidate) {
  const normalizedTitle = String(candidate.title || '').trim().toLowerCase();
  const candidateIds = new Set((candidate.assignedStudentIds || []).map(String));
  return (existingList || []).find((item) => {
    if (candidate.homeworkId && item.homeworkId === candidate.homeworkId) return false;
    if (item.status === 'draft' && candidate.status === 'draft') return false;
    const sameMeta =
      String(item.title || '').trim().toLowerCase() === normalizedTitle &&
      String(item.subjectId || '').trim().toLowerCase() ===
        String(candidate.subjectId || '').trim().toLowerCase() &&
      String(item.classId || '') === String(candidate.classId || '') &&
      String(item.divisionId || '') === String(candidate.divisionId || '') &&
      String(item.assignedDate || '') === String(candidate.assignedDate || '');
    if (!sameMeta) return false;
    return (item.assignedStudentIds || []).some((id) => candidateIds.has(String(id)));
  });
}

export async function saveHomeworkRecord(udiseNumber, payload) {
  if (!udiseNumber) {
    throw new Error('School UDISE account is missing. Please sign in again.');
  }
  const now = new Date().toISOString();
  const homeworkId =
    payload.homeworkId || `hw_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const staff = getCurrentStaffInfo();
  const cleanDescription = sanitizeRichHtml(payload.description || '');
  const record = {
    homeworkId,
    udiseNumber,
    title: String(payload.title || '').trim(),
    description: cleanDescription,
    descriptionText: extractPlainTextFromHtml(cleanDescription),
    instructions: String(payload.instructions || '').trim(),
    topic: String(payload.topic || '').trim(),
    subjectId: String(payload.subjectId || payload.subjectName || '').trim(),
    subjectName: String(payload.subjectName || payload.subjectId || '').trim(),
    classId: String(payload.classId || '').trim(),
    className: String(payload.className || payload.classId || '').trim(),
    divisionId: String(payload.divisionId || '').trim(),
    divisionName: String(payload.divisionName || payload.divisionId || '').trim(),
    academicYear: String(payload.academicYear || getCurrentAcademicYear()),
    assignedStudentIds: (payload.assignedStudentIds || []).map(String),
    assignedStudents: payload.assignedStudents || [],
    assignedBy: payload.assignedBy || staff.name,
    assignedByRole: payload.assignedByRole || staff.role,
    assignedDate: payload.assignedDate || getTodayIsoDate(),
    submissionDeadline: payload.submissionDeadline || '',
    attachments: payload.attachments || [],
    status: payload.status === 'draft' ? 'draft' : 'assigned',
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };

  // Update main homeworks collection + per-student relationship index without touching existing studentData
  const updates = {
    [`homeworks/${safeKey(homeworkId)}`]: record,
  };
  record.assignedStudentIds.forEach((studentId) => {
    updates[`studentHomeworks/${safeKey(studentId)}/${safeKey(homeworkId)}`] = {
      homeworkId,
      title: record.title,
      subjectId: record.subjectId,
      classId: record.classId,
      divisionId: record.divisionId,
      assignedDate: record.assignedDate,
      submissionDeadline: record.submissionDeadline,
      status: record.status,
      updatedAt: now,
    };
  });

  await databaseRequest(`schoolRegister/${safeKey(udiseNumber)}`, 'PATCH', updates);
  await writeLocalHomework(record);
  return record;
}

export async function deleteStudentHomework(
  udiseNumber,
  studentId,
  homeworks = [],
  homeworkId = null
) {
  if (!udiseNumber) throw new Error('UDISE number is required to delete homework.');
  const targetId = String(studentId);
  const matching = (homeworks || []).filter((hw) => {
    const hasStudent = (hw.assignedStudentIds || []).some((id) => String(id) === targetId);
    if (!hasStudent) return false;
    return homeworkId ? String(hw.homeworkId) === String(homeworkId) : true;
  });
  if (!matching.length) {
    return { deletedIds: [], updatedRecords: [] };
  }

  const now = new Date().toISOString();
  const updates = {};
  const deletedIds = [];
  const updatedRecords = [];

  matching.forEach((hw) => {
    updates[`studentHomeworks/${safeKey(targetId)}/${safeKey(hw.homeworkId)}`] = null;
    const remainingIds = (hw.assignedStudentIds || []).filter((id) => String(id) !== targetId);
    if (remainingIds.length === 0) {
      updates[`homeworks/${safeKey(hw.homeworkId)}`] = null;
      deletedIds.push(hw.homeworkId);
    } else {
      const updated = {
        ...hw,
        assignedStudentIds: remainingIds,
        assignedStudents: (hw.assignedStudents || []).filter(
          (s) => String(s.srNo) !== targetId
        ),
        updatedAt: now,
      };
      updates[`homeworks/${safeKey(hw.homeworkId)}`] = updated;
      updatedRecords.push(updated);
    }
  });

  await databaseRequest(`schoolRegister/${safeKey(udiseNumber)}`, 'PATCH', updates);
  await Promise.all([
    ...deletedIds.map((id) => deleteLocalHomework(id)),
    ...updatedRecords.map((rec) => writeLocalHomework(rec)),
  ]);

  return { deletedIds, updatedRecords };
}

export function buildHomeworkWhatsAppMessage({ homework, student, schoolName }) {
  const studentLabel = student ? formatStudentName(student) : 'Student';
  const entries =
    Array.isArray(homework.subjectEntries) && homework.subjectEntries.length > 0
      ? homework.subjectEntries
      : null;

  if (entries && entries.length > 1) {
    const lines = [
      `*${schoolName || 'Digital School'} - Homework Update*`,
      `Student: *${studentLabel}*`,
      `Class: ${homework.className}${homework.divisionName ? ` - ${homework.divisionName}` : ''}`,
      `Title: *${homework.title}*`,
      `Assigned Date: ${homework.assignedDate}`,
      `Submission Deadline: *${homework.submissionDeadline}*`,
      '',
      '*Subject-Wise Homework:*',
    ];
    entries.forEach((entry, idx) => {
      lines.push(`${idx + 1}. *${entry.subjectName || entry.subjectId}*`);
      if (entry.topic) lines.push(`   Topic: ${entry.topic}`);
      if (entry.descriptionText) lines.push(`   Homework: ${entry.descriptionText}`);
      if (entry.instructions) lines.push(`   Instructions: ${entry.instructions}`);
    });
    if (homework.assignedBy) lines.push('', `Teacher: ${homework.assignedBy}`);
    return lines.filter((line) => line !== undefined).join('\n');
  }

  const lines = [
    `*${schoolName || 'Digital School'} - Homework Update*`,
    `Student: *${studentLabel}*`,
    `Class: ${homework.className}${homework.divisionName ? ` - ${homework.divisionName}` : ''}`,
    `Subject: *${homework.subjectName || homework.subjectId}*`,
    `Title: *${homework.title}*`,
    homework.topic ? `Topic/Chapter: ${homework.topic}` : '',
    `Assigned Date: ${homework.assignedDate}`,
    `Submission Deadline: *${homework.submissionDeadline}*`,
    '',
    homework.descriptionText ? `Homework: ${homework.descriptionText}` : '',
    homework.instructions ? `Instructions: ${homework.instructions}` : '',
    homework.assignedBy ? `Teacher: ${homework.assignedBy}` : '',
  ];
  return lines.filter((line) => line !== '').join('\n');
}
