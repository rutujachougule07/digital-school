import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AcademicEventManagement from './AcademicEventManagement';
import Sidebar from '../../components/Sidebar';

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

function renderEventsModule(initialPath = '/academic-events/create') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/academic-events" element={<AcademicEventManagement />} />
        <Route path="/academic-events/:section" element={<AcademicEventManagement />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('language', 'English');
  localStorage.setItem('role', 'admin');
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('lists staff added in Staff Data in the organizing teacher dropdown', async () => {
  localStorage.setItem('udiseNumber', '123456');
  localStorage.setItem(
    'staffData_123456',
    JSON.stringify({
      '9876543210': {
        Name: 'Payal Wankar',
        Mobno: '9876543210',
        Email: 'payal@example.com',
      },
    })
  );
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => null,
  });

  renderEventsModule('/academic-events/create');

  const organizerSelect = screen.getByLabelText('Organizing Teacher');
  await screen.findByRole('option', { name: 'Payal Wankar' });
  fireEvent.change(organizerSelect, { target: { value: 'Payal Wankar' } });

  expect(organizerSelect.value).toBe('Payal Wankar');
});

test('event rows offer only view, edit, and delete actions', async () => {
  renderEventsModule('/academic-events/create');
  fireEvent.change(screen.getByLabelText('Event Name'), {
    target: { value: 'Reading Festival' },
  });
  fireEvent.change(screen.getByLabelText('Event Date'), {
    target: { value: '2026-12-30' },
  });
  fireEvent.change(screen.getByLabelText('Event Venue'), {
    target: { value: 'School Library' },
  });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Class V' }));
  fireEvent.click(screen.getByRole('button', { name: /^save event$/i }));

  const eventRow = await screen.findByRole('row', { name: /reading festival/i });
  const rowActions = within(eventRow).getAllByRole('button');
  expect(rowActions).toHaveLength(3);
  expect(within(eventRow).getByRole('button', { name: 'View Reading Festival' })).toBeTruthy();
  expect(within(eventRow).getByRole('button', { name: 'Edit Reading Festival' })).toBeTruthy();
  expect(within(eventRow).getByRole('button', { name: /delete reading festival/i })).toBeTruthy();
});

test('starts with no participating classes selected', () => {
  renderEventsModule('/academic-events/create');

  screen.getAllByRole('checkbox').forEach((checkbox) => {
    expect(checkbox.checked).toBe(false);
  });
});

