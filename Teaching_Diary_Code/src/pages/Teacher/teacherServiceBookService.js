import {
  getCurrentStaffInfo,
  getFirebaseBaseUrl,
} from '../Attendance/attendanceService';
import {
  formatSchoolAddress,
  getSchoolInfo as fetchWarningSchoolInfo,
} from '../Attendance/warningLetterService';

const DEFAULT_FIREBASE_URL = 'https://digischoolweb-default-rtdb.firebaseio.com';
const TSB_DB_NAME = 'DigitalSchoolTeacherServiceBookDB';
const TSB_STORE = 'teacherServiceBooks';

export const TEACHER_BOOK_SECTIONS = [
  { key: 'basicInfo', title: 'Teacher Basic Information', marathi: 'शिक्षक मूलभूत माहिती' },
  { key: 'qualification', title: 'Educational Qualification', marathi: 'शैक्षणिक पात्रता' },
  { key: 'appointment', title: 'Appointment Details', marathi: 'नेमणूक तपशील' },
  { key: 'serviceRecord', title: 'Service Record', marathi: 'सेवा नोंद' },
  { key: 'leaveRecord', title: 'Leave Record', marathi: 'रजा नोंद' },
  { key: 'training', title: 'Training & Certificates', marathi: 'प्रशिक्षण व प्रमाणपत्रे' },
  { key: 'documents', title: 'Document Management', marathi: 'कागदपत्रे व्यवस्थापन' },
  { key: 'promotionTransfer', title: 'Promotion & Transfer Record', marathi: 'पदोन्नती व बदली नोंद' },
  { key: 'reports', title: 'Teacher Reports', marathi: 'शिक्षक अहवाल' },
];

export { formatSchoolAddress, getCurrentStaffInfo };

export function safeKey(value) {
  return encodeURIComponent(String(value || '').trim());
}

export function getDatabaseUrl() {
  return (getFirebaseBaseUrl() || DEFAULT_FIREBASE_URL).replace(/\/$/, '');
}

export function getCurrentAcademicYear() {
  const now = new Date();
  const start = now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${start}-${start + 1}`;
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
          address: '',
          taluka: '',
          jilha: '',
          pincode: '',
          udiseNumber,
          ...remote,
        };
      }
    } catch {
      // fall through
    }
  }
  return fetchWarningSchoolInfo(udiseNumber);
}

function openServiceBookDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(TSB_DB_NAME, 1);
    req.onerror = () => reject(req.error || new Error('Unable to open Teacher Service Book DB'));
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(TSB_STORE)) {
        db.createObjectStore(TSB_STORE, { keyPath: 'storageKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

async function readLocalServiceBooks(udiseNumber) {
  try {
    const db = await openServiceBookDB();
    if (!db) return {};
    return await new Promise((resolve) => {
      const tx = db.transaction([TSB_STORE], 'readonly');
      const req = tx.objectStore(TSB_STORE).getAll();
      req.onsuccess = () => {
        db.close();
        const map = {};
        (req.result || []).forEach((item) => {
          if (!udiseNumber || String(item.udiseNumber) === String(udiseNumber)) {
            map[String(item.teacherId)] = item;
          }
        });
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    });
  } catch (err) {
    console.warn('Could not read local service book cache:', err);
    return {};
  }
}

async function writeLocalServiceBook(udiseNumber, record) {
  try {
    const db = await openServiceBookDB();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction([TSB_STORE], 'readwrite');
      tx.objectStore(TSB_STORE).put({
        ...record,
        udiseNumber,
        storageKey: `${udiseNumber}::${record.teacherId}`,
      });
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
    console.warn('Could not cache service book locally:', err);
  }
}

function normalizeDateToIso(raw = '') {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const ddmmyyyy = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  }
  return str;
}

export function normalizeTeacherRecord(raw = {}, key = '') {
  const personal = raw.Personaldetails || {};
  const details = raw.TeacherDetails || {};
  const bank = raw.BankDetails || {};
  const teacherId = String(raw.Mobno || raw.mobile || raw.teacherId || key || '').trim();
  return {
    teacherId: teacherId || String(key),
    name: String(raw.Name || raw.name || raw.teacherName || '').trim() || `Teacher ${key}`,
    mobile: String(raw.Mobno || raw.mobile || key || '').trim(),
    email: String(raw.Email || raw.email || '').trim(),
    photo: raw.Image || raw.photo || '',
    employeeType: raw.Employeetype || raw.employeeType || details.position || 'Teacher',
    designation: details.position || raw.designation || raw.Employeetype || 'Assistant Teacher',
    department: raw.department || 'Academic',
    schoolCode: details.schoolid || raw.schoolCode || '',
    personal: {
      dob: normalizeDateToIso(personal.DOB || raw.dob || ''),
      gender: personal.Gender || raw.gender || '',
      bloodGroup: personal.BloodGroup || raw.bloodGroup || '',
      maritalStatus: personal.MaritalStatus || raw.maritalStatus || '',
      guardianName: personal.GuardianName || raw.guardianName || '',
      address: personal.Address || raw.address || '',
      emergencyContactName: personal.EmergencyContactName || '',
      emergencyContactMobile: personal.EmergencyContactMobile || '',
    },
    details: {
      education: details.education || '',
      eligibility: details.eligibility || '',
      appointment: details.appointment || '',
      manyata: details.manyata || '',
      payscale: details.payscale || '',
      basicsalary: details.basicsalary || '',
      retiredate: normalizeDateToIso(details.retiredate || ''),
      aadharnumber: details.aadharnumber || '',
      pancardnumber: details.pancardnumber || '',
    },
    bank: {
      bankName: bank.BankName || bank.bankName || '',
      accountNumber: bank.Accno || bank.accountNumber || '',
      ifsc: bank.IFSC || bank.ifsc || '',
    },
    raw,
  };
}

const STAFF_STORAGE_PREFIX = 'staffData_';

export function resolveUdiseNumber(udiseNumber) {
  const direct = String(udiseNumber || '').trim();
  if (direct && direct !== 'null' && direct !== 'undefined') return direct;
  try {
    const stored = String(localStorage.getItem('udiseNumber') || '').trim();
    if (stored && stored !== 'null' && stored !== 'undefined') return stored;
  } catch {
    // ignore storage errors
  }
  return 'default';
}

function readSingleStaffMap(storageKey) {
  try {
    const raw = localStorage.getItem(`${STAFF_STORAGE_PREFIX}${storageKey}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function readLocalStaffMap(udiseNumber) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  if (effectiveUdise === 'default') {
    return readSingleStaffMap('default');
  }
  return {
    ...readSingleStaffMap('default'),
    ...readSingleStaffMap(effectiveUdise),
  };
}

