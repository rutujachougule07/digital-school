// Shared Fee Management database, validation, installment, late fine,
// bulk assignment, year-copy, and reporting helpers.
// Preserves SchoolManagementDB (v1) and syncs with Firebase REST when configured.

const DEFAULT_CLASSES = [
  'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
  'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X',
];

export function getFirebaseBaseUrl() {
  return process.env.REACT_APP_FIREBASE_DATABASE_URL || '';
}

export function getFeeClassDivData() {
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
          divisionList[cls] = Object.keys(value).filter((d) => value[d]);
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

export function getBaseFeetypeName(feetype = '') {
  const idx = String(feetype).lastIndexOf('-');
  return idx !== -1 ? String(feetype).substring(0, idx) : String(feetype);
}

export function formatStudentFullName(student = {}) {
  return `${student.stdName || ''} ${student.stdFather || ''} ${student.stdSurname || ''}`
    .replace(/\s+/g, ' ')
    .trim();
}

export function openFeeDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('FeeManagementDB');
    req.onerror = (e) => reject(e.target.error || 'Error opening FeeManagementDB');
    req.onsuccess = (e) => {
      const db = e.target.result;
      const missingStores = ['feeTypes', 'studentFeeAssignments', 'feePayments']
        .filter((store) => !db.objectStoreNames.contains(store));

      if (missingStores.length === 0) {
        resolve(db);
        return;
      }

      const upgradeVersion = db.version + 1;
      db.close();
      const upgradeReq = indexedDB.open('FeeManagementDB', upgradeVersion);
      upgradeReq.onerror = (event) => reject(event.target.error || 'Error upgrading FeeManagementDB');
      upgradeReq.onupgradeneeded = (event) => {
        const upgradeDb = event.target.result;
        if (!upgradeDb.objectStoreNames.contains('feeTypes')) {
          upgradeDb.createObjectStore('feeTypes', { keyPath: 'key' });
        }
        if (!upgradeDb.objectStoreNames.contains('studentFeeAssignments')) {
          upgradeDb.createObjectStore('studentFeeAssignments', { keyPath: 'key' });
        }
        if (!upgradeDb.objectStoreNames.contains('feePayments')) {
          upgradeDb.createObjectStore('feePayments', { keyPath: 'key' });
        }
      };
      upgradeReq.onsuccess = (event) => resolve(event.target.result);
    };
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('feeTypes')) {
        db.createObjectStore('feeTypes', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('studentFeeAssignments')) {
        db.createObjectStore('studentFeeAssignments', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('feePayments')) {
        db.createObjectStore('feePayments', { keyPath: 'key' });
      }
    };
  });
}

export function openSchoolManagementDB() {
  const requiredStores = {
    studentData: { keyPath: 'id' },
    schoolData: { keyPath: 'udiseNumber' },
    defaultSettings: { keyPath: 'id' },
    kirdWithFeeattach: { keyPath: 'id' },
    studentFee: { keyPath: 'serialNo' },
    fees: { keyPath: 'id' },
    hostel: { keyPath: 'id' },
    pendingFees: { keyPath: 'id' },
    busStudents: { keyPath: 'id' },
    IdFees: { keyPath: 'id' },
  };
  const createMissingStores = (db) => {
    Object.entries(requiredStores).forEach(([name, options]) => {
      if (!db.objectStoreNames.contains(name)) {
        db.createObjectStore(name, options);
      }
    });
  };

  return new Promise((resolve, reject) => {
    const req = indexedDB.open('SchoolManagementDB');
    req.onerror = (e) => reject(e.target.error || 'Error opening SchoolManagementDB');
    req.onsuccess = (e) => {
      const db = e.target.result;
      const missingStores = Object.keys(requiredStores)
        .filter((store) => !db.objectStoreNames.contains(store));

      if (missingStores.length === 0) {
        resolve(db);
        return;
      }

      const upgradeVersion = db.version + 1;
      db.close();
      const upgradeReq = indexedDB.open('SchoolManagementDB', upgradeVersion);
      upgradeReq.onerror = (event) => reject(event.target.error || 'Error upgrading SchoolManagementDB');
      upgradeReq.onupgradeneeded = (event) => createMissingStores(event.target.result);
      upgradeReq.onsuccess = (event) => resolve(event.target.result);
    };
    req.onupgradeneeded = (e) => createMissingStores(e.target.result);
  });
}