test('loads school students and registers only students matching the selected class and division', async () => {
  localStorage.setItem('udiseNumber', '123456');
  const schoolStudents = {
    18: {
      srNo: '18',
      stdName: 'Asha',
      stdFather: 'Vijay',
      stdSurname: 'Patil',
      rollNo: '8',
      currentClass: 'Class I',
      division: 'A',
    },
    19: {
      srNo: '19',
      stdName: 'Rohan',
      stdFather: 'Anil',
      stdSurname: 'Joshi',
      rollNo: '9',
      currentClass: 'Class I',
      division: 'B',
    },
  };
  jest.spyOn(global, 'fetch').mockImplementation(async (url) => ({
    ok: true,
    json: async () => (url.includes('/studentData.json') ? schoolStudents : null),
  }));
  renderEventsModule('/academic-events/create');

  fireEvent.change(screen.getByLabelText('Event Name'), {
    target: { value: 'Reading Festival' },
  });
  fireEvent.change(screen.getByLabelText('Event Date'), {
    target: { value: '2026-12-30' },
  });
  fireEvent.change(screen.getByLabelText('Event Venue'), {
    target: { value: 'School Library' },
  });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Class I' }));
  fireEvent.click(screen.getByRole('button', { name: /save & register students/i }));

  expect(await screen.findByText(/step 2: register students for event/i)).toBeTruthy();
  expect(await screen.findByText('Select a class and division')).toBeTruthy();
  expect(screen.queryByText('Asha Vijay Patil')).toBeNull();
  fireEvent.change(screen.getByLabelText('Participation Class'), {
    target: { value: 'Class I' },
  });
  expect(screen.queryByText('Asha Vijay Patil')).toBeNull();
  fireEvent.change(screen.getByLabelText('Participation Division'), {
    target: { value: 'A' },
  });

  expect(await screen.findByText('Asha Vijay Patil')).toBeTruthy();
  expect(screen.queryByText('Rohan Anil Joshi')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Register Asha Vijay Patil' }));

  expect(
    await screen.findByRole('button', { name: /next: pick winners \(1\)/i })
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Registered Asha Vijay Patil' }).disabled).toBe(true);
});

test('starts with zero dummy records and completes 4-step workflow from scratch', async () => {
  localStorage.setItem('udiseNumber', '123456');
  const schoolStudents = {
    11: {
      srNo: '11',
      stdName: 'Payal',
      stdSurname: 'Wankar',
      rollNo: '11',
      currentClass: 'Class V',
      division: 'A',
    },
  };
  jest.spyOn(global, 'fetch').mockImplementation(async (url) => ({
    ok: true,
    json: async () => (url.includes('/studentData.json') ? schoolStudents : null),
  }));
  renderEventsModule('/academic-events');

  // Verify clean empty state with no dummy events
  expect(screen.getByText(/your events \(0\)/i)).toBeTruthy();
  expect(screen.getByText(/no events found/i)).toBeTruthy();

  // Step 1: Validate & create event, then proceed to Step 2
  fireEvent.click(screen.getByRole('button', { name: /^save event$/i }));
  expect(screen.getByText('Event Name is required.')).toBeTruthy();

  fireEvent.change(screen.getByLabelText('Event Name'), {
    target: { value: 'Inter-Class Robotics Challenge' },
  });
  fireEvent.change(screen.getByLabelText('Event Date'), {
    target: { value: '2026-12-30' },
  });
  fireEvent.change(screen.getByLabelText('Event Venue'), {
    target: { value: 'STEM Innovation Lab' },
  });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Class V' }));
  fireEvent.click(screen.getByRole('button', { name: /save & register students/i }));

  // Step 2: Filter and register a school student
  expect(await screen.findByText(/step 2: register students for event/i)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Participation Class'), {
    target: { value: 'Class V' },
  });
  expect(Array.from(screen.getByLabelText('Participation Division').options).map((option) => option.value)).toEqual([
    '',
    'A',
    'B',
    'C',
    'D',
  ]);
  expect(
    Array.from(screen.getByLabelText('Participation Division').options).map(
      (option) => option.textContent
    )
  ).toEqual(['All Divisions', 'A', 'B', 'C', 'D']);
  expect(screen.queryByLabelText('Search Participation Student')).toBeNull();
  expect(screen.queryByRole('button', { name: /select all|register selected/i })).toBeNull();
  fireEvent.change(screen.getByLabelText('Participation Division'), {
    target: { value: 'A' },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Register Payal Wankar' }));
  expect(await screen.findByRole('button', { name: /next: pick winners \(1\)/i })).toBeTruthy();

  // Proceed to Step 3: Pick winner from registered participants
  fireEvent.click(screen.getByRole('button', { name: /next: pick winners/i }));
  expect(await screen.findByText(/step 3: pick winners from participants/i)).toBeTruthy();

  fireEvent.change(screen.getByLabelText('Position for Payal Wankar'), {
    target: { value: 'Winner' },
  });
  fireEvent.change(screen.getByLabelText('Marks for Payal Wankar'), {
    target: { value: '98 / 100' },
  });

  fireEvent.click(screen.getByRole('button', { name: /^publish winners$/i }));
  const confirmDialog = await screen.findByRole('dialog', { name: /publish winner list/i });
  fireEvent.click(within(confirmDialog).getByRole('button', { name: /^publish winners$/i }));
  expect(await screen.findByText(/winner list published/i)).toBeTruthy();

  const winnerRow = screen.getByRole('row', { name: /winner payal wankar/i });
  expect(within(winnerRow).getByRole('button', { name: 'View Payal Wankar' })).toBeTruthy();
  expect(within(winnerRow).getByRole('button', { name: 'Edit Payal Wankar' })).toBeTruthy();
  expect(within(winnerRow).getByRole('button', { name: 'Delete Payal Wankar' })).toBeTruthy();
  expect(within(winnerRow).getAllByRole('button')).toHaveLength(3);

  fireEvent.click(within(winnerRow).getByRole('button', { name: 'View Payal Wankar' }));
  expect(await screen.findByRole('dialog', { name: 'Winner details for Payal Wankar' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Close winner details' }));

  fireEvent.click(within(winnerRow).getByRole('button', { name: 'Edit Payal Wankar' }));
  fireEvent.change(screen.getByLabelText('Edit winner marks'), {
    target: { value: '97 / 100' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(winnerRow.textContent).toContain('97 / 100'));

  fireEvent.click(screen.getByRole('button', { name: /generate all winner certificates/i }));
  expect(await screen.findByRole('heading', { name: 'Winners (1)' })).toBeTruthy();
  expect(screen.getByRole('row', { name: /Payal Wankar/ })).toBeTruthy();
  expect(screen.queryByLabelText('Certificate Student Scope')).toBeNull();
  expect(screen.queryByLabelText('Certificate Type')).toBeNull();
  expect(screen.queryByText('Customize Colors / Logo')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Create certificate for Payal Wankar' }));
  const templateDialog = await screen.findByRole('dialog', {
    name: 'Choose certificate template for Payal Wankar',
  });
  expect(within(templateDialog).getByRole('button', { name: /choose gold border winner certificate/i })).toBeTruthy();
  const createCertificateButton = within(templateDialog).getByRole('button', {
    name: /create certificate/i,
  });
  expect(createCertificateButton.disabled).toBe(true);
  fireEvent.click(
    within(templateDialog).getByRole('button', { name: /choose gold border winner certificate/i })
  );
  expect(createCertificateButton.disabled).toBe(false);
  fireEvent.click(createCertificateButton);
  expect(await screen.findByText('Downloaded certificate for Payal Wankar.')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: /winner list/i }));
  const updatedWinnerRow = screen.getByRole('row', { name: /winner payal wankar/i });
  fireEvent.click(within(updatedWinnerRow).getByRole('button', { name: 'Delete Payal Wankar' }));
  const removeWinnerDialog = await screen.findByRole('dialog', { name: 'Remove Winner' });
  fireEvent.click(within(removeWinnerDialog).getByRole('button', { name: 'Remove Winner' }));
  expect(await screen.findByText('No winners selected yet')).toBeTruthy();
});

test('sidebar renders Academic Event Management link without expanding subsections in sidebar', () => {
  const adminUser = {
    status:
      'DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764',
    selectedPages: [],
  };
  render(
    <MemoryRouter>
      <Sidebar user={adminUser} />
    </MemoryRouter>
  );

  const link = screen.getByRole('link', { name: /academic event management/i });
  expect(link.getAttribute('href')).toBe('/academic-events/create');
  expect(screen.queryByText('Activities Dashboard')).toBeNull();
});
