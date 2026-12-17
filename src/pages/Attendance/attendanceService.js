// Shared data, validation, holiday, settings, and history helpers for the Attendance Module.
// Preserves existing SchoolManagementDB (v1) schema and syncs with Firebase REST / Cloud Firestore.
import { syncAttendanceRecordToFirestore } from '../../services/firestoreService';

export const ATTENDANCE_STATUSES = [
  { value: 'present', label: 'Present', marathi: 'उपस्थित', short: 'P', badgeClass: 'bg-success', color: '#198754' },
  { value: 'absent', label: 'Absent', marathi: 'अनुपस्थित', short: 'A', badgeClass: 'bg-danger', color: '#dc3545' },
  { value: 'late', label: 'Late', marathi: 'उशिरा', short: 'L', badgeClass: 'bg-warning text-dark', color: '#ffc107' },
  { value: 'half_day', label: 'Half Day', marathi: 'अर्धा दिवस', short: 'HD', badgeClass: 'bg-info text-dark', color: '#0dcaf0' },
  { value: 'leave', label: 'Leave', marathi: 'रजा', short: 'LV', badgeClass: 'bg-secondary', color: '#6c757d' },
];

export const STATUS_MAP = Object.fromEntries(
  ATTENDANCE_STATUSES.map((s) => [s.value, s])
);

const DEFAULT_CLASSES = [
  'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
  'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X',
];
export const DEFAULT_DIVISIONS = ['A', 'B', 'C', 'D'];

const ADMIN_STATUS_TOKEN =
  'DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764';

export function getFirebaseBaseUrl() {
  return process.env.REACT_APP_FIREBASE_DATABASE_URL || '';
}

export function isAuthorizedStaff() {
  const role = (localStorage.getItem('role') || '').toLowerCase();
  const userStatus = localStorage.getItem('userStatus') || '';
  const editable = localStorage.getItem('editable') === 'true';
  return role === 'admin' || role === 'teacher' || userStatus === ADMIN_STATUS_TOKEN || editable;
}

export function getCurrentStaffInfo() {
  return {
    name: localStorage.getItem('userName') || localStorage.getItem('role') || 'Staff',
    role: localStorage.getItem('role') || 'staff',
    mobile: localStorage.getItem('mobile') || '',
  };
}

export function getClassDivData() {
  const stored = localStorage.getItem('classDiv');
  const classList = [];
  const divisionList = {};

  if (stored) {
    try {
      const data = JSON.parse(stored);
      for (const [cls, value] of Object.entries(data)) {
        if (value === true) {
          classList.push(cls);
          divisionList[cls] = [];
        } else if (value && typeof value === 'object') {
          classList.push(cls);
          divisionList[cls] = Object.keys(value).filter((div) => value[div]);
        }
      }
    } catch (err) {
      console.error('Error parsing classDiv:', err);
    }
  }

  return {
    classes: classList.length > 0 ? classList : DEFAULT_CLASSES,
    divisions: divisionList,
  };
}

export function getDivisionOptions(classValue, divisions, studentDivisions = []) {
  const configuredDivisions = classValue
    ? divisions[classValue] || []
    : Object.values(divisions).flat();
  const seen = new Set();
  return [...DEFAULT_DIVISIONS, ...configuredDivisions, ...studentDivisions]
    .map((division) => String(division || '').trim())
    .filter((division) => {
      const key = division.toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function getDateParts(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const year = dateObj.getFullYear();
  const monthShort = dateObj.toLocaleString('en-US', { month: 'short' });
  const day = dateObj.getDate();
  return { year, monthShort, day, dateObj };
}

export function formatStudentName(student) {
  return `${student.stdName || ''} ${student.stdFather || ''} ${student.stdSurname || ''}`
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeStatus(rawStatus) {
  if (!rawStatus) return null;
  const val = typeof rawStatus === 'string' ? rawStatus : rawStatus.present;
  if (!val) return null;
  const lower = String(val).toLowerCase();
  if (STATUS_MAP[lower]) return lower;
  if (lower === 'p') return 'present';
  if (lower === 'a') return 'absent';
  if (lower === 'l') return 'late';
  if (lower === 'hd' || lower === 'halfday') return 'half_day';
  if (lower === 'lv') return 'leave';
  return null;
}

// Present + Late count as full present, Half Day counts as 0.5 present for percentage
export function getAttendanceWeight(status) {
  if (status === 'present' || status === 'late') return 1;
  if (status === 'half_day') return 0.5;
  return 0;
}

// ---------------- SchoolManagementDB (v1 - preserved) ----------------

export function openSchoolDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SchoolManagementDB');
    request.onerror = (event) => reject(event.target.error || 'Error opening SchoolManagementDB');
    request.onsuccess = (event) => resolve(event.target.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('studentData')) {
        db.createObjectStore('studentData', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('attendance')) {
        db.createObjectStore('attendance', { keyPath: 'srNo' });
      }
    };
  });
}

export async function fetchStudentsByClassDivision(classValue, divisionValue = '') {
  const db = await openSchoolDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['studentData'], 'readonly');
    const store = tx.objectStore('studentData');
    const req = store.getAll();
    req.onsuccess = (event) => {
      const records = event.target.result || [];
      const active = records
        .filter((s) => s && (s.isActive === true || s.isActive === undefined))
        .map((s) => ({
          ...s,
          srNo: s.srNo || (s.id ? String(s.id).split('-').pop() : String(s.serialNo || '')),
        }));

      const filtered = active
        .filter((s) => !classValue || s.currentClass === classValue)
        .filter(
          (s) =>
            !divisionValue ||
            String(s.division || '').trim().toLocaleLowerCase() ===
              String(divisionValue).trim().toLocaleLowerCase()
        )
        .sort((a, b) => Number(a.rollNo || 0) - Number(b.rollNo || 0));

      resolve(filtered);
    };
    req.onerror = (event) => reject(event.target.error);
  });
}