export async function fetchAllActiveStudents(udiseNumber, { includeInactive = false } = {}) {
  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    try {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/studentData.json`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          return Object.entries(data)
            .filter(([, val]) => val !== null && (includeInactive || val.isActive !== false || val.isActive === undefined))
            .map(([regKey, val]) => ({
              registerNo: val.registerNo || regKey,
              serialNo: val.serialNo || (val.id ? String(val.id).split('-').pop() : regKey),
              ...val,
            }));
        }
      }
    } catch (err) {
      console.warn('Firebase student fetch failed, falling back to IndexedDB:', err);
    }
  }

  const db = await openSchoolManagementDB();
  return new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains('studentData')) {
      resolve([]);
      return;
    }
    const tx = db.transaction(['studentData'], 'readonly');
    const req = tx.objectStore('studentData').getAll();
    req.onsuccess = (e) => {
      const list = (e.target.result || [])
        .filter((s) => s && (includeInactive || s.isActive === true || s.isActive === undefined))
        .map((s) => ({
          ...s,
          serialNo: s.serialNo || (s.id ? String(s.id).split('-').pop() : String(s.registerNo || '')),
        }));
      resolve(list);
    };
    req.onerror = (e) => reject(e.target.error);
  });
}

// ---------------- Calculations: Installments & Late Fine ----------------

export function getInstallmentBreakdown(totalAmount, installmentsCount = 1) {
  const total = Math.max(0, Number(totalAmount) || 0);
  const count = [1, 2, 3, 4].includes(Number(installmentsCount)) ? Number(installmentsCount) : 1;
  if (count === 1) return [Number(total.toFixed(2))];

  const perInstallment = Math.floor((total / count) * 100) / 100;
  const result = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    if (i === count - 1) {
      result.push(Number((total - sum).toFixed(2)));
    } else {
      result.push(perInstallment);
      sum += perInstallment;
    }
  }
  return result;
}

export function calculateLateFine({ dueDate, lateFine = 0, lateFinePerDay = 0, pendingAmount = 0 }, asOfDateStr) {
  if (!dueDate || Number(pendingAmount) <= 0) return 0;
  const checkDate = asOfDateStr || new Date().toISOString().split('T')[0];
  if (checkDate <= dueDate) return 0;

  const dueMs = new Date(`${dueDate}T00:00:00`).getTime();
  const curMs = new Date(`${checkDate}T00:00:00`).getTime();
  const daysLate = Math.max(0, Math.floor((curMs - dueMs) / (1000 * 60 * 60 * 24)));
  if (daysLate <= 0) return 0;

  const fixed = Math.max(0, Number(lateFine) || 0);
  const perDay = Math.max(0, Number(lateFinePerDay) || 0);
  return Number((fixed + daysLate * perDay).toFixed(2));
}

// ---------------- Fee Types CRUD (with Due Date, Installments, Fine, Active) ----------------

export async function getFeeTypesForYear(finYear, udiseNumber) {
  if (!finYear) return [];
  const firebaseUrl = getFirebaseBaseUrl();
  const db = await openFeeDB();

  if (firebaseUrl && udiseNumber) {
    try {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/fees/${finYear}.json`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          const list = Object.keys(data)
            .filter((k) => data[k] !== null)
            .map((key) => ({
              key: `${finYear}__${key}`,
              finYear,
              feetype: key,
              amount: data[key].amount ?? '',
              classType: data[key].classType || 'All',
              schoolBus: Boolean(data[key].schoolBus),
              dueDate: data[key].dueDate || '',
              installments: Number(data[key].installments) || 1,
              lateFine: Number(data[key].lateFine) || 0,
              lateFinePerDay: Number(data[key].lateFinePerDay) || 0,
              active: data[key].active !== undefined ? Boolean(data[key].active) : true,
            }));

          const tx = db.transaction(['feeTypes'], 'readwrite');
          const store = tx.objectStore('feeTypes');
          list.forEach((item) => store.put(item));
          return list;
        }
      }
    } catch (err) {
      console.warn('Firebase feeTypes fetch failed, reading from FeeManagementDB:', err);
    }
  }

  return new Promise((resolve) => {
    const tx = db.transaction(['feeTypes'], 'readonly');
    const req = tx.objectStore('feeTypes').getAll();
    req.onsuccess = (e) => {
      const all = (e.target.result || []).filter((f) => f.finYear === finYear);
      resolve(all);
    };
    req.onerror = () => resolve([]);
  });
}

