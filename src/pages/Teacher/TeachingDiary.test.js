import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import TeachingDiary from './TeachingDiary';
import { WEEKDAYS, getTodayIsoDate, getWeekdayName } from './teachingDiaryService';

jest.mock('html2pdf.js', () => {
  const createWorker = () => {
    const worker = {
      set: () => worker,
      from: () => worker,
      save: () => Promise.resolve(),
    };
    return worker;
  };
  return {
    __esModule: true,
    default: () => createWorker(),
    createWorker,
  };
});

jest.mock('xlsx', () => ({
  utils: {
    aoa_to_sheet: jest.fn(() => ({})),
    book_new: jest.fn(() => ({})),
    book_append_sheet: jest.fn(),
  },
  writeFile: jest.fn(),
}));

jest.mock('jspdf', () => ({
  jsPDF: jest.fn().mockImplementation(() => ({
    setFontSize: jest.fn(),
    text: jest.fn(),
    save: jest.fn(),
  })),
}));

jest.mock('jspdf-autotable', () => jest.fn());

function setupMockFetch({ todayWeekday } = {}) {
  const day = todayWeekday || getWeekdayName(getTodayIsoDate()) || WEEKDAYS[1];
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === 'PUT' || options.method === 'PATCH' || options.method === 'DELETE') {
      return {
        ok: true,
        status: 200,
        json: async () => (options.body ? JSON.parse(options.body) : null),
      };
    }
    if (url.includes('/schoolData.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          schoolName: 'Sunrise Public School',
          address: 'MG Road, Pune',
        }),
      };
    }
    if (url.includes('/AttData.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          '9876543210': { Name: 'Sunita Kulkarni', Mobno: '9876543210' },
          '9123456780': { Name: 'Rajesh Sharma', Mobno: '9123456780' },
        }),
      };
    }
    if (url.includes('/periodAssign.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          'Class V': {
            A: {
              'Sunita Kulkarni': {
                [day]: {
                  'Period 2': {
                    subject: 'Mathematics',
                    startTime: '10:00',
                    endTime: '10:45',
                  },
                },
              },
            },
          },
        }),
      };
    }
    if (url.includes('/studentData.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          101: { srNo: '101', stdName: 'Aarav', stdSurname: 'Patil', currentClass: 'Class V', division: 'A' },
        }),
      };
    }
    return { ok: true, status: 200, json: async () => null };
  });
}

function setSession(role = 'teacher', name = 'Sunita Kulkarni', mobile = '9876543210') {
  localStorage.setItem('udiseNumber', '123456');
  localStorage.setItem('role', role);
  localStorage.setItem('userName', name);
  localStorage.setItem('mobile', mobile);
  localStorage.setItem('selectedPages', JSON.stringify(['/teaching-diary']));
}

beforeEach(() => {
  localStorage.clear();
  setupMockFetch();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('loads timetable slot, creates daily entry, prevents duplicates, and syncs homework', async () => {
  setSession('teacher', 'Sunita Kulkarni', '9876543210');
  render(<TeachingDiary />);

  const startBtn = await screen.findByRole('button', { name: /start entry/i });
  fireEvent.click(startBtn);

  expect(screen.getByLabelText('Entry Class').value).toBe('Class V');
  expect(screen.getByLabelText('Entry Subject').value).toBe('Mathematics');
  expect(screen.getByLabelText('Period Number').value).toBe('2');

  fireEvent.change(screen.getByLabelText('Chapter Name'), {
    target: { value: 'Fractions' },
  });
  fireEvent.change(screen.getByLabelText('What Was Taught Today'), {
    target: { value: 'Explained equivalent fractions with visual strips.' },
  });
  fireEvent.change(screen.getByLabelText('Homework Details'), {
    target: { value: 'Solve Exercise 4.1 questions 1 to 5.' },
  });

  fireEvent.click(screen.getByRole('button', { name: /^save entry$/i }));
  expect(await screen.findByText(/daily teaching entry saved/i)).toBeTruthy();

  // Attempting to create duplicate entry for same Date + Class + Division + Subject + Period 2 is blocked
  fireEvent.change(screen.getByLabelText('Entry Class'), { target: { value: 'Class V' } });
  fireEvent.change(screen.getByLabelText('Entry Division'), { target: { value: 'A' } });
  fireEvent.change(screen.getByLabelText('Entry Subject'), { target: { value: 'Mathematics' } });
  fireEvent.change(screen.getByLabelText('Period Number'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: /^save entry$/i }));
  expect(await screen.findByText(/already exists for/i)).toBeTruthy();

  // Homework & Classwork tab displays synced record cleanly
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'homework' },
  });
  expect(await screen.findByText(/solve exercise 4\.1/i)).toBeTruthy();
});

