// Warning Letter templates (English, Hindi, Marathi), school info loader,
// duplicate prevention, audit log, and WhatsApp helper for the Attendance Module.

import {
  openSchoolDB,
  openMetadataDB,
  getFirebaseBaseUrl,
  getCurrentStaffInfo,
  isAuthorizedStaff,
  formatStudentName,
} from './attendanceService';

export async function getSchoolInfo(udiseNumber) {
  const fallback = {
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
    udiseNumber: udiseNumber || '',
  };

  try {
    const firebaseUrl = getFirebaseBaseUrl();
    if (firebaseUrl && udiseNumber) {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/schoolData.json`);
      if (res.ok) {
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
          return { ...fallback, ...remote };
        }
      }
    }

    const db = await openSchoolDB();
    if (db.objectStoreNames.contains('schoolData')) {
      const localSchool = await new Promise((resolve) => {
        const tx = db.transaction(['schoolData'], 'readonly');
        const store = tx.objectStore('schoolData');
        const req = udiseNumber ? store.get(udiseNumber) : store.getAll();
        req.onsuccess = (e) => {
          const res = e.target.result;
          if (Array.isArray(res)) resolve(res[0] || null);
          else resolve(res || null);
        };
        req.onerror = () => resolve(null);
      });
      if (localSchool) {
        return { ...fallback, ...localSchool };
      }
    }
  } catch (err) {
    console.error('Error loading school info:', err);
  }

  return fallback;
}

export function formatSchoolAddress(school) {
  if (school.address) return school.address;
  return [school.taluka, school.jilha, school.pincode].filter(Boolean).join(', ');
}

export function getParentContacts(student) {
  const candidates = [
    { label: 'Father Mobile', raw: student.fMobile },
    { label: 'Mother Mobile', raw: student.mMobile },
    { label: 'Registered Mobile', raw: student.mobileNo },
  ];
  const seen = new Set();
  const list = [];
  candidates.forEach((c) => {
    const digits = String(c.raw || '').replace(/\D/g, '');
    if (digits && !seen.has(digits)) {
      seen.add(digits);
      list.push({ label: c.label, number: String(c.raw).trim(), digits });
    }
  });
  return list;
}

export function validateWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) {
    return { valid: false, error: 'Parent mobile number is missing.', formatted: '' };
  }
  if (digits.length === 10) {
    return { valid: true, error: '', formatted: `91${digits}` };
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return { valid: true, error: '', formatted: digits };
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return { valid: true, error: '', formatted: digits };
  }
  return {
    valid: false,
    error: 'Invalid mobile number. Please enter a valid 10-digit WhatsApp number.',
    formatted: '',
  };
}

export function getParentDisplayName(student) {
  if (student.stdFather || student.stdSurname) {
    return `${student.stdFather || ''} ${student.stdSurname || ''}`.replace(/\s+/g, ' ').trim();
  }
  return 'Parent / Guardian';
}

export function getLetterContent(language, data) {
  const {
    studentName,
    parentName,
    className,
    division,
    rollNo,
    monthLabel,
    workingDays,
    presentDays,
    absentDays,
    percentage,
    requiredPercentage,
    schoolName,
  } = data;

  const classDiv = `${className}${division ? ` - ${division}` : ''}`;

  if (language === 'Marathi') {
    return {
      title: 'कमी उपस्थितीबाबत चेतावणी पत्र',
      subject: `विषय: विद्यार्थ्याची कमी शाळा उपस्थितीबाबत सूचना (${monthLabel})`,
      salutation: `प्रति, ${parentName} (पालक / अभिभावक),`,
      body: [
        `आपला/आपली पाल्य ${studentName} (इयत्ता: ${classDiv}, हजेरी क्र.: ${rollNo || '-'}) याची ${monthLabel} महिन्यातील शाळा उपस्थिती ${percentage}% इतकी आहे, जी शाळेच्या आवश्यक ${requiredPercentage}% उपस्थितीपेक्षा कमी आहे.`,
        `एकूण कामकाजाचे दिवस ${workingDays} पैकी विद्यार्थी ${presentDays} दिवस उपस्थित व ${absentDays} दिवस अनुपस्थित होता/होती.`,
        `कृपया आपल्या पाल्याची शाळेत नियमित उपस्थिती राहील याची दक्षता घ्यावी, जेणेकरून शैक्षणिक नुकसान होणार नाही. नियमित अनुपस्थिती राहिल्यास पुढील शैक्षणिक नियमांनुसार कार्यवाही करण्यात येईल.`,
      ],
      closing: 'आपला विश्वासू,',
      principalTitle: 'मुख्याध्यापक',
      stampLabel: 'शाळेचा शिक्का',
      signatureLabel: 'मुख्याध्यापकांची स्वाक्षरी',
      schoolLabel: schoolName,
      labels: {
        letterNo: 'पत्र क्र.',
        date: 'दिनांक',
        academicYear: 'शैक्षणिक वर्ष',
        month: 'महिना',
        studentName: 'विद्यार्थ्याचे नाव',
        parentName: 'पालकाचे नाव',
        classDiv: 'इयत्ता व तुकडी',
        rollNo: 'हजेरी क्रमांक',
        workingDays: 'एकूण कामकाजाचे दिवस',
        presentDays: 'उपस्थित दिवस',
        absentDays: 'अनुपस्थित दिवस',
        attendancePct: 'उपस्थिती टक्केवारी',
        requiredPct: 'आवश्यक उपस्थिती',
      },
    };
  }

  if (language === 'Hindi') {
    return {
      title: 'कम उपस्थिति चेतावनी पत्र',
      subject: `विषय: छात्र की कम विद्यालय उपस्थिति के संबंध में सूचना (${monthLabel})`,
      salutation: `सेवा में, ${parentName} (अभिभावक),`,
      body: [
        `आपको सूचित किया जाता है कि आपका/आपकी पाल्य ${studentName} (कक्षा: ${classDiv}, अनुक्रमांक: ${rollNo || '-'}) की ${monthLabel} माह में विद्यालय उपस्थिति ${percentage}% है, जो विद्यालय द्वारा निर्धारित न्यूनतम ${requiredPercentage}% उपस्थिति से कम है।`,
        `कुल ${workingDays} कार्यदिवसों में से छात्र ${presentDays} दिन उपस्थित और ${absentDays} दिन अनुपस्थित रहा/रही।`,
        `अतः आपसे अनुरोध है कि अपने बच्चे की विद्यालय में नियमित उपस्थिति सुनिश्चित करें ताकि उसकी पढ़ाई प्रभावित न हो। लगातार कम उपस्थिति रहने पर विद्यालय के नियमों के अनुसार आवश्यक कार्यवाही की जाएगी।`,
      ],
      closing: 'भवदीय,',
      principalTitle: 'प्रधानाचार्य',
      stampLabel: 'विद्यालय की मुहर',
      signatureLabel: 'प्रधानाचार्य के हस्ताक्षर',
      schoolLabel: schoolName,
      labels: {
        letterNo: 'पत्र संख्या',
        date: 'दिनांक',
        academicYear: 'शैक्षणिक वर्ष',
        month: 'माह',
        studentName: 'छात्र का नाम',
        parentName: 'अभिभावक का नाम',
        classDiv: 'कक्षा एवं वर्ग',
        rollNo: 'अनुक्रमांक',
        workingDays: 'कुल कार्यदिवस',
        presentDays: 'उपस्थित दिवस',
        absentDays: 'अनुपस्थित दिवस',
        attendancePct: 'उपस्थिति प्रतिशत',
        requiredPct: 'आवश्यक उपस्थिति',
      },
    };
  }

  return {
    title: 'ATTENDANCE WARNING LETTER',
    subject: `Subject: Official Notice Regarding Low Attendance (${monthLabel})`,
    salutation: `Dear ${parentName},`,
    body: [
      `This is to formally inform you that your ward ${studentName}, studying in Class ${classDiv} (Roll No: ${rollNo || '-'}), currently has an attendance of ${percentage}% for ${monthLabel}, which is below the school's minimum required attendance percentage of ${requiredPercentage}%.`,
      `Out of ${workingDays} total working days, the student was present for ${presentDays} day(s) and absent for ${absentDays} day(s).`,
      `Regular attendance is essential for academic progress. We kindly request you to ensure your child attends school regularly with immediate effect. Continued low attendance may lead to academic restrictions as per school policy.`,
    ],
    closing: 'Sincerely,',
    principalTitle: 'Principal',
    stampLabel: 'School Stamp',
    signatureLabel: "Principal's Signature",
    schoolLabel: schoolName,
    labels: {
      letterNo: 'Letter No',
      date: 'Date',
      academicYear: 'Academic Year',
      month: 'Attendance Month',
      studentName: 'Student Name',
      parentName: 'Parent / Guardian',
      classDiv: 'Class & Division',
      rollNo: 'Roll Number',
      workingDays: 'Total Working Days',
      presentDays: 'Present Days',
      absentDays: 'Absent Days',
      attendancePct: 'Attendance Percentage',
      requiredPct: 'Required Percentage',
    },
  };
}