export function writeLocalStaffMember(udiseNumber, id, employeeData) {
  const cleanId = String(id || '').trim();
  if (!cleanId || !employeeData) return;
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  try {
    const existing = readSingleStaffMap(effectiveUdise);
    existing[cleanId] = {
      ...(existing[cleanId] || {}),
      ...employeeData,
    };
    localStorage.setItem(`${STAFF_STORAGE_PREFIX}${effectiveUdise}`, JSON.stringify(existing));
  } catch (err) {
    console.warn('Could not store local staff record:', err);
  }
}

export function removeLocalStaffMember(udiseNumber, id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return;
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  try {
    const existing = readSingleStaffMap(effectiveUdise);
    if (cleanId in existing) {
      delete existing[cleanId];
      localStorage.setItem(`${STAFF_STORAGE_PREFIX}${effectiveUdise}`, JSON.stringify(existing));
    }
    if (effectiveUdise !== 'default') {
      const defaultMap = readSingleStaffMap('default');
      if (cleanId in defaultMap) {
        delete defaultMap[cleanId];
        localStorage.setItem(`${STAFF_STORAGE_PREFIX}default`, JSON.stringify(defaultMap));
      }
    }
  } catch (err) {
    console.warn('Could not delete local staff record:', err);
  }
}

export async function loadTeachers(udiseNumber) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  const byId = new Map();

  // 1. Load staff saved locally (e.g., from Add Staff / Demo mode)
  const localStaff = readLocalStaffMap(effectiveUdise);
  Object.entries(localStaff).forEach(([key, value]) => {
    if (!value || typeof value !== 'object') return;
    const normalized = normalizeTeacherRecord(value, key);
    byId.set(normalized.teacherId, normalized);
  });

  // 2. Load staff from AttendanceData/${udiseNumber}/AttData
  if (effectiveUdise !== 'default') {
    try {
      const attData = await databaseRequest(`AttendanceData/${safeKey(effectiveUdise)}/AttData`);
      if (attData && typeof attData === 'object') {
        Object.entries(attData).forEach(([key, value]) => {
          if (!value || typeof value !== 'object') return;
          const normalized = normalizeTeacherRecord(value, key);
          byId.set(normalized.teacherId, normalized);
        });
      }
    } catch (err) {
      console.warn('Unable to load AttData teachers:', err);
    }
  }

  // 3. Include teachers from saved local & remote Teacher Service Books
  try {
    const books = await loadTeacherServiceBooks(effectiveUdise);
    if (books && typeof books === 'object') {
      Object.entries(books).forEach(([key, book]) => {
        if (!book || typeof book !== 'object') return;
        const id = String(book.teacherId || key);
        if (!byId.has(id)) {
          byId.set(
            id,
            normalizeTeacherRecord(
              {
                teacherId: id,
                Name: book.basicInfo?.fullName || book.teacherName || `Teacher ${id}`,
                Mobno: book.basicInfo?.mobile || id,
                Email: book.basicInfo?.email || '',
                Employeetype: book.appointment?.designation || 'Teacher',
                TeacherDetails: {
                  position: book.appointment?.designation || '',
                  schoolid: book.basicInfo?.employeeCode || '',
                },
              },
              id
            )
          );
        }
      });
    }
  } catch {
    // ignore
  }

  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function loadTeacherServiceBooks(udiseNumber) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  const localMap = await readLocalServiceBooks(effectiveUdise);
  if (effectiveUdise === 'default') return localMap;
  try {
    const remote = await databaseRequest(
      `schoolRegister/${safeKey(udiseNumber)}/teacherServiceBooks`
    );
    if (remote && typeof remote === 'object') {
      const merged = { ...localMap };
      Object.entries(remote).forEach(([key, rec]) => {
        if (rec && typeof rec === 'object') {
          merged[String(rec.teacherId || key)] = rec;
        }
      });
      return merged;
    }
  } catch (err) {
    console.warn('Could not load remote teacher service books:', err);
  }
  return localMap;
}