export async function saveFeeTypeRecord(finYear, feeObj, udiseNumber, { oldFeetype = null } = {}) {
  if (!finYear) throw new Error('Financial Year is required.');
  if (!feeObj.feetype) throw new Error('Fee Type is required.');
  if (!feeObj.schoolBus && (feeObj.amount === '' || Number(feeObj.amount) <= 0)) {
    throw new Error('Please enter a valid positive fee amount.');
  }

  const record = {
    key: `${finYear}__${feeObj.feetype}`,
    finYear,
    feetype: feeObj.feetype,
    amount: feeObj.schoolBus ? '' : String(feeObj.amount),
    classType: feeObj.schoolBus ? 'All' : feeObj.classType,
    schoolBus: Boolean(feeObj.schoolBus),
    dueDate: feeObj.dueDate || '',
    installments: [1, 2, 3, 4].includes(Number(feeObj.installments)) ? Number(feeObj.installments) : 1,
    lateFine: Math.max(0, Number(feeObj.lateFine) || 0),
    lateFinePerDay: Math.max(0, Number(feeObj.lateFinePerDay) || 0),
    active: feeObj.active !== undefined ? Boolean(feeObj.active) : true,
    updatedAt: new Date().toISOString(),
  };

  const existingList = await getFeeTypesForYear(finYear, udiseNumber);
  if (!oldFeetype && existingList.some((f) => f.feetype === record.feetype)) {
    throw new Error(`Fee type "${getBaseFeetypeName(record.feetype)}" already exists for ${record.classType} in ${finYear}.`);
  }

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    if (oldFeetype && oldFeetype !== record.feetype) {
      await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/fees/${finYear}/${oldFeetype}.json`, {
        method: 'DELETE',
      });
    }
    const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/fees/${finYear}/${record.feetype}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    if (!res.ok) throw new Error('Failed to save fee type to server.');
  }

  const db = await openFeeDB();
  const tx = db.transaction(['feeTypes'], 'readwrite');
  const store = tx.objectStore('feeTypes');
  if (oldFeetype && oldFeetype !== record.feetype) {
    store.delete(`${finYear}__${oldFeetype}`);
  }
  store.put(record);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });

  return record;
}

export async function deleteFeeTypeRecord(finYear, feetype, udiseNumber) {
  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/fees/${finYear}/${feetype}.json`, {
      method: 'DELETE',
    });
  }
  const db = await openFeeDB();
  const tx = db.transaction(['feeTypes'], 'readwrite');
  tx.objectStore('feeTypes').delete(`${finYear}__${feetype}`);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

export async function copyFeeTypesFromPreviousYear(sourceYear, targetYear, udiseNumber) {
  if (!sourceYear || !targetYear) throw new Error('Select both source and target financial years.');
  if (sourceYear === targetYear) throw new Error('Source and target financial years cannot be the same.');

  const [sourceFees, targetFees] = await Promise.all([
    getFeeTypesForYear(sourceYear, udiseNumber),
    getFeeTypesForYear(targetYear, udiseNumber),
  ]);

  if (sourceFees.length === 0) {
    throw new Error(`No fee structures found in ${sourceYear} to copy.`);
  }

  const existingNames = new Set(targetFees.map((f) => f.feetype));
  let copied = 0;
  let skipped = 0;

  for (const src of sourceFees) {
    if (existingNames.has(src.feetype)) {
      skipped += 1;
      continue;
    }
    await saveFeeTypeRecord(
      targetYear,
      {
        feetype: src.feetype,
        amount: src.amount,
        classType: src.classType,
        schoolBus: src.schoolBus,
        dueDate: src.dueDate || '',
        installments: src.installments || 1,
        lateFine: src.lateFine || 0,
        lateFinePerDay: src.lateFinePerDay || 0,
        active: src.active !== undefined ? src.active : true,
      },
      udiseNumber
    );
    copied += 1;
  }

  return { copied, skipped };
}

// ---------------- Student Fee Assignments (Prevent Duplicate Assignments) ----------------