export async function fetchAllAttendanceRecords() {
  const db = await openSchoolDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['attendance'], 'readonly');
    const store = tx.objectStore('attendance');
    const req = store.getAll();
    req.onsuccess = (event) => resolve(event.target.result || []);
    req.onerror = (event) => reject(event.target.error);
  });
}

export async function fetchAttendanceForDate(students, dateStr) {
  const { year, monthShort, day } = getDateParts(dateStr);
  const db = await openSchoolDB();
  const tx = db.transaction(['attendance'], 'readonly');
  const store = tx.objectStore('attendance');

  const results = await Promise.all(
    students.map(
      (student) =>
        new Promise((resolve) => {
          const req = store.get(student.srNo);
          req.onsuccess = (event) => {
            const record = event.target.result;
            const dayEntry = record?.Presenty?.Presenty?.[year]?.[monthShort]?.[day];
            const status = normalizeStatus(dayEntry);
            resolve({
              srNo: student.srNo,
              status: status || 'present',
              remark: dayEntry?.remark || '',
              exists: Boolean(status),
              raw: dayEntry || null,
            });
          };
          req.onerror = () =>
            resolve({ srNo: student.srNo, status: 'present', remark: '', exists: false, raw: null });
        })
    )
  );

  return results;
}

export async function saveAttendanceBatch({
  udiseNumber,
  classValue,
  divisionValue,
  dateStr,
  entries,
  students,
  isEditMode = false,
  editReason = '',
}) {
  if (!classValue) {
    throw new Error('Class is required before saving attendance.');
  }
  if (!dateStr) {
    throw new Error('Date is required before saving attendance.');
  }
  if (!entries || entries.length === 0) {
    throw new Error('No students available to save attendance.');
  }

  const holidayInfo = await isHolidayDate(dateStr, udiseNumber);
  if (holidayInfo.isHoliday) {
    throw new Error(
      `Cannot save attendance on ${dateStr} (${holidayInfo.reason || 'Holiday / Non-working day'}).`
    );
  }

  const { year, monthShort, day } = getDateParts(dateStr);
  const staff = getCurrentStaffInfo();
  const nowIso = new Date().toISOString();
  const firebaseUrl = getFirebaseBaseUrl();
  const db = await openSchoolDB();

  // Check duplicate records when not in edit mode
  const existingMap = {};
  await Promise.all(
    entries.map(
      (entry) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(['attendance'], 'readonly');
          const req = tx.objectStore('attendance').get(entry.srNo);
          req.onsuccess = (e) => {
            existingMap[entry.srNo] = e.target.result || null;
            resolve();
          };
          req.onerror = (e) => reject(e.target.error);
        })
    )
  );

  if (!isEditMode) {
    const hasDuplicate = entries.some((entry) => {
      const rec = existingMap[entry.srNo];
      const existingDay = rec?.Presenty?.Presenty?.[year]?.[monthShort]?.[day];
      return Boolean(normalizeStatus(existingDay));
    });
    if (hasDuplicate) {
      throw new Error(
        `Attendance already exists for ${classValue}${divisionValue ? ` - ${divisionValue}` : ''} on ${dateStr}. Use Edit Attendance to update.`
      );
    }
  }

  // Sync to Firebase REST if configured
  if (firebaseUrl && udiseNumber) {
    await Promise.all(
      entries.map(async (entry) => {
        const payload = {
          present: entry.status,
          remark: (entry.remark || '').trim(),
          className: classValue,
          division: divisionValue || '',
          updatedAt: nowIso,
          updatedBy: staff.name,
        };
        const res = await fetch(
          `${firebaseUrl}/schoolRegister/${udiseNumber}/Attendance/${entry.srNo}/Presenty/${year}/${monthShort}/${day}.json`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );
        if (!res.ok) {
          throw new Error(`Failed to sync attendance for student ${entry.srNo}`);
        }
      })
    );
  }

  // Save to IndexedDB & record change history
  const historyChanges = [];
  const writeTx = db.transaction(['attendance'], 'readwrite');
  const writeStore = writeTx.objectStore('attendance');

  for (const entry of entries) {
    const existing = existingMap[entry.srNo];
    const prevDay = existing?.Presenty?.Presenty?.[year]?.[monthShort]?.[day];
    const prevStatus = normalizeStatus(prevDay);
    const prevRemark = prevDay?.remark || '';

    const presenty = existing?.Presenty ? { ...existing.Presenty } : {};
    if (!presenty.Presenty) presenty.Presenty = {};
    if (!presenty.Presenty[year]) presenty.Presenty[year] = {};
    if (!presenty.Presenty[year][monthShort]) presenty.Presenty[year][monthShort] = {};

    const nextPayload = {
      present: entry.status,
      remark: (entry.remark || '').trim(),
      className: classValue,
      division: divisionValue || '',
      updatedAt: nowIso,
      updatedBy: staff.name,
    };

    presenty.Presenty[year][monthShort][day] = nextPayload;
    const attendanceDoc = { srNo: entry.srNo, Presenty: presenty };
    writeStore.put(attendanceDoc);
    if (udiseNumber) {
      syncAttendanceRecordToFirestore(udiseNumber, attendanceDoc);
    }

    if (isEditMode && (prevStatus !== entry.status || prevRemark !== nextPayload.remark)) {
      const studentObj = students.find((s) => s.srNo === entry.srNo);
      historyChanges.push({
        id: `${dateStr}_${entry.srNo}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date: dateStr,
        srNo: entry.srNo,
        rollNo: studentObj?.rollNo || '',
        studentName: studentObj ? formatStudentName(studentObj) : entry.srNo,
        className: classValue,
        division: divisionValue || '',
        previousStatus: prevStatus || 'none',
        newStatus: entry.status,
        previousRemark: prevRemark,
        newRemark: nextPayload.remark,
        reason: editReason || 'Attendance correction',
        changedBy: staff.name,
        changedByRole: staff.role,
        changedAt: nowIso,
      });
    }
  }

  await new Promise((resolve, reject) => {
    writeTx.oncomplete = () => resolve();
    writeTx.onerror = (e) => reject(e.target.error);
  });

  if (historyChanges.length > 0) {
    await appendAttendanceHistory(historyChanges, udiseNumber);
  }
}

export async function deleteAttendanceForDate({ udiseNumber, students, dateStr }) {
  const { year, monthShort, day } = getDateParts(dateStr);
  const firebaseUrl = getFirebaseBaseUrl();

  if (firebaseUrl && udiseNumber) {
    await Promise.all(
      students.map((student) =>
        fetch(
          `${firebaseUrl}/schoolRegister/${udiseNumber}/Attendance/${student.srNo}/Presenty/${year}/${monthShort}/${day}.json`,
          { method: 'DELETE' }
        )
      )
    );
  }

  const db = await openSchoolDB();
  const existingRecords = await Promise.all(
    students.map(
      (student) =>
        new Promise((resolve) => {
          const tx = db.transaction(['attendance'], 'readonly');
          const req = tx.objectStore('attendance').get(student.srNo);
          req.onsuccess = (e) => resolve(e.target.result || null);
          req.onerror = () => resolve(null);
        })
    )
  );

  const tx = db.transaction(['attendance'], 'readwrite');
  const store = tx.objectStore('attendance');
  existingRecords.forEach((rec) => {
    if (rec?.Presenty?.Presenty?.[year]?.[monthShort]?.[day]) {
      delete rec.Presenty.Presenty[year][monthShort][day];
      store.put(rec);
    }
  });

  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

// ---------------- AttendanceMetadataDB (holidays, settings, history, warningLetters) ----------------

export function openMetadataDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('AttendanceMetadataDB', 2);
    request.onerror = (e) => reject(e.target.error);
    request.onsuccess = (e) => resolve(e.target.result);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('holidays')) {
        db.createObjectStore('holidays', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('warningLetters')) {
        db.createObjectStore('warningLetters', { keyPath: 'id' });
      }
    };
  });
}

export async function getAttendanceSettings(udiseNumber) {
  const defaultSettings = {
    key: 'config',
    warningPercentage: 75,
    excludeSundays: true,
    excludeWeekends: false,
  };

  try {
    const normalizeCfg = (raw) => {
      const parsed = Number(raw?.warningPercentage);
      const validThreshold = !Number.isNaN(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 75;
      return { ...defaultSettings, ...raw, warningPercentage: validThreshold, key: 'config' };
    };

    const firebaseUrl = getFirebaseBaseUrl();
    if (firebaseUrl && udiseNumber) {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceSettings.json`);
      if (res.ok) {
        const remote = await res.json();
        if (remote) {
          return normalizeCfg(remote);
        }
      }
    }

    const db = await openMetadataDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(['settings'], 'readonly');
      const req = tx.objectStore('settings').get('config');
      req.onsuccess = (e) => resolve(e.target.result ? normalizeCfg(e.target.result) : defaultSettings);
      req.onerror = () => resolve(defaultSettings);
    });
  } catch {
    return defaultSettings;
  }
}