export function buildWhatsAppMessage(language, data) {
  const { studentName, className, division, percentage, requiredPercentage, schoolName } = data;
  const divPart = division ? ` ${division}` : '';

  if (language === 'Marathi') {
    return (
      `प्रिय पालक/अभिभावक,\n\n` +
      `आपल्या पाल्यास कळविण्यात येते की आपला पाल्य ${studentName}, इयत्ता ${className}${divPart}, याची शाळेतील उपस्थिती ${percentage}% आहे, जी शाळेच्या आवश्यक ${requiredPercentage}% उपस्थितीपेक्षा कमी आहे.\n\n` +
      `कृपया आपल्या पाल्याची शाळेत नियमित उपस्थिती राहील याची खात्री करावी.\n\n` +
      `अधिकृत उपस्थिती चेतावणी पत्र सोबत पाठविले/जोडले आहे.\n\n` +
      `कळावे,\n${schoolName}\nमुख्याध्यापक`
    );
  }

  if (language === 'Hindi') {
    return (
      `प्रिय अभिभावक,\n\n` +
      `आपको सूचित किया जाता है कि आपका बच्चा ${studentName}, कक्षा ${className}${divPart}, की उपस्थिति ${percentage}% है, जो विद्यालय की आवश्यक ${requiredPercentage}% उपस्थिति से कम है।\n\n` +
      `कृपया अपने बच्चे की विद्यालय में नियमित उपस्थिति सुनिश्चित करें।\n\n` +
      `आधिकारिक उपस्थिति चेतावनी पत्र संलग्न/साझा किया गया है।\n\n` +
      `भवदीय,\n${schoolName}\nप्रधानाचार्य`
    );
  }

  return (
    `Dear Parent/Guardian,\n\n` +
    `This is to inform you that your child ${studentName}, studying in Class ${className}${divPart}, has attendance of ${percentage}%, which is below the school's required attendance percentage of ${requiredPercentage}%.\n\n` +
    `We kindly request you to ensure your child's regular attendance at school.\n\n` +
    `Please find the official attendance warning letter attached/shared.\n\n` +
    `Regards,\n${schoolName}\nPrincipal`
  );
}