export async function getStudentFeeAssignments(finYear, udiseNumber) {
  const firebaseUrl = getFirebaseBaseUrl();
  const db = await openFeeDB();

  if (firebaseUrl && udiseNumber) {
    try {
      const url = finYear
        ? `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFeeAssignments/${finYear}.json`
        : `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFeeAssignments.json`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          const items = [];
          if (finYear) {
            Object.values(data).forEach((perStudent) => {
              if (perStudent && typeof perStudent === 'object') {
                Object.values(perStudent).forEach((rec) => rec && items.push(rec));
              }
            });
          } else {
            Object.values(data).forEach((perYear) => {
              if (perYear && typeof perYear === 'object') {
                Object.values(perYear).forEach((perStudent) => {
                  if (perStudent && typeof perStudent === 'object') {
                    Object.values(perStudent).forEach((rec) => rec && items.push(rec));
                  }
                });
              }
            });
          }
          const tx = db.transaction(['studentFeeAssignments'], 'readwrite');
          const store = tx.objectStore('studentFeeAssignments');
          items.forEach((it) => it.key && store.put(it));
          return items;
        }
      }
    } catch (err) {
      console.warn('Firebase assignment fetch failed, reading from FeeManagementDB:', err);
    }
  }

  return new Promise((resolve) => {
    const tx = db.transaction(['studentFeeAssignments'], 'readonly');
    const req = tx.objectStore('studentFeeAssignments').getAll();
    req.onsuccess = (e) => {
      const all = e.target.result || [];
      resolve(finYear ? all.filter((a) => a.finYear === finYear) : all);
    };
    req.onerror = () => resolve([]);
  });
}

export async function bulkAssignFeeToStudents({ finYear, feeTypeObj, students, udiseNumber }) {
  if (!finYear) throw new Error('Financial Year is required.');
  if (!feeTypeObj) throw new Error('Please select a fee type to assign.');
  if (feeTypeObj.active === false) {
    throw new Error(`Cannot assign "${getBaseFeetypeName(feeTypeObj.feetype)}" because it is Inactive.`);
  }
  if (!students || students.length === 0) {
    throw new Error('Please select at least one student.');
  }
  if (
    feeTypeObj.classType &&
    feeTypeObj.classType !== 'All' &&
    students.some((student) => student.currentClass !== feeTypeObj.classType)
  ) {
    throw new Error(`This fee type is configured for ${feeTypeObj.classType} only.`);
  }

  const feeAmount = Number(feeTypeObj.amount) || 0;
  if (feeAmount <= 0) {
    throw new Error('Selected fee type must have an amount greater than 0.');
  }

  const existing = await getStudentFeeAssignments(finYear, udiseNumber);
  const existingKeys = new Set(existing.map((a) => a.key));
  const firebaseUrl = getFirebaseBaseUrl();
  const db = await openFeeDB();

  let assignedCount = 0;
  let duplicateCount = 0;
  const toSave = [];

  for (const st of students) {
    const serialNo = String(st.serialNo || st.srNo || st.registerNo || '');
    if (!serialNo) continue;
    const key = `${finYear}__${serialNo}__${feeTypeObj.feetype}`;
    if (existingKeys.has(key)) {
      duplicateCount += 1;
      continue;
    }

    const record = {
      key,
      finYear,
      serialNo,
      registerNo: st.registerNo || serialNo,
      studentName: formatStudentFullName(st),
      currentClass: st.currentClass || '',
      division: st.division || '',
      feetype: feeTypeObj.feetype,
      baseFeetype: getBaseFeetypeName(feeTypeObj.feetype),
      amount: feeAmount,
      dueDate: feeTypeObj.dueDate || '',
      installments: Number(feeTypeObj.installments) || 1,
      lateFine: Number(feeTypeObj.lateFine) || 0,
      lateFinePerDay: Number(feeTypeObj.lateFinePerDay) || 0,
      paidAmount: 0,
      finePaid: 0,
      pendingAmount: feeAmount,
      installmentPaidCount: 0,
      status: 'Pending',
      assignedAt: new Date().toISOString(),
    };

    toSave.push(record);
    existingKeys.add(key);
    assignedCount += 1;
  }

  if (firebaseUrl && udiseNumber && toSave.length > 0) {
    const responses = await Promise.all(
      toSave.map((rec) =>
        fetch(
          `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFeeAssignments/${finYear}/${rec.serialNo}/${rec.feetype}.json`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(rec),
          }
        )
      )
    );
    if (responses.some((response) => !response.ok)) {
      throw new Error('Failed to assign fees to one or more students on the server.');
    }
  }

  if (toSave.length > 0) {
    const tx = db.transaction(['studentFeeAssignments'], 'readwrite');
    const store = tx.objectStore('studentFeeAssignments');
    toSave.forEach((rec) => store.put(rec));
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  return { assignedCount, duplicateCount };
}

