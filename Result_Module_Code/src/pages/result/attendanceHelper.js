export const EMPTY_ATTENDANCE = {
  Present: {},
  Absent: {},
  Leave: {},
  Working: {},
};

const FIRST_SEMESTER_MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SECOND_SEMESTER_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
const ALL_MONTHS = [...FIRST_SEMESTER_MONTHS, ...SECOND_SEMESTER_MONTHS];
export const TOTAL_ATTENDANCE_MONTHS = [
  'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov',
  'Dec', 'Jan', 'Feb', 'Mar', 'Apr',
];

export const getAttendanceMonthDisplayValue = (attendance, type, month) => {
  if (type === 'Working' || type === 'Present') {
    const presentVal = Number(attendance?.Present?.[month] || 0);
    const absentVal = Number(attendance?.Absent?.[month] || 0);
    const workingVal =
      attendance?.Working?.[month] !== undefined
        ? Number(attendance.Working[month] || 0)
        : presentVal + absentVal;

    if (workingVal <= 0) return '';
    return type === 'Present' ? presentVal : workingVal;
  }

  const val = attendance?.[type]?.[month];
  if (type === 'Leave' && val < 0) return '';
  return val || '';
};

export const getAttendanceTotalDisplayValue = (attendance, type) => {
  let sum = 0;
  let hasAny = false;
  TOTAL_ATTENDANCE_MONTHS.forEach((month) => {
    const val = getAttendanceMonthDisplayValue(attendance, type, month);
    if (val !== '' && val !== '-') {
      const num = Number(val);
      if (!isNaN(num)) {
        sum += num;
        hasAny = true;
      }
    }
  });
  return hasAny ? sum : '';
};

const createEmptyAttendance = () => ({
  Present: {},
  Absent: {},
  Leave: {},
  Working: {},
});

const summarizePresentyMap = (presentyRoot, academicYear) => {
  const [startYear, endYear = startYear] = String(academicYear).split('-');
  const summary = createEmptyAttendance();
  const byYear = presentyRoot?.Presenty || presentyRoot || {};

  ALL_MONTHS.forEach((month) => {
    const yearForMonth = FIRST_SEMESTER_MONTHS.includes(month) ? startYear : endYear;
    const monthData = byYear?.[yearForMonth]?.[month] || {};

    let presentCount = 0;
    let absentCount = 0;
    let leaveCount = 0;

    Object.keys(monthData).forEach((day) => {
      const entry = monthData[day];
      const status =
        entry && typeof entry === 'object'
          ? entry.present ?? entry.status
          : entry;

      if (status === 'present' || status === true) {
        presentCount += 1;
      } else if (status === 'absent' || status === false) {
        absentCount += 1;
      } else if (status === null || status === undefined) {
        leaveCount += 1;
      }
    });

    summary.Present[month] = presentCount;
    summary.Absent[month] = absentCount;
    summary.Leave[month] = leaveCount - 1;
    summary.Working[month] = presentCount + absentCount;
  });

  return summary;
};

const readAttendanceFromIndexedDB = (dbName, srNo) =>
  new Promise((resolve) => {
    try {
      const request = indexedDB.open(dbName);

      request.onerror = () => resolve(null);

      request.onsuccess = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('attendance')) {
          db.close();
          resolve(null);
          return;
        }

        try {
          const tx = db.transaction('attendance', 'readonly');
          const store = tx.objectStore('attendance');
          const keysReq = store.getAllKeys();

          keysReq.onerror = () => {
            db.close();
            resolve(null);
          };

          keysReq.onsuccess = (e) => {
            const keys = e.target.result || [];
            const matchingKey = keys.find(
              (k) => String(k).trim() === String(srNo).trim()
            );

            if (matchingKey === undefined) {
              db.close();
              resolve(null);
              return;
            }

            const getReq = store.get(matchingKey);
            getReq.onerror = () => {
              db.close();
              resolve(null);
            };
            getReq.onsuccess = (ev) => {
              const record = ev.target.result || null;
              db.close();
              resolve(record);
            };
          };
        } catch {
          db.close();
          resolve(null);
        }
      };
    } catch {
      resolve(null);
    }
  });

export const fetchStudentAttendanceSummary = async ({
  student,
  academicYear,
  udiseNumber,
} = {}) => {
  if (!student || !academicYear) {
    return createEmptyAttendance();
  }

  const srNo =
    student.srNo ??
    student.serialNo ??
    student.registerNo ??
    student.studentId;

  if (srNo === undefined || srNo === null || String(srNo).trim() === '') {
    return createEmptyAttendance();
  }

  try {
    const record = await readAttendanceFromIndexedDB('SchoolManagementDB', srNo);
    if (record) {
      return summarizePresentyMap(record.Presenty || record, academicYear);
    }

    const baseUrl = process.env.REACT_APP_FIREBASE_DATABASE_URL;
    if (baseUrl && udiseNumber) {
      const response = await fetch(
        `${baseUrl}/schoolRegister/${udiseNumber}/Attendance/${srNo}/Presenty.json`
      );
      if (response.ok) {
        const data = await response.json();
        if (data) {
          return summarizePresentyMap(data, academicYear);
        }
      }
    }
  } catch (error) {
    console.warn('Attendance fetch failed:', error);
  }

  return createEmptyAttendance();
};