// ---------------- Warning Letter Persistence & Audit Log ----------------

export async function getWarningLetters(udiseNumber) {
  try {
    const firebaseUrl = getFirebaseBaseUrl();
    if (firebaseUrl && udiseNumber) {
      const res = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceWarningLetters.json`);
      if (res.ok) {
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
          return Object.values(remote).sort((a, b) => (b.generatedAt || '').localeCompare(a.generatedAt || ''));
        }
      }
    }

    const db = await openMetadataDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(['warningLetters'], 'readonly');
      const req = tx.objectStore('warningLetters').getAll();
      req.onsuccess = (e) =>
        resolve((e.target.result || []).sort((a, b) => (b.generatedAt || '').localeCompare(a.generatedAt || '')));
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    console.error('Error loading warning letters:', err);
    return [];
  }
}

export async function saveWarningLetterRecord(letterRecord, udiseNumber, { allowRegenerate = false } = {}) {
  const existing = await getWarningLetters(udiseNumber);
  const duplicate = existing.find(
    (item) =>
      String(item.srNo) === String(letterRecord.srNo) &&
      item.reportingPeriod === letterRecord.reportingPeriod
  );

  if (duplicate && !allowRegenerate) {
    throw new Error(
      `A warning letter already exists for ${letterRecord.studentName} (${letterRecord.reportingPeriod}). Authorized staff must confirm regeneration.`
    );
  }

  if (duplicate && allowRegenerate && !isAuthorizedStaff()) {
    throw new Error('Only authorized staff can regenerate an existing warning letter.');
  }

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    const res = await fetch(
      `${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceWarningLetters/${letterRecord.id}.json`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(letterRecord),
      }
    );
    if (!res.ok) {
      throw new Error('Failed to save warning letter record to server.');
    }
  }

  const db = await openMetadataDB();
  const tx = db.transaction(['warningLetters'], 'readwrite');
  tx.objectStore('warningLetters').put(letterRecord);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });

  return letterRecord;
}

export async function updateWarningLetterDelivery(letterId, deliveryUpdate, udiseNumber) {
  const letters = await getWarningLetters(udiseNumber);
  const existing = letters.find((l) => l.id === letterId);
  if (!existing) {
    throw new Error('Warning letter record not found.');
  }

  const staff = getCurrentStaffInfo();
  const updatedLogs = [
    ...(existing.deliveryLogs || []),
    {
      status: deliveryUpdate.status,
      method: deliveryUpdate.method,
      phone: deliveryUpdate.phone || '',
      note: deliveryUpdate.note || '',
      actor: staff.name,
      timestamp: new Date().toISOString(),
    },
  ];

  const updated = {
    ...existing,
    deliveryStatus: deliveryUpdate.status,
    lastSentPhone: deliveryUpdate.phone || existing.lastSentPhone || '',
    lastAttemptAt: new Date().toISOString(),
    deliveryLogs: updatedLogs,
  };

  const firebaseUrl = getFirebaseBaseUrl();
  if (firebaseUrl && udiseNumber) {
    await fetch(
      `${firebaseUrl}/schoolRegister/${udiseNumber}/AttendanceWarningLetters/${letterId}.json`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }
    );
  }

  const db = await openMetadataDB();
  const tx = db.transaction(['warningLetters'], 'readwrite');
  tx.objectStore('warningLetters').put(updated);
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });

  return updated;
}

export function createLetterObject({
  student,
  schoolInfo,
  academicYear,
  month,
  requiredPercentage,
  language,
  existingCount = 0,
}) {
  const staff = getCurrentStaffInfo();
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const reportingPeriod = `${academicYear || 'All'}|${month}`;
  const seq = String(existingCount + 1).padStart(3, '0');
  const letterNumber = `WL-${month.replace('-', '')}-${student.rollNo || student.srNo}-${seq}`;

  return {
    id: `wl_${student.srNo}_${month}_${Date.now()}`,
    letterNumber,
    letterDate: dateStr,
    generatedAt: now.toISOString(),
    generatedBy: staff.name,
    generatedByRole: staff.role,
    srNo: student.srNo,
    rollNo: student.rollNo || '-',
    studentName: student.name || formatStudentName(student),
    parentName: getParentDisplayName(student),
    parentContacts: getParentContacts(student),
    className: student.className || student.currentClass || '-',
    division: student.division || '',
    academicYear: academicYear || 'All',
    month,
    reportingPeriod,
    workingDays: student.workingDays,
    presentDays: student.presentDays,
    absentDays: student.absent,
    lateDays: student.late || 0,
    halfDays: student.halfDay || 0,
    leaveDays: student.leave || 0,
    percentage: student.percentage,
    requiredPercentage: Number(requiredPercentage),
    language,
    schoolInfo: {
      schoolName: schoolInfo.schoolName,
      schoolLogo: schoolInfo.schoolLogo,
      signature: schoolInfo.signature,
      address: formatSchoolAddress(schoolInfo),
      mobileNumber: schoolInfo.mobileNumber,
      telephoneNumber: schoolInfo.telephoneNumber,
      email: schoolInfo.email,
      principalName: schoolInfo.principalName || 'Principal',
    },
    deliveryStatus: 'Pending',
    deliveryLogs: [
      {
        status: 'Pending',
        method: 'Generated',
        note: `Letter generated in ${language}`,
        actor: staff.name,
        timestamp: now.toISOString(),
      },
    ],
  };
}