// ---------------- Fee Payments & Automatic Pending Updates ----------------

export async function getFeePayments(finYear, udiseNumber) {
  const firebaseUrl = getFirebaseBaseUrl();
  const db = await openFeeDB();

  const localPayments = await new Promise((resolve) => {
    const tx = db.transaction(['feePayments'], 'readonly');
    const req = tx.objectStore('feePayments').getAll();
    req.onsuccess = (e) => {
      const list = e.target.result || [];
      resolve(finYear ? list.filter((p) => p.finYear === finYear) : list);
    };
    req.onerror = () => resolve([]);
  });

  if (firebaseUrl && udiseNumber) {
    try {
      const url = finYear
        ? `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFee/${finYear}.json`
        : `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFee.json`;
      const res = await fetch(url);
      if (res.ok) {
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
          const remoteList = [];
          const processYearData = (yr, yrData) => {
            if (!yrData || typeof yrData !== 'object') return;
            Object.entries(yrData).forEach(([serialNo, invoices]) => {
              if (serialNo === 'lastInvoiceNo' || !invoices || typeof invoices !== 'object') return;
              const sortedInv = Object.keys(invoices).sort((a, b) => Number(a) - Number(b));
              const prevPaidByFee = {};
              sortedInv.forEach((invNo) => {
                const feesMap = invoices[invNo];
                if (!feesMap || typeof feesMap !== 'object') return;
                Object.entries(feesMap).forEach(([feetype, fd]) => {
                  if (!fd || typeof fd !== 'object') return;
                  const curBefore = Number(fd.beforePay) || 0;
                  const prevBefore = prevPaidByFee[feetype] || 0;
                  const paidHere = Number(fd.payAmount) > 0 ? Number(fd.payAmount) : Math.max(0, curBefore - prevBefore);
                  prevPaidByFee[feetype] = Math.max(prevBefore, curBefore);
                  if (paidHere > 0) {
                    remoteList.push({
                      key: `${yr}__${serialNo}__${invNo}__${feetype}`,
                      finYear: yr,
                      serialNo,
                      registerNo: fd.registerNo || serialNo,
                      studentName: fd.studentName || '',
                      currentClass: fd.class || fd.currentClass || '',
                      division: fd.division || '',
                      invoiceNo: invNo,
                      receiptNo: invNo,
                      feetype,
                      baseFeetype: getBaseFeetypeName(feetype),
                      assignedAmount: Number(fd.amount) || 0,
                      amountPaid: paidHere,
                      finePaid: Number(fd.finePaid) || 0,
                      totalPaid: Number((paidHere + (Number(fd.finePaid) || 0)).toFixed(2)),
                      installmentNo: fd.installmentNo || 1,
                      paymentDate: fd.date || '',
                    });
                  }
                });
              });
            });
          };

          if (finYear) processYearData(finYear, remote);
          else Object.entries(remote).forEach(([yr, yrData]) => processYearData(yr, yrData));

          if (remoteList.length > 0) {
            const tx = db.transaction(['feePayments'], 'readwrite');
            const store = tx.objectStore('feePayments');
            remoteList.forEach((p) => store.put(p));
            const paymentsByKey = new Map(localPayments.map((payment) => [payment.key, payment]));
            remoteList.forEach((payment) => paymentsByKey.set(payment.key, payment));
            return Array.from(paymentsByKey.values()).filter((payment) => !finYear || payment.finYear === finYear);
          }
        }
      }
    } catch (err) {
      console.warn('Firebase feePayments fetch failed, using local FeeManagementDB:', err);
    }
  }

  return localPayments;
}

