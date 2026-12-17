export const DIARY_REPORT_TYPES = [
  { key: 'daily', label: 'Daily Teaching Report' },
  { key: 'weekly', label: 'Weekly Teaching Report' },
  { key: 'monthly', label: 'Monthly Teaching Report' },
  { key: 'teacher', label: 'Teacher-wise Report' },
  { key: 'class', label: 'Class-wise Report' },
  { key: 'subject', label: 'Subject-wise Report' },
  { key: 'syllabus', label: 'Completed Syllabus Report' },
  { key: 'pending', label: 'Pending Teaching Entries Report' },
];

function getWeekStart(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 'Unknown Week';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(dt.setDate(diff));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `Week of ${y}-${m}-${d}`;
}

export function buildTeachingDiaryReport({
  type = 'daily',
  entries = [],
  syllabusRows = [],
}) {
  const submitted = entries.filter((e) => e.status === 'submitted');
  const pending = entries.filter(
    (e) => e.status === 'draft' || e.reviewStatus === 'needs_correction'
  );

  switch (type) {
    case 'weekly': {
      const byWeek = new Map();
      submitted.forEach((e) => {
        const wk = getWeekStart(e.date);
        if (!byWeek.has(wk)) {
          byWeek.set(wk, { period: wk, periodsCount: 0, subjects: new Set(), classes: new Set(), reviewed: 0 });
        }
        const item = byWeek.get(wk);
        item.periodsCount += 1;
        if (e.subject) item.subjects.add(e.subject);
        if (e.className) item.classes.add(`${e.className}${e.division ? `-${e.division}` : ''}`);
        if (e.reviewStatus === 'reviewed') item.reviewed += 1;
      });
      return {
        title: 'Weekly Teaching Report',
        columns: ['Week', 'Periods Taught', 'Classes Covered', 'Subjects', 'Reviewed'],
        rows: [...byWeek.values()].map((r) => [
          r.period,
          r.periodsCount,
          [...r.classes].join(', ') || '—',
          [...r.subjects].join(', ') || '—',
          r.reviewed,
        ]),
      };
    }

    case 'monthly': {
      const byMonth = new Map();
      submitted.forEach((e) => {
        const ym = String(e.date || '').slice(0, 7) || 'Unknown Month';
        if (!byMonth.has(ym)) {
          byMonth.set(ym, { month: ym, entries: 0, chapters: new Set(), teachers: new Set() });
        }
        const item = byMonth.get(ym);
        item.entries += 1;
        if (e.chapterName) item.chapters.add(e.chapterName);
        if (e.teacherName) item.teachers.add(e.teacherName);
      });
      return {
        title: 'Monthly Teaching Report',
        columns: ['Month', 'Total Entries', 'Chapters Covered', 'Active Teachers'],
        rows: [...byMonth.values()].map((r) => [
          r.month,
          r.entries,
          r.chapters.size,
          r.teachers.size,
        ]),
      };
    }

    case 'teacher': {
      const byTeacher = new Map();
      entries.forEach((e) => {
        const name = e.teacherName || 'Teacher';
        if (!byTeacher.has(name)) {
          byTeacher.set(name, { name, completed: 0, drafts: 0, reviewed: 0, subjects: new Set() });
        }
        const item = byTeacher.get(name);
        if (e.status === 'submitted') item.completed += 1;
        else item.drafts += 1;
        if (e.reviewStatus === 'reviewed') item.reviewed += 1;
        if (e.subject) item.subjects.add(e.subject);
      });
      return {
        title: 'Teacher-wise Teaching Report',
        columns: ['Teacher Name', 'Completed Entries', 'Drafts', 'Reviewed', 'Subjects'],
        rows: [...byTeacher.values()].map((r) => [
          r.name,
          r.completed,
          r.drafts,
          r.reviewed,
          [...r.subjects].join(', ') || '—',
        ]),
      };
    }

    case 'class': {
      const byClass = new Map();
      submitted.forEach((e) => {
        const clsKey = `${e.className || '—'} ${e.division ? `/ ${e.division}` : ''}`.trim();
        if (!byClass.has(clsKey)) {
          byClass.set(clsKey, { clsKey, count: 0, subjects: new Set(), latestDate: '' });
        }
        const item = byClass.get(clsKey);
        item.count += 1;
        if (e.subject) item.subjects.add(e.subject);
        if (!item.latestDate || e.date > item.latestDate) item.latestDate = e.date;
      });
      return {
        title: 'Class-wise Teaching Report',
        columns: ['Class / Division', 'Completed Lessons', 'Subjects Taught', 'Latest Date'],
        rows: [...byClass.values()].map((r) => [
          r.clsKey,
          r.count,
          [...r.subjects].join(', ') || '—',
          r.latestDate || '—',
        ]),
      };
    }

    case 'subject': {
      const bySubject = new Map();
      submitted.forEach((e) => {
        const subj = e.subject || '—';
        if (!bySubject.has(subj)) {
          bySubject.set(subj, { subj, lessons: 0, chapters: new Set(), classes: new Set() });
        }
        const item = bySubject.get(subj);
        item.lessons += 1;
        if (e.chapterName) item.chapters.add(e.chapterName);
        if (e.className) item.classes.add(e.className);
      });
      return {
        title: 'Subject-wise Teaching Report',
        columns: ['Subject', 'Completed Entries', 'Unique Chapters', 'Classes'],
        rows: [...bySubject.values()].map((r) => [
          r.subj,
          r.lessons,
          r.chapters.size,
          [...r.classes].join(', ') || '—',
        ]),
      };
    }

    case 'syllabus':
      return {
        title: 'Completed Syllabus Report',
        columns: [
          'Class',
          'Division',
          'Subject',
          'Total Chapters',
          'Completed',
          'Pending',
          'Completion %',
        ],
        rows: (syllabusRows || []).map((row) => [
          row.className,
          row.division,
          row.subject,
          row.totalChapters,
          row.completedChapters,
          row.pendingChapters,
          `${row.completionPercentage}%`,
        ]),
      };

    case 'pending':
      return {
        title: 'Pending Teaching Entries Report',
        columns: ['Date', 'Teacher', 'Class / Div', 'Subject', 'Period', 'Entry Status', 'Review Status'],
        rows: pending.map((e) => [
          e.date,
          e.teacherName,
          `${e.className}${e.division ? `-${e.division}` : ''}`,
          e.subject,
          e.periodNumber,
          e.status,
          e.reviewStatus || 'pending',
        ]),
      };

    case 'daily':
    default:
      return {
        title: 'Daily Teaching Report',
        columns: [
          'Date',
          'Period',
          'Teacher',
          'Class / Div',
          'Subject',
          'Chapter & Topic',
          'Status',
          'Review',
        ],
        rows: entries.map((e) => [
          e.date,
          e.periodNumber,
          e.teacherName,
          `${e.className}${e.division ? `-${e.division}` : ''}`,
          e.subject,
          [e.chapterName, e.topicName].filter(Boolean).join(' - ') || '—',
          e.status,
          e.reviewStatus || 'pending',
        ]),
      };
  }
}

export async function exportDiaryReportExcel({ title, columns, rows }) {
  const xlsxModule = await import('xlsx');
  const XLSX = xlsxModule.default || xlsxModule;
  const worksheet = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
  const safeName = String(title || 'Teaching-Diary-Report').replace(/[^a-zA-Z0-9_-]/g, '-');
  XLSX.writeFile(workbook, `${safeName}.xlsx`);
}

export async function exportDiaryReportPdf({
  title,
  columns,
  rows,
  schoolName = 'Digital School',
  academicYear = '',
}) {
  const jspdfModule = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default;
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(schoolName, 14, 15);
  doc.setFontSize(11);
  doc.text(`${title}${academicYear ? ` (${academicYear})` : ''}`, 14, 22);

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

  const safeName = String(title || 'Teaching-Diary-Report').replace(/[^a-zA-Z0-9_-]/g, '-');
  doc.save(`${safeName}.pdf`);
}