export function createInitialServiceBook(teacher = {}) {
  return {
    teacherId: String(teacher.teacherId || ''),
    teacherName: teacher.name || '',
    status: 'draft',
    completedSections: [],
    basicInfo: {
      fullName: teacher.name || '',
      employeeCode: teacher.schoolCode || teacher.teacherId || '',
      mobile: teacher.mobile || '',
      email: teacher.email || '',
      dob: teacher.personal?.dob || '',
      gender: teacher.personal?.gender || '',
      bloodGroup: teacher.personal?.bloodGroup || '',
      maritalStatus: teacher.personal?.maritalStatus || '',
      guardianName: teacher.personal?.guardianName || '',
      category: '',
      aadharNumber: teacher.details?.aadharnumber || '',
      panNumber: teacher.details?.pancardnumber || '',
      address: teacher.personal?.address || '',
      emergencyContactName: teacher.personal?.emergencyContactName || '',
      emergencyContactMobile: teacher.personal?.emergencyContactMobile || '',
      bankName: teacher.bank?.bankName || '',
      accountNumber: teacher.bank?.accountNumber || '',
      ifscCode: teacher.bank?.ifsc || '',
    },
    qualification: {
      highestQualification: teacher.details?.education || '',
      professionalEligibility: teacher.details?.eligibility || '',
      teachingSubjects: '',
      mediumOfInstruction: '',
      entries: [],
    },
    appointment: {
      designation: teacher.designation || '',
      appointmentType: teacher.details?.appointment || '',
      joiningDate: '',
      approvalNumber: teacher.details?.manyata || '',
      approvalDate: '',
      appointmentOrderNo: '',
      departmentOrSection: teacher.department || 'Primary / Secondary',
      retirementDate: teacher.details?.retiredate || '',
      reportingOfficer: 'Principal / Headmaster',
      probationRemarks: '',
    },
    serviceRecord: {
      payScale: teacher.details?.payscale || '',
      basicPay: teacher.details?.basicsalary || '',
      incrementMonth: 'July',
      gpfOrDcpsNo: '',
      serviceBookNo: '',
      entries: [],
    },
    leaveRecord: {
      casualLeaveTotal: '12',
      casualLeaveUsed: '0',
      medicalLeaveBalance: '10',
      earnedLeaveBalance: '0',
      entries: [],
    },
    training: {
      totalHours: '',
      entries: [],
    },
    documents: {
      appointmentOrderVerified: false,
      qualificationCertificatesVerified: false,
      identityProofVerified: false,
      medicalFitnessVerified: false,
      entries: [],
    },
    promotionTransfer: {
      entries: [],
    },
    reports: {
      academicYear: getCurrentAcademicYear(),
      annualRating: 'Very Good',
      attendanceSummary: '',
      coCurricularContribution: '',
      headmasterRemarks: '',
      serviceVerificationNote: '',
      preparedBy: getCurrentStaffInfo().name || 'Administrator',
    },
    updatedAt: '',
    createdAt: '',
  };
}

