import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import HomeworkManagement from './HomeworkManagement';

jest.mock('html2pdf.js', () => {
  const createWorker = () => {
    const worker = {};
    worker.set = jest.fn(() => worker);
    worker.from = jest.fn(() => worker);
    worker.save = jest.fn(() => Promise.resolve());
    return worker;
  };
  return {
    __esModule: true,
    default: jest.fn(createWorker),
    createWorker,
  };
});

const studentData = {
  1: {
    srNo: '1',
    stdName: 'Aarav',
    stdFather: 'Rajesh',
    stdSurname: 'Kulkarni',
    registerNo: 'ADM-101',
    rollNo: '1',
    currentClass: 'Class I',
    division: 'A',
    fMobile: '9876543210',
  },
  2: {
    srNo: '2',
    stdName: 'Diya',
    stdFather: 'Suresh',
    stdSurname: 'Patil',
    registerNo: 'ADM-102',
    rollNo: '2',
    currentClass: 'Class I',
    division: 'A',
    mMobile: '9123456780',
  },
  3: {
    srNo: '3',
    stdName: 'Rohan',
    stdFather: 'Anil',
    stdSurname: 'Joshi',
    registerNo: 'ADM-201',
    rollNo: '1',
    currentClass: 'Class II',
    division: 'B',
    mobileNo: '9988776655',
  },
};

function setupFetch({ homeworks = null } = {}) {
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === 'PATCH') {
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(options.body),
      };
    }
    if (url.includes('/studentData.json')) {
      return { ok: true, status: 200, json: async () => studentData };
    }
    if (url.includes('/schoolData.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ schoolName: 'Sunrise Public School', address: 'Pune' }),
      };
    }
    if (url.includes('/subjectSequence/')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ 1: 'Mathematics', 2: 'English' }),
      };
    }
    if (url.includes('/homeworks.json')) {
      return { ok: true, status: 200, json: async () => homeworks };
    }
    if (url.includes('/defaultSettings.json')) {
      return { ok: true, status: 200, json: async () => ({ defaultYear: '2026-2027' }) };
    }
    return { ok: true, status: 200, json: async () => null };
  });
}

function setTeacherSession() {
  localStorage.setItem('udiseNumber', '123456');
  localStorage.setItem('role', 'teacher');
  localStorage.setItem('userName', 'Meera Deshmukh');
  localStorage.setItem('selectedPages', JSON.stringify(['/homework']));
  localStorage.setItem(
    'classDiv',
    JSON.stringify({
      'Class I': { A: true, B: true },
      'Class II': { B: true },
    })
  );
}

