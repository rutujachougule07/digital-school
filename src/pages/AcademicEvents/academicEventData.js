export const ACADEMIC_YEARS = ['2026-2027', '2025-2026', '2024-2025'];

export const EVENT_CATEGORIES = [
  'Academic Competition',
  'Science Exhibition',
  'Drawing Competition',
  'Elocution Competition',
  'Essay Writing Competition',
  'Quiz Competition',
  'Mathematics Competition',
  'Sports Competition',
  'Cultural Activities',
  'Annual Gathering',
  'Other',
];

export const EVENT_TYPES = [
  'Inter-Class',
  'Inter-House',
  'School Level',
  'Cluster / Zonal',
  'District Level',
];

export const EVENT_STATUSES = [
  'Upcoming',
  'Registration Open',
  'Ongoing',
  'Completed',
  'Cancelled',
];

export const RESULT_POSITIONS = [
  'Winner',
  'Runner-up',
  'Third Position',
  'Consolation Prize',
  'Special Award',
  'Participation Only',
];

export const CERTIFICATE_TYPES = [
  'Winner Certificate',
  'First Prize Certificate',
  'Second Prize Certificate',
  'Third Prize Certificate',
  'Participation Certificate',
  'Achievement Certificate',
  'Special Award Certificate',
];

export const CLASS_OPTIONS = [
  'Class I',
  'Class II',
  'Class III',
  'Class IV',
  'Class V',
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
];

export const DIVISION_OPTIONS = ['A', 'B', 'C', 'D'];

export const SAMPLE_TEACHERS = [];

export const SAMPLE_STUDENTS = [];

export const INITIAL_EVENTS = [];

export const INITIAL_PARTICIPATIONS = [];

export const INITIAL_RESULTS = [];

export const INITIAL_TEMPLATES = [
  {
    id: 'TPL-GOLD',
    name: 'Gold Border Winner Certificate',
    variant: 'gold-border',
    titleText: 'CERTIFICATE OF EXCELLENCE',
    subtitleText: 'PROUDLY PRESENTED TO',
    bodyTemplate:
      'In recognition of achieving {position} in {eventName} ({category}) held on {eventDate} during Academic Year {academicYear}.',
    primaryColor: '#7c5815',
    accentColor: '#c69b48',
    backgroundColor: '#fffdf7',
    textColor: '#1f2937',
    backgroundImage: '',
    schoolLogo: '',
    signatureImage: '',
    isDefault: true,
  },
  {
    id: 'TPL-BLUE-GOLD',
    name: 'Blue & Gold Achievement Certificate',
    variant: 'blue-gold',
    titleText: 'CERTIFICATE OF ACHIEVEMENT',
    subtitleText: 'THIS CERTIFICATE IS AWARDED TO',
    bodyTemplate:
      'For commendable performance and securing {position} in {eventName} organized on {eventDate} ({academicYear}).',
    primaryColor: '#03365e',
    accentColor: '#d4a84f',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    backgroundImage: '',
    schoolLogo: '',
    signatureImage: '',
    isDefault: false,
  },
  {
    id: 'TPL-MODERN',
    name: 'Modern Participation Certificate',
    variant: 'modern-participation',
    titleText: 'CERTIFICATE OF PARTICIPATION',
    subtitleText: 'PRESENTED WITH APPRECIATION TO',
    bodyTemplate:
      'For enthusiastic participation in {eventName} ({category}) held at {venue} on {eventDate} for Academic Year {academicYear}.',
    primaryColor: '#0f766e',
    accentColor: '#14b8a6',
    backgroundColor: '#f8fffe',
    textColor: '#134e4a',
    backgroundImage: '',
    schoolLogo: '',
    signatureImage: '',
    isDefault: false,
  },
  {
    id: 'TPL-PREMIUM',
    name: 'Premium Special Award Certificate',
    variant: 'premium-special',
    titleText: 'SPECIAL HONOUR & MERIT AWARD',
    subtitleText: 'CONFERRED UPON',
    bodyTemplate:
      'For exceptional talent, dedication, and earning {position} in {eventName} conducted on {eventDate} ({academicYear}).',
    primaryColor: '#5b1e31',
    accentColor: '#c69b48',
    backgroundColor: '#fffafa',
    textColor: '#27121b',
    backgroundImage: '',
    schoolLogo: '',
    signatureImage: '',
    isDefault: false,
  },
];

export const INITIAL_CERTIFICATES = [];

export function mapPositionToCertType(position) {
  switch (position) {
    case 'Winner':
      return 'Winner Certificate';
    case 'Runner-up':
      return 'Second Prize Certificate';
    case 'Third Position':
      return 'Third Prize Certificate';
    case 'Special Award':
    case 'Consolation Prize':
      return 'Special Award Certificate';
    default:
      return 'Participation Certificate';
  }
}

export const EVENT_REPORT_TYPES = [
  { key: 'eventParticipants', label: 'Event-wise Participants' },
  { key: 'classParticipation', label: 'Class-wise Participation' },
  { key: 'winnerList', label: 'Winner List' },
  { key: 'certificateReport', label: 'Certificate Generation Report' },
  { key: 'achievementReport', label: 'Student Achievement Report' },
];