export async function recordFeePayment({
  finYear,
  student,
  invoiceNo,
  paymentDate,
  rows,
  udiseNumber,
}) {
  if (!finYear) throw new Error('Financial Year is required.');
  if (!student) throw new Error('Student is required.');
  if (!paymentDate) throw new Error('Payment Date is required.');
  if (!rows || rows.length === 0) throw new Error('Enter a payment amount.');

  const serialNo = String(student.serialNo || student.srNo || student.registerNo);
  const existingPayments = await getFeePayments(finYear, udiseNumber);
  const nextInvoiceNo =
    invoiceNo ||
    String(
      existingPayments.reduce((max, p) => Math.max(max, Number(p.invoiceNo) || 0), 0) + 1
    );

  // Prevent duplicate payment for same student + invoiceNo + feetype
  const existingKeys = new Set(existingPayments.map((p) => p.key));
  const assignments = await getStudentFeeAssignments(finYear, udiseNumber);
  const assignmentMap = new Map(assignments.map((a) => [a.key, a]));

  const db = await openFeeDB();
  const paymentsToSave = [];
  const assignmentsToUpdate = [];

  for (const row of rows) {
    const payAmt = Number(row.payAmount) || 0;
    const fineAmt = Number(row.finePaid) || 0;
    if (payAmt <= 0 && fineAmt <= 0) continue;

    const pKey = `${finYear}__${serialNo}__${nextInvoiceNo}__${row.feetype}`;
    if (existingKeys.has(pKey)) {
      throw new Error(`Duplicate payment detected for Receipt #${nextInvoiceNo} (${getBaseFeetypeName(row.feetype)}).`);
    }

    const aKey = `${finYear}__${serialNo}__${row.feetype}`;
    const existingAssign = assignmentMap.get(aKey);
    const assignedAmt = existingAssign ? Number(existingAssign.amount) : Number(row.amount) || 0;
    const prevPaid = existingAssign ? Number(existingAssign.paidAmount) || 0 : Number(row.beforePay) || 0;
    const pendingBefore = Math.max(0, assignedAmt - prevPaid);

    if (payAmt > pendingBefore + 0.01) {
      throw new Error(
        `Payment amount (₹${payAmt}) exceeds pending amount (₹${pendingBefore}) for ${getBaseFeetypeName(row.feetype)}.`
      );
    }

    const newPaid = Number((prevPaid + payAmt).toFixed(2));
    const newPending = Math.max(0, Number((assignedAmt - newPaid).toFixed(2)));
    const newStatus = newPending === 0 ? 'Paid' : newPaid > 0 ? 'Partial' : 'Pending';

    const paymentRec = {
      key: pKey,
      finYear,
      serialNo,
      registerNo: student.registerNo || serialNo,
      studentName: formatStudentFullName(student),
      currentClass: student.currentClass || '',
      division: student.division || '',
      invoiceNo: nextInvoiceNo,
      receiptNo: nextInvoiceNo,
      feetype: row.feetype,
      baseFeetype: getBaseFeetypeName(row.feetype),
      assignedAmount: assignedAmt,
      amountPaid: payAmt,
      finePaid: fineAmt,
      totalPaid: Number((payAmt + fineAmt).toFixed(2)),
      installmentNo: (existingAssign?.installmentPaidCount || 0) + 1,
      paymentDate,
      createdAt: new Date().toISOString(),
    };
    paymentsToSave.push(paymentRec);

    const updatedAssign = {
      key: aKey,
      finYear,
      serialNo,
      registerNo: student.registerNo || serialNo,
      studentName: formatStudentFullName(student),
      currentClass: student.currentClass || '',
      division: student.division || '',
      feetype: row.feetype,
      baseFeetype: getBaseFeetypeName(row.feetype),
      amount: assignedAmt,
      dueDate: row.dueDate || existingAssign?.dueDate || '',
      installments: Number(row.installments || existingAssign?.installments) || 1,
      lateFine: Number(row.lateFine ?? existingAssign?.lateFine) || 0,
      lateFinePerDay: Number(row.lateFinePerDay ?? existingAssign?.lateFinePerDay) || 0,
      paidAmount: newPaid,
      finePaid: Number(((existingAssign?.finePaid || 0) + fineAmt).toFixed(2)),
      pendingAmount: newPending,
      installmentPaidCount: (existingAssign?.installmentPaidCount || 0) + 1,
      status: newStatus,
      assignedAt: existingAssign?.assignedAt || new Date().toISOString(),
      lastPaymentDate: paymentDate,
    };
    assignmentsToUpdate.push(updatedAssign);
  }

  if (paymentsToSave.length === 0) {
    throw new Error('Please enter a positive payment amount.');
  }

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await Promise.all(
      assignmentsToUpdate.map((rec) =>
        fetch(
          `${firebaseUrl}/schoolRegister/${udiseNumber}/studentFeeAssignments/${finYear}/${rec.serialNo}/${rec.feetype}.json`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(rec),
          }
        )
      )
    );
  }

  const tx = db.transaction(['feePayments', 'studentFeeAssignments'], 'readwrite');
  const payStore = tx.objectStore('feePayments');
  const assignStore = tx.objectStore('studentFeeAssignments');
  paymentsToSave.forEach((p) => payStore.put(p));
  assignmentsToUpdate.forEach((a) => assignStore.put(a));

  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });

  return { invoiceNo: nextInvoiceNo, payments: paymentsToSave, assignments: assignmentsToUpdate };
}

