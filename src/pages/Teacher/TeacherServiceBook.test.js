import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import TeacherServiceBook from './TeacherServiceBook';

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

const mockAttData = {
  '9876543210': {
    Name: 'Sunita Kulkarni',
    Mobno: '9876543210',
    Email: 'sunita@school.org',
    Employeetype: 'Permanent',
    Personaldetails: {
      DOB: '15/06/1988',
      Gender: 'Female',
      BloodGroup: 'B+',
      Address: 'Shivaji Nagar, Pune',
    },
    TeacherDetails: {
      education: 'M.Sc., B.Ed.',
      position: 'Assistant Teacher',
      appointment: 'Permanent',
      payscale: 'S-13',
      basicsalary: '42000',
      schoolid: 'EMP-101',
    },
  },
  '9123456780': {
    Name: 'Rajesh Sharma',
    Mobno: '9123456780',
    Email: 'rajesh@school.org',
    TeacherDetails: {
      position: 'Headmaster',
      schoolid: 'EMP-001',
    },
  },
};

function setupFetch({ serviceBooks = null } = {}) {
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === 'PUT' || options.method === 'PATCH') {
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(options.body),
      };
    }
    if (url.includes('/AttData.json')) {
      return { ok: true, status: 200, json: async () => mockAttData };
    }
    if (url.includes('/teacherServiceBooks.json')) {
      return { ok: true, status: 200, json: async () => serviceBooks };
    }
    if (url.includes('/schoolData.json')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ schoolName: 'Sunrise Public School', address: 'Pune' }),
      };
    }
    return { ok: true, status: 200, json: async () => null };
  });
}

function setAdminSession() {
  localStorage.setItem('udiseNumber', '123456');
  localStorage.setItem('role', 'admin');
  localStorage.setItem('userName', 'Principal');
  localStorage.setItem('selectedPages', JSON.stringify(['/teacher-service-book']));
}

beforeEach(() => {
  localStorage.clear();
  setAdminSession();
  setupFetch();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('loads teachers from database, supports search, and hydrates profile fields on open', async () => {
  render(<TeacherServiceBook />);
  expect(await screen.findByText('Sunita Kulkarni')).toBeTruthy();
  expect(screen.getByText('Rajesh Sharma')).toBeTruthy();

  fireEvent.change(screen.getByLabelText(/search teacher by name/i), {
    target: { value: 'Sunita' },
  });
  expect(screen.queryByText('Rajesh Sharma')).toBeNull();

  const row = screen.getByRole('row', { name: /sunita kulkarni/i });
  fireEvent.click(within(row).getByRole('button', { name: /create/i }));

  expect(await screen.findByRole('heading', { level: 3, name: 'Teacher Basic Information' })).toBeTruthy();
  expect(screen.getByLabelText('Full Name *').value).toBe('Sunita Kulkarni');
  expect(screen.getByLabelText('Mobile Number *').value).toBe('9876543210');
});

test('includes all 9 service book sections, saves, previews PDF, and submits', async () => {
  render(<TeacherServiceBook />);
  expect(await screen.findByText('Sunita Kulkarni')).toBeTruthy();

  const row = screen.getByRole('row', { name: /sunita kulkarni/i });
  fireEvent.click(within(row).getByRole('button', { name: /create/i }));

  const jumpSelect = await screen.findByLabelText('Jump to section');
  const optionTexts = Array.from(jumpSelect.options).map((o) => o.text);
  expect(optionTexts).toEqual([
    expect.stringContaining('Teacher Basic Information'),
    expect.stringContaining('Educational Qualification'),
    expect.stringContaining('Appointment Details'),
    expect.stringContaining('Service Record'),
    expect.stringContaining('Leave Record'),
    expect.stringContaining('Training & Certificates'),
    expect.stringContaining('Document Management'),
    expect.stringContaining('Promotion & Transfer Record'),
    expect.stringContaining('Teacher Reports'),
  ]);

  fireEvent.change(jumpSelect, { target: { value: '4' } });
  expect(await screen.findByRole('heading', { level: 3, name: 'Leave Record' })).toBeTruthy();

  fireEvent.change(jumpSelect, { target: { value: '8' } });
  expect(await screen.findByRole('heading', { level: 3, name: 'Teacher Reports' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/principal \/ headmaster remarks/i), {
    target: { value: 'Exemplary academic leadership.' },
  });

  fireEvent.click(screen.getByRole('button', { name: /submit/i }));
  let putCall;
  await waitFor(() => {
    putCall = global.fetch.mock.calls.find(
      ([url, opts]) => opts?.method === 'PUT' && url.includes('/teacherServiceBooks/')
    );
    expect(putCall).toBeTruthy();
  });
  const savedPayload = JSON.parse(putCall[1].body);
  expect(savedPayload.status).toBe('submitted');
  expect(savedPayload.reports.headmasterRemarks).toBe('Exemplary academic leadership.');

  fireEvent.click(screen.getByRole('button', { name: /preview/i }));
  const preview = await screen.findByRole('dialog', { name: /teacher service book preview/i });
  expect(within(preview).getByText('Sunrise Public School')).toBeTruthy();
  expect(within(preview).getByText('शिक्षक सेवापुस्तिका')).toBeTruthy();
  expect(within(preview).getByText('Teacher Service Book')).toBeTruthy();
  expect(within(preview).getByText('Cover page')).toBeTruthy();
  expect(within(preview).getByText('Teacher Basic Information')).toBeTruthy();
  expect(within(preview).getByText('Promotion & Transfer Record')).toBeTruthy();
  expect(within(preview).getByText('Teacher Reports')).toBeTruthy();
  expect(within(preview).getByText('Teacher signature')).toBeTruthy();
  expect(within(preview).getByText('Headmaster signature')).toBeTruthy();
  expect(within(preview).getByRole('button', { name: /download pdf/i })).toBeTruthy();
  expect(within(preview).queryByRole('button', { name: /^print$/i })).toBeNull();
});

test('blocks unauthorized users when permission is not granted', () => {
  localStorage.setItem('role', 'guest');
  localStorage.setItem('selectedPages', '[]');
  render(<TeacherServiceBook />);
  expect(screen.getByText('Access not granted')).toBeTruthy();
});

test('shows teachers added via Add Staff in the Teacher Service Book list', async () => {
  localStorage.setItem(
    'staffData_123456',
    JSON.stringify({
      7385026916: {
        Name: 'payal',
        Mobno: '7385026916',
        Email: 'payal@gmail.com',
      },
    })
  );
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => null }));

  render(<TeacherServiceBook />);
  expect(await screen.findByText('payal')).toBeTruthy();
  expect(screen.getByText('7385026916')).toBeTruthy();
});
