import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import DailyParipathManagement from './DailyParipathManagement';

function getSectionNavigation() {
  return within(screen.getByRole('navigation', { name: 'Daily Paripath sections' }));
}

test('shows Create Paripath first, followed by schedule and reports', () => {
  render(<DailyParipathManagement />);

  const navigation = getSectionNavigation();
  expect(navigation.getAllByRole('button')).toHaveLength(3);
  expect(navigation.getAllByRole('button').map((button) => button.textContent.trim())).toEqual([
    'Create Paripath',
    'Create Schedule',
    'Reports',
  ]);
  expect(navigation.getByRole('button', { name: 'Create Paripath' }).getAttribute('aria-current')).toBe('page');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Prayer')).toBeTruthy();
  expect(screen.getByText('National Anthem')).toBeTruthy();

  fireEvent.click(navigation.getByRole('button', { name: 'Create Schedule' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add New Activity' }));
  const dialog = screen.getByRole('dialog', { name: 'Add new activity' });
  fireEvent.change(within(dialog).getByLabelText('Activity Name'), {
    target: { value: 'Eco Club Reminder' },
  });
  fireEvent.change(within(dialog).getByLabelText('Activity Description'), {
    target: { value: 'Share the weekly eco-club reminder.' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add Activity' }));

  expect(screen.getByText('Eco Club Reminder')).toBeTruthy();
});

test('opens one content page per activity and downloads the completed Paripath', () => {
  render(<DailyParipathManagement />);
  fireEvent.change(screen.getByLabelText('Paripath date'), {
    target: { value: '2026-12-15' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Start Page-wise Entry' }));

  let wizard = screen.getByRole('dialog', { name: 'Create Daily Paripath - Prayer' });
  fireEvent.change(within(wizard).getByLabelText('Activity title'), {
    target: { value: 'Our Morning Prayer' },
  });
  fireEvent.change(within(wizard).getByLabelText('Activity content'), {
    target: { value: 'Our school prayer for the day.' },
  });
  expect(within(wizard).queryByLabelText('Paripath Date')).toBeNull();
  expect(within(wizard).queryByLabelText('Presenter students')).toBeNull();
  expect(within(wizard).queryByLabelText('Activity teacher')).toBeNull();
  expect(within(wizard).getByText('PAGE 1 OF 9')).toBeTruthy();
  fireEvent.click(within(wizard).getByRole('button', { name: 'Save & Next' }));

  for (let step = 0; step < 7; step += 1) {
    wizard = screen.getByRole('dialog');
    fireEvent.click(within(wizard).getByRole('button', { name: 'Save & Next' }));
  }

  wizard = screen.getByRole('dialog', { name: 'Create Daily Paripath - National Anthem' });
  expect(within(wizard).getByText('PAGE 9 OF 9')).toBeTruthy();
  fireEvent.click(within(wizard).getByRole('button', { name: 'Create Paripath' }));

  const generated = screen.getByRole('dialog', { name: /Generated Daily Paripath for 15 Dec 2026/ });
  expect(within(generated).getAllByRole('article')).toHaveLength(9);
  expect(within(generated).getByRole('heading', { name: 'Our Morning Prayer' })).toBeTruthy();
  expect(within(generated).getByText('Our school prayer for the day.', { selector: 'p' })).toBeTruthy();
  expect(within(generated).getByRole('button', { name: 'Download PDF' })).toBeTruthy();

  fireEvent.click(within(generated).getByRole('button', { name: 'Close generated Paripath' }));
  expect(screen.getByRole('button', { name: /view paripath created at/i })).toBeTruthy();
});

test('keeps each date schedule separate and uses the selected date for Paripath', () => {
  render(<DailyParipathManagement />);
  fireEvent.change(screen.getByLabelText('Paripath date'), {
    target: { value: '2027-01-15' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Manage Schedule' }));

  expect(screen.getByLabelText('Schedule date').value).toBe('2027-01-15');
  fireEvent.click(screen.getByRole('button', { name: 'Add New Activity' }));
  const dialog = screen.getByRole('dialog', { name: 'Add new activity' });
  fireEvent.change(within(dialog).getByLabelText('Activity Name'), {
    target: { value: 'Date-specific Assembly Note' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add Activity' }));
  expect(screen.getByText('Date-specific Assembly Note')).toBeTruthy();

  fireEvent.change(screen.getByLabelText('Schedule date'), {
    target: { value: '2027-01-16' },
  });
  expect(screen.queryByText('Date-specific Assembly Note')).toBeNull();
  fireEvent.change(screen.getByLabelText('Schedule date'), {
    target: { value: '2027-01-15' },
  });
  expect(screen.getByText('Date-specific Assembly Note')).toBeTruthy();
});

test('supports daily, monthly and custom date-range report downloads', () => {
  render(<DailyParipathManagement />);
  fireEvent.click(getSectionNavigation().getByRole('button', { name: 'Reports' }));

  expect(screen.getByRole('heading', { name: 'Daily Report' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download PDF' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Monthly Report' }));
  expect(screen.getByRole('heading', { name: 'Monthly Report' })).toBeTruthy();
  expect(screen.getByLabelText('Report month')).toBeTruthy();
  expect(screen.getByRole('table').querySelectorAll('tbody tr').length).toBeGreaterThan(9);

  fireEvent.click(screen.getByRole('button', { name: 'From Date - To Date' }));
  expect(screen.getByRole('heading', { name: 'Date Range Report' })).toBeTruthy();
  expect(screen.getByLabelText('Report from date')).toBeTruthy();
  expect(screen.getByLabelText('Report to date')).toBeTruthy();
  expect(screen.getByRole('table').querySelectorAll('tbody tr').length).toBe(9);
  expect(screen.getByRole('button', { name: 'Download PDF' }).disabled).toBe(false);
});