export function buildEventReportData({
  reportType,
  events,
  students,
  participations,
  results,
  certificates,
  filters,
}) {
  const eventMap = new Map(events.map((e) => [e.id, e]));
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const search = String(filters.search || '').trim().toLowerCase();

  const matchesCommon = (ev, st, extraText = '') => {
    if (filters.academicYear && ev?.academicYear !== filters.academicYear) return false;
    if (filters.eventId && ev?.id !== filters.eventId) return false;
    if (filters.category && ev?.category !== filters.category) return false;
    if (filters.className && st?.className !== filters.className) return false;
    if (search) {
      const hay = [
        ev?.name,
        ev?.category,
        st?.name,
        st?.className,
        st?.division,
        st?.rollNo,
        extraText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  };

  switch (reportType) {
    case 'classParticipation': {
      const counts = new Map();
      participations.forEach((p) => {
        const ev = eventMap.get(p.eventId);
        const st = studentMap.get(p.studentId);
        if (!ev || !st || !matchesCommon(ev, st)) return;
        const key = `${st.className}|${st.division}`;
        if (!counts.has(key)) {
          counts.set(key, {
            className: st.className,
            division: st.division,
            participants: 0,
            eventsSet: new Set(),
            winners: 0,
          });
        }
        const entry = counts.get(key);
        entry.participants += 1;
        entry.eventsSet.add(ev.name);
        const res = results.find(
          (r) => r.eventId === p.eventId && r.studentId === p.studentId && r.position !== 'Participation Only'
        );
        if (res) entry.winners += 1;
      });
      return {
        title: 'Class-wise Participation Report',
        columns: ['Class', 'Division', 'Total Participants', 'Events Covered', 'Award Winners'],
        rows: [...counts.values()].map((r) => [
          r.className,
          r.division,
          r.participants,
          r.eventsSet.size,
          r.winners,
        ]),
      };
    }

    case 'winnerList': {
      const rows = results
        .filter((r) => r.position && r.position !== 'Participation Only')
        .map((r) => {
          const ev = eventMap.get(r.eventId);
          const st = studentMap.get(r.studentId);
          if (!ev || !st || !matchesCommon(ev, st, `${r.position} ${r.marks}`)) return null;
          return [
            ev.name,
            ev.academicYear,
            st.name,
            `${st.className} - ${st.division}`,
            r.position,
            r.marks || '—',
            r.resultStatus,
          ];
        })
        .filter(Boolean);
      return {
        title: 'Winner List Report',
        columns: ['Event', 'Academic Year', 'Student Name', 'Class / Div', 'Position', 'Marks', 'Status'],
        rows,
      };
    }

    case 'certificateReport': {
      const rows = certificates
        .map((c) => {
          const ev = eventMap.get(c.eventId);
          const st = studentMap.get(c.studentId);
          if (!ev || !st || !matchesCommon(ev, st, `${c.id} ${c.certificateType}`)) return null;
          return [
            c.id,
            st.name,
            `${st.className} - ${st.division}`,
            ev.name,
            c.certificateType,
            c.position || '—',
            c.issuedDate,
          ];
        })
        .filter(Boolean);
      return {
        title: 'Certificate Generation Report',
        columns: [
          'Certificate ID',
          'Student Name',
          'Class / Div',
          'Event Name',
          'Certificate Type',
          'Position',
          'Issued Date',
        ],
        rows,
      };
    }

    case 'achievementReport': {
      const rows = certificates
        .map((c) => {
          const ev = eventMap.get(c.eventId);
          const st = studentMap.get(c.studentId);
          if (!ev || !st || !matchesCommon(ev, st, `${c.id} ${c.position}`)) return null;
          return [
            st.name,
            `${st.className} - ${st.division}`,
            ev.name,
            ev.category,
            ev.academicYear,
            c.certificateType,
            c.position || 'Participation Only',
            c.id,
          ];
        })
        .filter(Boolean);
      return {
        title: 'Student Achievement Report',
        columns: [
          'Student Name',
          'Class / Div',
          'Event',
          'Category',
          'Year',
          'Achievement',
          'Position',
          'Certificate ID',
        ],
        rows,
      };
    }

    case 'eventParticipants':
    default: {
      const rows = participations
        .map((p) => {
          const ev = eventMap.get(p.eventId);
          const st = studentMap.get(p.studentId);
          if (!ev || !st || !matchesCommon(ev, st, st.rollNo)) return null;
          return [
            ev.name,
            ev.academicYear,
            st.name,
            st.rollNo,
            st.className,
            st.division,
            p.registeredAt,
          ];
        })
        .filter(Boolean);
      return {
        title: 'Event-wise Participants Report',
        columns: [
          'Event Name',
          'Academic Year',
          'Student Name',
          'Roll No',
          'Class',
          'Division',
          'Registered Date',
        ],
        rows,
      };
    }
  }
}

export async function exportEventReportExcel({ title, columns, rows }) {
  const xlsxModule = await import('xlsx');
  const XLSX = xlsxModule.default || xlsxModule;
  const worksheet = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'EventReport');
  const safeName = String(title || 'Academic-Event-Report').replace(/[^a-zA-Z0-9_-]/g, '-');
  XLSX.writeFile(workbook, `${safeName}.xlsx`);
}

export async function exportEventReportPdf({ title, columns, rows, schoolName = 'Digital School' }) {
  const jspdfModule = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default;
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(schoolName, 14, 15);
  doc.setFontSize(11);
  doc.text(title, 14, 22);

  if (typeof autoTable === 'function') {
    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 28,
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [3, 54, 94] },
    });
  } else if (typeof doc.autoTable === 'function') {
    doc.autoTable({
      head: [columns],
      body: rows,
      startY: 28,
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [3, 54, 94] },
    });
  }

  const safeName = String(title || 'Academic-Event-Report').replace(/[^a-zA-Z0-9_-]/g, '-');
  doc.save(`${safeName}.pdf`);
}