beforeEach(() => {
  localStorage.clear();
  setTeacherSession();
  setupFetch();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('loads divisions for selected class, filters students strictly, and supports search', async () => {
  render(<HomeworkManagement />);

  const studentFilters = screen.getByRole('search', {
    name: /filter students by class and division/i,
  });
  const classSelect = await within(studentFilters).findByLabelText('Class');
  const divisionSelect = within(studentFilters).getByLabelText('Division');
  expect(divisionSelect.disabled).toBe(true);

  await waitFor(() => expect(within(classSelect).getByText('Class I')).toBeTruthy());
  fireEvent.change(classSelect, { target: { value: 'Class I' } });
  expect(divisionSelect.disabled).toBe(false);
  expect(Array.from(divisionSelect.options).map((option) => option.value)).toEqual([
    '',
    'A',
    'B',
    'C',
    'D',
  ]);
  fireEvent.change(divisionSelect, { target: { value: 'A' } });

  expect(await screen.findByText('Aarav Rajesh Kulkarni')).toBeTruthy();
  expect(screen.getByText('Diya Suresh Patil')).toBeTruthy();
  expect(screen.queryByText('Rohan Anil Joshi')).toBeNull();
  expect(screen.getByText('Total students: 2')).toBeTruthy();

  fireEvent.change(screen.getByLabelText('Search Student by Name or Roll Number'), {
    target: { value: '2' },
  });
  expect(screen.queryByText('Aarav Rajesh Kulkarni')).toBeNull();
  expect(screen.getByText('Diya Suresh Patil')).toBeTruthy();

  fireEvent.change(classSelect, { target: { value: 'Class II' } });
  expect(Array.from(divisionSelect.options).map((option) => option.value)).toEqual([
    '',
    'A',
    'B',
    'C',
    'D',
  ]);
});

test('assigns homework to multiple selected students, previews, and prevents duplicates', async () => {
  const openSpy = jest.spyOn(window, 'open').mockImplementation(() => ({}));
  render(<HomeworkManagement />);

  const studentFilters = screen.getByRole('search', {
    name: /filter students by class and division/i,
  });
  const classSelect = await within(studentFilters).findByLabelText('Class');
  await waitFor(() => expect(within(classSelect).getByText('Class I')).toBeTruthy());
  fireEvent.change(classSelect, { target: { value: 'Class I' } });
  fireEvent.change(within(studentFilters).getByLabelText('Division'), { target: { value: 'A' } });
  expect(await screen.findByText('Aarav Rajesh Kulkarni')).toBeTruthy();

  expect(screen.queryByRole('columnheader', { name: /photo/i })).toBeNull();
  expect(screen.queryByLabelText('Select Aarav Rajesh Kulkarni')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /assign to all \(2\)/i }));

  const dialog = await screen.findByRole('dialog', { name: /create homework/i });
  fireEvent.change(within(dialog).getByLabelText(/homework title/i), {
    target: { value: 'Fractions Worksheet' },
  });
  const subjectSelect = within(dialog).getByLabelText('Subject Selection');
  await waitFor(() => expect(subjectSelect.value).toBe('English'));
  fireEvent.change(subjectSelect, { target: { value: 'Mathematics' } });
  expect(subjectSelect.value).toBe('Mathematics');
  const editor = within(dialog).getByRole('textbox', { name: /homework description/i });
  fireEvent.input(editor, {
    target: { innerHTML: '<p>Solve exercises <b>1 to 5</b>.</p>' },
  });

  fireEvent.click(within(dialog).getByRole('button', { name: /preview homework/i }));
  const preview = await screen.findByRole('dialog', { name: /homework preview/i });
  expect(within(preview).queryByRole('button', { name: /^print$/i })).toBeNull();
  expect(within(preview).getByText('Sunrise Public School')).toBeTruthy();
  expect(within(preview).getByText('Fractions Worksheet')).toBeTruthy();
  expect(within(preview).getByText(/Aarav Rajesh Kulkarni, Diya Suresh Patil/)).toBeTruthy();

  fireEvent.click(within(preview).getByRole('button', { name: /assign homework/i }));

  let patchCall;
  await waitFor(() => {
    patchCall = global.fetch.mock.calls.find(([, opts]) => opts?.method === 'PATCH');
    expect(patchCall).toBeTruthy();
  });
  const payload = JSON.parse(patchCall[1].body);
  const hwEntry = Object.entries(payload).find(([k]) => k.startsWith('homeworks/'));
  expect(hwEntry[1].assignedStudentIds).toEqual(['1', '2']);
  expect(hwEntry[1].status).toBe('assigned');
  expect(Object.keys(payload).some((k) => k.startsWith('studentHomeworks/1/'))).toBe(true);
  expect(Object.keys(payload).some((k) => k.startsWith('studentHomeworks/2/'))).toBe(true);

  // WhatsApp share uses parent contact of selected student
  const postAssignPreview = await screen.findByRole('dialog', { name: /homework preview/i });
  fireEvent.click(within(postAssignPreview).getByRole('button', { name: /share on whatsapp/i }));
  fireEvent.click(within(postAssignPreview).getByRole('button', { name: /send on whatsapp/i }));
  expect(openSpy).toHaveBeenCalledWith(
    expect.stringContaining('https://wa.me/919876543210?text='),
    '_blank',
    'noopener,noreferrer'
  );
  expect(
    screen.queryByRole('button', { name: /open preview \/ download \/ whatsapp/i })
  ).toBeNull();
});

test('does not render homework history section and supports view and delete actions in table', async () => {
  jest.spyOn(window, 'confirm').mockReturnValue(true);
  const existingHomeworks = {
    hw_1: {
      homeworkId: 'hw_1',
      title: 'Poem Recitation',
      subjectId: 'English',
      subjectName: 'English',
      classId: 'Class I',
      className: 'Class I',
      divisionId: 'A',
      divisionName: 'A',
      assignedStudentIds: ['1'],
      assignedStudents: [{ srNo: '1', studentName: 'Aarav Rajesh Kulkarni', rollNo: '1' }],
      assignedDate: '2026-12-09',
      submissionDeadline: '2026-12-11',
      status: 'assigned',
    },
  };
  setupFetch({ homeworks: existingHomeworks });

  render(<HomeworkManagement />);
  const studentFilters = screen.getByRole('search', {
    name: /filter students by class and division/i,
  });
  const classSelect = await within(studentFilters).findByLabelText('Class');
  await waitFor(() => expect(within(classSelect).getByText('Class I')).toBeTruthy());
  expect(screen.queryByRole('heading', { name: /homework history/i })).toBeNull();
  expect(screen.queryByText('Students in Division')).toBeNull();
  expect(screen.queryByText('Assigned Homeworks')).toBeNull();
  expect(screen.queryByText('Saved Drafts')).toBeNull();

  fireEvent.change(classSelect, { target: { value: 'Class I' } });
  fireEvent.change(within(studentFilters).getByLabelText('Division'), { target: { value: 'A' } });
  expect(await screen.findByText('Aarav Rajesh Kulkarni')).toBeTruthy();

  const aaravRow = screen.getByRole('row', { name: /aarav rajesh kulkarni/i });
  expect(within(aaravRow).getByRole('button', { name: /view details/i })).toBeTruthy();
  expect(within(aaravRow).getByRole('button', { name: /create homework/i })).toBeTruthy();
  expect(within(aaravRow).queryByRole('button', { name: /delete/i })).toBeNull();

  fireEvent.click(within(aaravRow).getByRole('button', { name: /view details/i }));
  const detailDialog = await screen.findByRole('dialog', { name: /aarav rajesh kulkarni/i });
  expect(within(detailDialog).getByText('Poem Recitation')).toBeTruthy();

  fireEvent.click(within(detailDialog).getByRole('button', { name: /delete poem recitation/i }));
  expect(await screen.findByText(/Deleted homework "Poem Recitation"/i)).toBeTruthy();
  await waitFor(() => expect(within(detailDialog).queryByText('Poem Recitation')).toBeNull());
});

