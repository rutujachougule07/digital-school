import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import OutwardRegister from './OutwardRegister';

test('saves an outward record in demo state and advances the register number', () => {
  render(<OutwardRegister />);

  const outwardNumber = screen.getByLabelText('Outward Register Number');
  expect(outwardNumber.readOnly).toBe(true);
  expect(outwardNumber.value).toMatch(/^OUT\/\d{4}\/004$/);
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByLabelText('Outward report summary')).toBeNull();

  fireEvent.change(screen.getByLabelText('Recipient Name'), { target: { value: 'Mrs. Neha Joshi' } });
  fireEvent.change(screen.getByLabelText('Address'), { target: { value: '8 School Road, Pune' } });
  fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Annual day invitation' } });
  fireEvent.change(screen.getByLabelText('Purpose / Description'), { target: { value: 'Invite the recipient to the annual day.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Record' }));

  expect(screen.getByRole('status').textContent).toContain('saved successfully');
  expect(screen.getByLabelText('Outward Register Number').value).toMatch(/^OUT\/\d{4}\/005$/);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Mrs. Neha Joshi')).toBeTruthy();
});

test('filters the register and shows saved details in the view dialog', () => {
  render(<OutwardRegister />);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  fireEvent.change(screen.getByLabelText('Search outward records'), {
    target: { value: 'Sunita Patil' },
  });
  expect(screen.getByText('Mrs. Sunita Patil')).toBeTruthy();
  expect(screen.queryByText('Block Education Officer')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: /^View OUT\// }));
  const dialog = screen.getByRole('dialog', { name: /OUT\/\d{4}\/001/ });
  expect(within(dialog).getByText('Student progress report')).toBeTruthy();
  expect(within(dialog).getByText('aarav-term-report.pdf')).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Print Record' })).toBeTruthy();

  fireEvent.click(within(dialog).getByRole('button', { name: 'Close record details' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
  expect(screen.getByText('Block Education Officer')).toBeTruthy();
});

test('shows selected student details and supports editing a register record', () => {
  render(<OutwardRegister />);

  fireEvent.change(screen.getByLabelText('Select Student'), { target: { value: 'std-1003' } });
  expect(screen.getByText('Vihaan Shinde')).toBeTruthy();
  expect(screen.getByText('GR-2023-041')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.click(screen.getAllByRole('button', { name: /^Edit OUT\// })[0]);
  fireEvent.change(screen.getByLabelText('Recipient Name'), { target: { value: 'Mrs. Sunita Patil Updated' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Record' }));

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Mrs. Sunita Patil Updated')).toBeTruthy();
  const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(screen.getAllByRole('button', { name: /^Delete OUT\// })[0]);
  expect(screen.queryByText('Mrs. Sunita Patil Updated')).toBeNull();
  confirmSpy.mockRestore();
});