export async function saveAttendanceSettings(settings, udiseNumber) {
  const warningNum = Number(settings.warningPercentage);
  if (Number.isNaN(warningNum) || warningNum < 1 || warningNum > 100) {
    throw new Error('Warning percentage must be between 1 and 100.');
  }
  const clean = {
    key: 'config',
    warningPercentage: warningNum,
    excludeSundays: Boolean(settings.excludeSundays),
    excludeWeekends: Boolean(settings.excludeWeekends),
    updatedAt: new Date().toISOString(),
  };

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceSettings.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(clean),
    });
  }

  const db = await openMetadataDB();
  const tx = db.transaction(['settings'], 'readwrite');
  tx.objectStore('settings').put(clean);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
  return clean;
}

export async function getHolidays(udiseNumber) {
  try {
    const firebaseUrl = getFirebaseBaseUrl();
    if (firebaseUrl && udiseNumber) {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceHolidays.json`);
      if (res.ok) {
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
          return Object.values(remote).sort((a, b) => a.date.localeCompare(b.date));
        }
      }
    }

    const db = await openMetadataDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(['holidays'], 'readonly');
      const req = tx.objectStore('holidays').getAll();
      req.onsuccess = (e) => resolve((e.target.result || []).sort((a, b) => a.date.localeCompare(b.date)));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveHoliday({ date, reason }, udiseNumber) {
  if (!date) throw new Error('Holiday date is required.');
  const payload = { date, reason: (reason || 'Holiday').trim(), createdAt: new Date().toISOString() };

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceHolidays/${date}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  const db = await openMetadataDB();
  const tx = db.transaction(['holidays'], 'readwrite');
  tx.objectStore('holidays').put(payload);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
  return payload;
}

export async function removeHoliday(date, udiseNumber) {
  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceHolidays/${date}.json`, {
      method: 'DELETE',
    });
  }
  const db = await openMetadataDB();
  const tx = db.transaction(['holidays'], 'readwrite');
  tx.objectStore('holidays').delete(date);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

export async function isHolidayDate(dateStr, udiseNumber) {
  const [settings, holidays] = await Promise.all([
    getAttendanceSettings(udiseNumber),
    getHolidays(udiseNumber),
  ]);
  const found = holidays.find((h) => h.date === dateStr);
  if (found) return { isHoliday: true, reason: found.reason || 'Configured Holiday' };

  const { dateObj } = getDateParts(dateStr);
  const dayOfWeek = dateObj.getDay();
  if (settings.excludeWeekends && (dayOfWeek === 0 || dayOfWeek === 6)) {
    return { isHoliday: true, reason: dayOfWeek === 0 ? 'Sunday' : 'Saturday (Non-working)' };
  }
  if (settings.excludeSundays && dayOfWeek === 0) {
    return { isHoliday: true, reason: 'Sunday' };
  }
  return { isHoliday: false, reason: '' };
}

export async function appendAttendanceHistory(entries, udiseNumber) {
  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await Promise.all(
      entries.map((item) =>
        fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceHistory/${item.id}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        })
      )
    );
  }

  const db = await openMetadataDB();
  const tx = db.transaction(['history'], 'readwrite');
  const store = tx.objectStore('history');
  entries.forEach((item) => store.put(item));
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