export function hydrateServiceBookWithTeacher(storedBook, teacher) {
  const base = createInitialServiceBook(teacher);
  if (!storedBook) return base;
  return {
    ...base,
    ...storedBook,
    basicInfo: { ...base.basicInfo, ...(storedBook.basicInfo || {}) },
    qualification: {
      ...base.qualification,
      ...(storedBook.qualification || {}),
      entries: Array.isArray(storedBook.qualification?.entries)
        ? storedBook.qualification.entries
        : [],
    },
    appointment: { ...base.appointment, ...(storedBook.appointment || {}) },
    serviceRecord: {
      ...base.serviceRecord,
      ...(storedBook.serviceRecord || {}),
      entries: Array.isArray(storedBook.serviceRecord?.entries)
        ? storedBook.serviceRecord.entries
        : [],
    },
    leaveRecord: {
      ...base.leaveRecord,
      ...(storedBook.leaveRecord || {}),
      entries: Array.isArray(storedBook.leaveRecord?.entries)
        ? storedBook.leaveRecord.entries
        : [],
    },
    training: {
      ...base.training,
      ...(storedBook.training || {}),
      entries: Array.isArray(storedBook.training?.entries) ? storedBook.training.entries : [],
    },
    documents: {
      ...base.documents,
      ...(storedBook.documents || {}),
      entries: Array.isArray(storedBook.documents?.entries) ? storedBook.documents.entries : [],
    },
    promotionTransfer: {
      ...base.promotionTransfer,
      ...(storedBook.promotionTransfer || {}),
      entries: Array.isArray(storedBook.promotionTransfer?.entries)
        ? storedBook.promotionTransfer.entries
        : [],
    },
    reports: { ...base.reports, ...(storedBook.reports || {}) },
  };
}

export function isTeacherBookSectionComplete(index, book) {
  if (!book) return false;
  switch (index) {
    case 0:
      return Boolean(book.basicInfo?.fullName?.trim() && book.basicInfo?.mobile?.trim());
    case 1:
      return Boolean(
        book.qualification?.highestQualification?.trim() ||
          (book.qualification?.entries || []).length > 0
      );
    case 2:
      return Boolean(
        book.appointment?.designation?.trim() &&
          (book.appointment?.appointmentType?.trim() || book.appointment?.joiningDate?.trim())
      );
    case 3:
      return Boolean(
        book.serviceRecord?.payScale?.trim() ||
          book.serviceRecord?.basicPay?.trim() ||
          (book.serviceRecord?.entries || []).length > 0
      );
    case 4:
      return Boolean(
        book.leaveRecord?.casualLeaveTotal?.trim() ||
          (book.leaveRecord?.entries || []).length > 0
      );
    case 5:
      return (book.training?.entries || []).length > 0 || Boolean(book.training?.totalHours?.trim());
    case 6:
      return (
        (book.documents?.entries || []).length > 0 ||
        Boolean(
          book.documents?.appointmentOrderVerified ||
            book.documents?.qualificationCertificatesVerified ||
            book.documents?.identityProofVerified
        )
      );
    case 7:
      return Boolean(
        (book.promotionTransfer?.entries || []).length > 0 ||
          (book.completedSections || []).includes(7)
      );
    case 8:
      return Boolean(
        book.reports?.headmasterRemarks?.trim() || book.reports?.serviceVerificationNote?.trim()
      );
    default:
      return false;
  }
}

export async function saveTeacherServiceBook(udiseNumber, record) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  if (!record?.teacherId) throw new Error('Teacher ID is required.');
  const now = new Date().toISOString();
  const payload = {
    ...record,
    teacherId: String(record.teacherId),
    teacherName: record.basicInfo?.fullName || record.teacherName || '',
    updatedAt: now,
    createdAt: record.createdAt || now,
  };
  if (effectiveUdise !== 'default') {
    try {
      await databaseRequest(
        `schoolRegister/${safeKey(effectiveUdise)}/teacherServiceBooks/${safeKey(payload.teacherId)}`,
        'PUT',
        payload
      );
    } catch (err) {
      if (getFirebaseBaseUrl()) throw err;
      console.warn('Remote service book save skipped in offline/demo mode:', err);
    }
  }
  await writeLocalServiceBook(effectiveUdise, payload);
  return payload;
}

export async function createStaffProfileIfMissing(udiseNumber, staffInput) {
  const effectiveUdise = resolveUdiseNumber(udiseNumber);
  const mobile = String(staffInput.mobile || '').trim();
  const name = String(staffInput.name || '').trim();
  if (!name || !mobile) throw new Error('Teacher Name and Mobile Number are required.');

  const employeePayload = {
    Name: name,
    Mobno: mobile,
    Email: String(staffInput.email || '').trim(),
    Employeetype: String(staffInput.designation || 'Teacher').trim(),
    TeacherDetails: {
      position: String(staffInput.designation || 'Assistant Teacher').trim(),
      schoolid: String(staffInput.employeeCode || mobile).trim(),
    },
  };

  writeLocalStaffMember(effectiveUdise, mobile, employeePayload);
  if (effectiveUdise !== 'default') {
    try {
      await databaseRequest(
        `AttendanceData/${safeKey(effectiveUdise)}/AttData/${safeKey(mobile)}`,
        'PATCH',
        employeePayload
      );
    } catch (err) {
      if (getFirebaseBaseUrl()) throw err;
      console.warn('Remote AttData sync skipped in offline/demo mode:', err);
    }
  }
  return normalizeTeacherRecord(employeePayload, mobile);
}
