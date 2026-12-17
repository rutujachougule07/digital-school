import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Addstaff from './AddTeacher';
import TeacherServiceBook from './TeacherServiceBook';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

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

beforeEach(() => {
  localStorage.clear();
  mockNavigate.mockReset();
  global.fetch = jest.fn(async () => ({
    ok: false,
    status: 500,
    json: async () => null,
  }));
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('adds staff member into Staff Data table even when remote Firebase fails', async () => {
  localStorage.setItem('udiseNumber', '123456');
  render(<Addstaff />);

  fireEvent.change(screen.getByLabelText(/name of staff/i), {
    target: { value: 'payal' },
  });
  fireEvent.change(screen.getByLabelText(/mobile number/i), {
    target: { value: '7385026916' },
  });
  fireEvent.change(screen.getByLabelText(/email id/i), {
    target: { value: 'payal@gmail.com' },
  });

  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));

  expect(await screen.findByText('payal')).toBeTruthy();
  expect(screen.getByText('7385026916')).toBeTruthy();
  expect(screen.getByText('payal@gmail.com')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toMatch(/added successfully/i);
  expect(screen.getByLabelText(/name of staff/i).value).toBe('');
  expect(screen.getByLabelText(/mobile number/i).value).toBe('');
});

test('adds staff without udiseNumber or email and displays them in Teacher Service Book', async () => {
  localStorage.setItem('role', 'admin');
  render(<Addstaff />);

  fireEvent.change(screen.getByLabelText(/name of staff/i), {
    target: { value: 'Sneha Patil' },
  });
  fireEvent.change(screen.getByLabelText(/mobile number/i), {
    target: { value: '9822112233' },
  });
  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));

  expect(await screen.findByText('Sneha Patil')).toBeTruthy();

  render(<TeacherServiceBook />);
  expect(await screen.findByText('Sneha Patil')).toBeTruthy();
  expect(screen.getByText('9822112233')).toBeTruthy();
});

test('shows validation feedback when name or mobile number is missing', () => {
  render(<Addstaff />);
  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
  expect(screen.getByRole('status').textContent).toMatch(/staff name and mobile number/i);
});

test('supports editing and deleting a staff member cleanly', async () => {
  localStorage.setItem('udiseNumber', '123456');
  render(<Addstaff />);

  fireEvent.change(screen.getByLabelText(/name of staff/i), {
    target: { value: 'payal' },
  });
  fireEvent.change(screen.getByLabelText(/mobile number/i), {
    target: { value: '7385026916' },
  });
  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
  expect(await screen.findByText('payal')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: /^edit$/i }));
  expect(screen.getByLabelText(/name of staff/i).value).toBe('payal');

  fireEvent.change(screen.getByLabelText(/name of staff/i), {
    target: { value: 'Payal Deshmukh' },
  });
  fireEvent.change(screen.getByLabelText(/mobile number/i), {
    target: { value: '7385026999' },
  });
  fireEvent.click(screen.getByRole('button', { name: /^update$/i }));

  expect(await screen.findByText('Payal Deshmukh')).toBeTruthy();
  expect(screen.getByText('7385026999')).toBeTruthy();
  expect(screen.queryByText('7385026916')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
  await waitFor(() => {
    expect(screen.queryByText('Payal Deshmukh')).toBeNull();
  });
  expect(screen.getByText(/no staff added yet/i)).toBeTruthy();
});
