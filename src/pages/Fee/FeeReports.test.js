import { calculateLateFine, getInstallmentBreakdown } from './feeService';
import { createReportRows } from './FeeReports';

const sampleStudent = (overrides = {}) => ({
  serialNo: '101',
  registerNo: 'R-101',
  studentName: 'A Student',
  currentClass: 'Class I',
  division: 'A',
  totalAssigned: 100,
  totalPaid: 40,
  totalPending: 60,
  totalFineDue: 5,
  totalFinePaid: 2,
  feeItems: [{
    feetype: 'Tuition Fee',
    amount: 100,
    paidAmount: 40,
    pendingAmount: 60,
    dueDate: '2026-03-01',
    fineDue: 5,
    finePaid: 2,
  }],
  ...overrides,
});

describe('fee calculations', () => {
  test('splits installments without losing cents', () => {
    expect(getInstallmentBreakdown(100, 3)).toEqual([33.33, 33.33, 33.34]);
  });

  test('calculates fines only after the due date while a balance remains', () => {
    const fee = { dueDate: '2026-03-01', lateFine: 10, lateFinePerDay: 2, pendingAmount: 50 };
    expect(calculateLateFine(fee, '2026-03-01')).toBe(0);
    expect(calculateLateFine({ ...fee, pendingAmount: 0 }, '2026-03-04')).toBe(0);
    expect(calculateLateFine(fee, '2026-03-04')).toBe(16);
  });
});

describe('fee report rows', () => {
  test('calculates fee totals and isolates unpaid defaulters', () => {
    const students = [
      sampleStudent(),
      sampleStudent({
        serialNo: '102',
        registerNo: 'R-102',
        totalAssigned: 200,
        totalPaid: 0,
        totalPending: 200,
        totalFineDue: 0,
        totalFinePaid: 0,
      }),
    ];

    expect(createReportRows('Total Fee Report', students, [], '')[0]).toEqual({
      Students: 2,
      'Total Assigned': '300.00',
      'Total Collected': '40.00',
      'Total Pending': '260.00',
      'Fine Collected': '2.00',
    });
    expect(createReportRows('Defaulter Report', students, [], '')).toHaveLength(1);
    expect(createReportRows('Defaulter Report', students, [], '')[0]['Register No']).toBe('R-102');
  });

  test('groups payments into daily and monthly collections', () => {
    const payments = [
      { serialNo: '101', invoiceNo: '1', paymentDate: '2026-03-02', amountPaid: 25 },
      { serialNo: '101', invoiceNo: '1', paymentDate: '2026-03-02', amountPaid: 5 },
      { serialNo: '102', invoiceNo: '2', paymentDate: '2026-03-10', amountPaid: 10, finePaid: 2 },
    ];

    expect(createReportRows('Daily Collection Report', [], payments, '')).toEqual([
      { Date: '2026-03-10', 'Total Collected': '12.00', Receipts: 1 },
      { Date: '2026-03-02', 'Total Collected': '30.00', Receipts: 1 },
    ]);
    expect(createReportRows('Monthly Collection Report', [], payments, '')).toEqual([
      { Month: '2026-03', 'Total Collected': '42.00', Receipts: 2 },
    ]);
  });

  test('builds student payment history and groups receipt fee lines', () => {
    const student = sampleStudent();
    const payments = [
      { serialNo: '101', invoiceNo: '4', receiptNo: '4', feetype: 'Tuition Fee', paymentDate: '2026-03-02', amountPaid: 25 },
      { serialNo: '101', invoiceNo: '4', receiptNo: '4', feetype: 'Late Fine', paymentDate: '2026-03-02', amountPaid: 5 },
    ];

    expect(createReportRows('Student Fee History', [student], payments, '101')[0]['Payment Dates']).toBe('2026-03-02');
    const receipt = createReportRows('Fee Receipt Report', [student], payments, '')[0]._receipt;
    expect(receipt.receiptNo).toBe('4');
    expect(receipt.amount).toBe(30);
    expect(receipt.details).toHaveLength(2);
  });
});