test('excludes planned lessons from completed syllabus until converted and saved as taught entry', async () => {
  setSession('teacher', 'Sunita Kulkarni', '9876543210');
  render(<TeachingDiary />);

  await waitFor(() => expect(screen.queryByText(/loading teaching diary/i)).toBeNull());

  // Configure Syllabus Target (Total 4 chapters)
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'syllabus' },
  });
  fireEvent.change(screen.getByLabelText('Syllabus Class'), { target: { value: 'Class V' } });
  fireEvent.change(screen.getByLabelText('Syllabus Subject'), {
    target: { value: 'General Science' },
  });
  fireEvent.change(screen.getByLabelText('Total Chapters'), { target: { value: '4' } });
  fireEvent.click(screen.getByRole('button', { name: /update syllabus progress/i }));
  expect(await screen.findByText('0%')).toBeTruthy();

  // Add Lesson Plan -> must NOT count toward syllabus completion
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'planning' },
  });
  fireEvent.change(screen.getByLabelText('Plan Class'), { target: { value: 'Class V' } });
  fireEvent.change(screen.getByLabelText('Plan Subject'), {
    target: { value: 'General Science' },
  });
  fireEvent.change(screen.getByLabelText('Plan Chapter'), { target: { value: 'Plant Nutrition' } });
  fireEvent.click(screen.getByRole('button', { name: /save lesson plan/i }));
  expect(await screen.findByText('Plant Nutrition')).toBeTruthy();

  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'syllabus' },
  });
  expect(screen.getByText('0%')).toBeTruthy();

  // Convert plan to actual Daily Teaching Entry & Save Entry -> now increments to 25% (1 of 4)
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'planning' },
  });
  fireEvent.click(screen.getByRole('button', { name: /convert to daily entry/i }));
  expect(screen.getByLabelText('Chapter Name').value).toBe('Plant Nutrition');
  fireEvent.click(screen.getByRole('button', { name: /^save entry$/i }));
  expect(await screen.findByText(/daily teaching entry saved/i)).toBeTruthy();

  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'syllabus' },
  });
  expect(await screen.findByText('25%')).toBeTruthy();
});