export async function getAttendanceHistory(udiseNumber) {
  try {
    const firebaseUrl = getFirebaseBaseUrl();
    if (firebaseUrl && udiseNumber) {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceHistory.json`);
      if (res.ok) {
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
          return Object.values(remote).sort((a, b) => (b.changedAt || '').localeCompare(a.changedAt || ''));
        }
      }
    }

    const db = await openMetadataDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(['history'], 'readonly');
      const req = tx.objectStore('history').getAll();
      req.onsuccess = (e) =>
        resolve((e.target.result || []).sort((a, b) => (b.changedAt || '').localeCompare(a.changedAt || '')));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function getMonthWorkingDays(monthStr, udiseNumber) {
  const [year, monthNum] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const [settings, holidays] = await Promise.all([
    getAttendanceSettings(udiseNumber),
    getHolidays(udiseNumber),
  ]);
  const holidayMap = new Map(holidays.map((h) => [h.date, h.reason]));

  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const paddedMonth = String(monthNum).padStart(2, '0');
    const paddedDay = String(d).padStart(2, '0');
    const dateStr = `${year}-${paddedMonth}-${paddedDay}`;
    const dateObj = new Date(year, monthNum - 1, d);
    const dow = dateObj.getDay();

    let isNonWorking = false;
    let nonWorkingReason = '';

    if (holidayMap.has(dateStr)) {
      isNonWorking = true;
      nonWorkingReason = holidayMap.get(dateStr) || 'Holiday';
    } else if (settings.excludeWeekends && (dow === 0 || dow === 6)) {
      isNonWorking = true;
      nonWorkingReason = dow === 0 ? 'Sunday' : 'Saturday';
    } else if (settings.excludeSundays && dow === 0) {
      isNonWorking = true;
      nonWorkingReason = 'Sunday';
    }

    days.push({
      day: d,
      dateStr,
      dayOfWeek: dow,
      isNonWorking,
      nonWorkingReason,
    });
  }
  return { days, settings };
}

export function getAcademicYearOptions(students = []) {
  const years = new Set(['2024-2025', '2025-2026', '2026-2027']);
  students.forEach((s) => {
    if (s.educationalYear) years.add(s.educationalYear);
    if (s.year) years.add(s.year);
  });
  return Array.from(years).sort();
}

export function computeStudentMonthlyStats(student, attendanceRecords, monthDays, monthStr) {
  const [yearNum, monthNum] = monthStr.split('-').map(Number);
  const monthShort = new Date(yearNum, monthNum - 1, 1).toLocaleString('en-US', { month: 'short' });
  const attRec = attendanceRecords.find(
    (r) =>
      String(r.srNo) === String(student.srNo) ||
      (student.serialNo !== undefined && String(r.srNo) === String(student.serialNo))
  );

  const yearBlock = attRec?.Presenty?.Presenty?.[yearNum] || attRec?.Presenty?.Presenty?.[String(yearNum)] || {};
  const monthData = yearBlock[monthShort] || yearBlock[String(monthNum)] || yearBlock[String(monthNum).padStart(2, '0')] || {};

  let present = 0;
  let absent = 0;
  let late = 0;
  let halfDay = 0;
  let leave = 0;
  let weighted = 0;
  let markedDays = 0;

  const workingDaysList = monthDays.filter((d) => !d.isNonWorking);
  const rows = monthDays.map((d) => {
    if (d.isNonWorking) {
      return { ...d, status: 'holiday', remark: d.nonWorkingReason };
    }
    const entry = monthData[d.day] ?? monthData[String(d.day).padStart(2, '0')];
    const st = normalizeStatus(entry);
    if (st) {
      markedDays += 1;
      weighted += getAttendanceWeight(st);
      if (st === 'present') present += 1;
      else if (st === 'absent') absent += 1;
      else if (st === 'late') late += 1;
      else if (st === 'half_day') halfDay += 1;
      else if (st === 'leave') leave += 1;
    }
    return { ...d, status: st, remark: entry?.remark || '' };
  });

  const presentDays = Number((present + late + halfDay * 0.5).toFixed(1));
  const percentage = markedDays > 0 ? Number(((weighted / markedDays) * 100).toFixed(1)) : null;

  return {
    workingDays: workingDaysList.length,
    markedDays,
    present,
    presentDays,
    absent,
    late,
    halfDay,
    leave,
    percentage,
    rows,
  };
}