// ---------------- Consolidated Ledger Builder for Fee Reports ----------------

export async function buildFeeReportLedger({ finYear, udiseNumber, asOfDate }) {
  const [students, feeTypes, assignments, payments] = await Promise.all([
    fetchAllActiveStudents(udiseNumber, { includeInactive: true }),
    finYear ? getFeeTypesForYear(finYear, udiseNumber) : Promise.resolve([]),
    getStudentFeeAssignments(finYear, udiseNumber),
    getFeePayments(finYear, udiseNumber),
  ]);

  const checkDate = asOfDate || new Date().toISOString().split('T')[0];

  // Index payments by serialNo + feetype
  const paidByStudentFee = new Map();
  const finePaidByStudentFee = new Map();
  const lastDateByStudentFee = new Map();

  payments.forEach((p) => {
    const k = `${p.finYear}__${p.serialNo}__${p.feetype}`;
    paidByStudentFee.set(k, (paidByStudentFee.get(k) || 0) + (Number(p.amountPaid) || 0));
    finePaidByStudentFee.set(k, (finePaidByStudentFee.get(k) || 0) + (Number(p.finePaid) || 0));
    if (!lastDateByStudentFee.has(k) || p.paymentDate > lastDateByStudentFee.get(k)) {
      lastDateByStudentFee.set(k, p.paymentDate);
    }
  });

  // Merge explicit assignments + class-level active feeTypes if not yet explicitly assigned
  const assignByKey = new Map(assignments.map((a) => [a.key, a]));
  const assignmentsByStudent = new Map();
  assignments.forEach((assignment) => {
    const serialNo = String(assignment.serialNo);
    if (!assignmentsByStudent.has(serialNo)) assignmentsByStudent.set(serialNo, []);
    assignmentsByStudent.get(serialNo).push(assignment);
  });
  const paymentsByStudent = new Map();
  payments.forEach((payment) => {
    const serialNo = String(payment.serialNo);
    if (!paymentsByStudent.has(serialNo)) paymentsByStudent.set(serialNo, []);
    paymentsByStudent.get(serialNo).push(payment);
  });
  const studentsBySerial = new Map(
    students.map((student) => [String(student.serialNo || student.srNo || student.registerNo), student])
  );
  [...assignments, ...payments].forEach((record) => {
    const serialNo = String(record.serialNo || '');
    if (!serialNo || studentsBySerial.has(serialNo)) return;
    studentsBySerial.set(serialNo, {
      serialNo,
      registerNo: record.registerNo || serialNo,
      studentName: record.studentName || '',
      currentClass: record.currentClass || '',
      division: record.division || '',
      isActive: false,
    });
  });
  const reportStudents = Array.from(studentsBySerial.values());

  const studentRows = reportStudents.map((st) => {
    const serialNo = String(st.serialNo || st.srNo || st.registerNo);
    const matchingExplicit = assignmentsByStudent.get(serialNo) || [];

    // Also include active class-matching fee types if student has no explicit assignment for that fee
    const activeClassFees = st.isActive === false ? [] : feeTypes.filter(
      (f) =>
        f.active !== false &&
        !f.schoolBus &&
        Number(f.amount) > 0 &&
        (f.classType === 'All' || f.classType === st.currentClass)
    );

    const mergedItems = [...matchingExplicit];
    activeClassFees.forEach((f) => {
      const k = `${finYear}__${serialNo}__${f.feetype}`;
      if (!assignByKey.has(k)) {
        const paid = paidByStudentFee.get(k) || 0;
        const amt = Number(f.amount) || 0;
        mergedItems.push({
          key: k,
          finYear,
          serialNo,
          registerNo: st.registerNo || serialNo,
          studentName: formatStudentFullName(st),
          currentClass: st.currentClass || '',
          division: st.division || '',
          feetype: f.feetype,
          baseFeetype: getBaseFeetypeName(f.feetype),
          amount: amt,
          dueDate: f.dueDate || '',
          installments: Number(f.installments) || 1,
          lateFine: Number(f.lateFine) || 0,
          lateFinePerDay: Number(f.lateFinePerDay) || 0,
          paidAmount: paid,
          finePaid: finePaidByStudentFee.get(k) || 0,
          pendingAmount: Math.max(0, amt - paid),
          lastPaymentDate: lastDateByStudentFee.get(k) || '',
        });
      }
    });
    const studentPayments = paymentsByStudent.get(serialNo) || [];
    const knownFeeTypes = new Set(mergedItems.map((item) => item.feetype));
    studentPayments.forEach((payment) => {
      if (knownFeeTypes.has(payment.feetype)) return;
      knownFeeTypes.add(payment.feetype);
      const assignedAmount = Number(payment.assignedAmount) || Number(payment.amountPaid) || 0;
      mergedItems.push({
        key: `${finYear}__${serialNo}__${payment.feetype}`,
        finYear,
        serialNo,
        registerNo: payment.registerNo || st.registerNo || serialNo,
        studentName: payment.studentName || st.studentName || formatStudentFullName(st),
        currentClass: payment.currentClass || st.currentClass || '',
        division: payment.division || st.division || '',
        feetype: payment.feetype,
        baseFeetype: payment.baseFeetype || getBaseFeetypeName(payment.feetype),
        amount: Math.max(
          assignedAmount,
          ...studentPayments
            .filter((item) => item.feetype === payment.feetype)
            .map((item) => Number(item.assignedAmount) || 0)
        ),
        paidAmount: 0,
        finePaid: 0,
        dueDate: '',
        installments: 1,
        lateFine: 0,
        lateFinePerDay: 0,
      });
    });

    let totalAssigned = 0;
    let totalPaid = 0;
    let totalFineDue = 0;
    let totalFinePaid = 0;
    let hasOverdue = false;

    const feeItems = mergedItems.map((item) => {
      const k = item.key;
      const amt = Number(item.amount) || 0;
      const paid = Math.max(Number(item.paidAmount) || 0, paidByStudentFee.get(k) || 0);
      const pending = Math.max(0, Number((amt - paid).toFixed(2)));
      const finePaid = Math.max(Number(item.finePaid) || 0, finePaidByStudentFee.get(k) || 0);
      const fineDue = calculateLateFine(
        { dueDate: item.dueDate, lateFine: item.lateFine, lateFinePerDay: item.lateFinePerDay, pendingAmount: pending },
        checkDate
      );
      if (pending > 0 && item.dueDate && checkDate > item.dueDate) {
        hasOverdue = true;
      }

      totalAssigned += amt;
      totalPaid += paid;
      totalFineDue += fineDue;
      totalFinePaid += finePaid;

      return {
        ...item,
        amount: amt,
        paidAmount: paid,
        pendingAmount: pending,
        fineDue,
        finePaid,
      };
    });

    const totalPending = Math.max(0, Number((totalAssigned - totalPaid).toFixed(2)));
    return {
      serialNo,
      registerNo: st.registerNo || serialNo,
      studentName: formatStudentFullName(st) || st.studentName || studentPayments[0]?.studentName || '',
      currentClass: st.currentClass || '',
      division: st.division || '',
      mobile: st.fMobile || st.mobileNo || '-',
      totalAssigned: Number(totalAssigned.toFixed(2)),
      totalPaid: Number(totalPaid.toFixed(2)),
      totalPending,
      totalFineDue: Number(totalFineDue.toFixed(2)),
      totalFinePaid: Number(totalFinePaid.toFixed(2)),
      hasOverdue,
      feeItems,
      payments: studentPayments,
    };
  });

  return { students: studentRows, feeTypes, payments };
}