test('supports student learning assessment, principal review permissions, reports, and complete PDF', async () => {
  setSession('admin', 'Principal Deshmukh', '9000000001');
  render(<TeachingDiary />);

  await waitFor(() => expect(screen.queryByText(/loading teaching diary/i)).toBeNull());

  // Create Daily Entry as admin/principal or teacher
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'daily' },
  });
  // Daily Teaching Entry actions no longer render Print or Save as Draft
  expect(screen.queryByRole('button', { name: /save as draft/i })).toBeNull();
  expect(screen.queryByRole('button', { name: /^print$/i })).toBeNull();

  fireEvent.change(screen.getByLabelText('Entry Class'), { target: { value: 'Class VI' } });
  fireEvent.change(screen.getByLabelText('Entry Subject'), { target: { value: 'English' } });
  fireEvent.change(screen.getByLabelText('Chapter Name'), { target: { value: 'Active Voice' } });
  fireEvent.click(screen.getByRole('button', { name: /^save entry$/i }));
  expect(await screen.findByText(/daily teaching entry saved/i)).toBeTruthy();

  // Record Student Learning Assessment linked to class & subject
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'assessment' },
  });
  fireEvent.change(screen.getByLabelText('Assessment Class'), { target: { value: 'Class VI' } });
  fireEvent.change(screen.getByLabelText('Assessment Subject'), { target: { value: 'English' } });
  fireEvent.change(screen.getByLabelText('Oral Assessment'), { target: { value: 'Strong sentence framing' } });
  fireEvent.click(screen.getByRole('button', { name: /save assessment/i }));
  expect(await screen.findByText(/strong sentence framing/i)).toBeTruthy();

  // Reports & Principal Review
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'reports' },
  });
  const reportSelect = screen.getByLabelText(/select report type/i);
  expect(within(reportSelect).getByRole('option', { name: /weekly teaching report/i })).toBeTruthy();
  expect(
    within(reportSelect).getByRole('option', { name: /pending teaching entries report/i })
  ).toBeTruthy();
  fireEvent.change(reportSelect, { target: { value: 'weekly' } });
  fireEvent.change(reportSelect, { target: { value: 'daily' } });
  expect(screen.queryByRole('button', { name: /excel export/i })).toBeNull();
  expect(screen.queryByRole('button', { name: /^print$/i })).toBeNull();
  expect(screen.queryByText(/principal review & inspection/i)).toBeNull();

  // Principal Review action accessed via View Entry modal (Actions cell shows View, Edit, Delete icons only)
  fireEvent.change(screen.getByLabelText(/select teaching diary section/i), {
    target: { value: 'daily' },
  });
  const viewIconBtn = await screen.findByRole('button', { name: /view entry active voice/i });
  expect(screen.getByRole('button', { name: /edit entry active voice/i })).toBeTruthy();
  expect(screen.getByRole('button', { name: /delete entry active voice/i })).toBeTruthy();
  fireEvent.click(viewIconBtn);
  const detailsDialog = await screen.findByRole('dialog', { name: /teaching entry details/i });
  fireEvent.click(within(detailsDialog).getByRole('button', { name: /^review$/i }));
  const reviewDialog = await screen.findByRole('dialog', { name: /principal review/i });
  fireEvent.change(within(reviewDialog).getByLabelText('Principal Review Remarks'), {
    target: { value: 'Well structured lesson plan and clear outcomes.' },
  });
  fireEvent.click(within(reviewDialog).getByRole('button', { name: /mark reviewed/i }));
  expect(await screen.findByText(/well structured lesson plan/i)).toBeTruthy();

  // Complete Teaching Diary PDF modal
  fireEvent.click(screen.getByRole('button', { name: /generate teaching diary pdf/i }));
  const pdfDialog = await screen.findByRole('dialog', { name: /generate complete teaching diary pdf/i });
  expect(within(pdfDialog).getByText('Sunrise Public School')).toBeTruthy();
  expect(within(pdfDialog).getByText('Teacher Signature')).toBeTruthy();
  expect(within(pdfDialog).getByText('Principal / Headmaster Signature')).toBeTruthy();
  expect(within(pdfDialog).queryByRole('button', { name: /^print$/i })).toBeNull();
  const downloadBtn = within(pdfDialog).getByRole('button', { name: /download pdf/i });
  expect(downloadBtn.disabled).toBe(false);
  fireEvent.click(downloadBtn);
  await waitFor(
    () => {
      const statuses = screen.getAllByRole('status').map((el) => el.textContent);
      expect(statuses.some((text) => /teaching diary pdf downloaded/i.test(text))).toBe(true);
    },
    { timeout: 3000 }
  );
});

test('enforces teacher isolation and hides Principal review approval buttons from teacher role', async () => {
  localStorage.setItem(
    'td_cache_123456_entries',
    JSON.stringify([
      {
        entryId: 'ent_other',
        academicYear: '2026-2027',
        date: getTodayIsoDate(),
        teacherId: '9123456780',
        teacherName: 'Rajesh Sharma',
        className: 'Class VII',
        subject: 'History',
        periodNumber: '4',
        chapterName: 'Private Other Entry',
        status: 'submitted',
        reviewStatus: 'pending',
      },
      {
        entryId: 'ent_own',
        academicYear: '2026-2027',
        date: getTodayIsoDate(),
        teacherId: '9876543210',
        teacherName: 'Sunita Kulkarni',
        className: 'Class V',
        subject: 'Mathematics',
        periodNumber: '1',
        chapterName: 'Own Diary Entry',
        status: 'submitted',
        reviewStatus: 'reviewed',
        reviewRemarks: 'Good work',
      },
    ])
  );
  setSession('teacher', 'Sunita Kulkarni', '9876543210');
  render(<TeachingDiary />);

  expect(await screen.findByText('Own Diary Entry')).toBeTruthy();
  expect(screen.queryByText('Private Other Entry')).toBeNull();
  expect(screen.queryByRole('button', { name: /^review$/i })).toBeNull();
  expect(screen.getByText('Good work')).toBeTruthy();
  expect(screen.queryByRole('option', { name: /teaching diary dashboard/i })).toBeNull();
});