test('blocks access when role and permissions do not allow homework', () => {
  localStorage.setItem('role', 'guest');
  localStorage.setItem('selectedPages', '[]');
  render(<HomeworkManagement />);
  expect(screen.getByText('Access not granted')).toBeTruthy();
});

test('assigns subject-wise homework for multiple subjects in one form and falls back to default subjects', async () => {
  setupFetch({});
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === 'PATCH') {
      return { ok: true, status: 200, json: async () => JSON.parse(options.body) };
    }
    if (url.includes('/studentData.json')) {
      return { ok: true, status: 200, json: async () => studentData };
    }
    if (url.includes('/schoolData.json')) {
      return { ok: true, status: 200, json: async () => ({ schoolName: 'Sunrise Public School' }) };
    }
    if (url.includes('/defaultSettings.json')) {
      return { ok: true, status: 200, json: async () => ({ defaultYear: '2026-2027' }) };
    }
    return { ok: true, status: 200, json: async () => null };
  });

  render(<HomeworkManagement />);
  const studentFilters = screen.getByRole('search', {
    name: /filter students by class and division/i,
  });
  const classSelect = await within(studentFilters).findByLabelText('Class');
  await waitFor(() => expect(within(classSelect).getByText('Class I')).toBeTruthy());
  fireEvent.change(classSelect, { target: { value: 'Class I' } });
  fireEvent.change(within(studentFilters).getByLabelText('Division'), { target: { value: 'A' } });
  expect(await screen.findByText('Aarav Rajesh Kulkarni')).toBeTruthy();

  const aaravRow = screen.getByRole('row', { name: /aarav rajesh kulkarni/i });
  fireEvent.click(within(aaravRow).getByRole('button', { name: /create homework/i }));

  const dialog = await screen.findByRole('dialog', { name: /create homework/i });
  fireEvent.change(within(dialog).getByLabelText(/homework title/i), {
    target: { value: 'Daily Homework' },
  });

  const firstSubjectSelect = within(dialog).getByLabelText('Subject Selection');
  await waitFor(() => expect(within(firstSubjectSelect).getByText('Mathematics')).toBeTruthy());
  fireEvent.change(firstSubjectSelect, { target: { value: 'Mathematics' } });
  fireEvent.input(within(dialog).getByRole('textbox', { name: 'Homework Description' }), {
    target: { innerHTML: '<p>Solve sums 1 to 10.</p>' },
  });

  fireEvent.click(within(dialog).getByRole('button', { name: /add another subject/i }));
  const secondSubjectSelect = within(dialog).getByLabelText('Subject Selection 2');
  fireEvent.change(secondSubjectSelect, { target: { value: 'English' } });
  fireEvent.input(within(dialog).getByRole('textbox', { name: 'Homework Description 2' }), {
    target: { innerHTML: '<p>Read Unit 2.</p>' },
  });

  fireEvent.click(within(dialog).getByRole('button', { name: /preview homework/i }));
  const preview = await screen.findByRole('dialog', { name: /homework preview/i });
  expect(within(preview).getByText(/Subject-Wise Homework Details/i)).toBeTruthy();
  expect(within(preview).getByText('1. Mathematics')).toBeTruthy();
  expect(within(preview).getByText('2. English')).toBeTruthy();

  fireEvent.click(within(preview).getByRole('button', { name: /assign homework/i }));
  await waitFor(() => {
    const patchCalls = global.fetch.mock.calls.filter(([, opts]) => opts?.method === 'PATCH');
    expect(patchCalls.length).toBe(2);
  });
});
