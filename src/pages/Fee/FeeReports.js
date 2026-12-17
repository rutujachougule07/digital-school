import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { buildFeeReportLedger } from './feeService';

const REPORTS = [
  'Total Fee Report',
  'Pending Fee Report',
  'Defaulter Report',
  'Daily Collection Report',
  'Monthly Collection Report',
  'Class Wise Fee Report',
  'Student Fee History',
  'Fee Receipt Report',
];

const pageSize = 25;

const money = (value) => Number(value || 0).toFixed(2);

export function createReportRows(reportType, students, payments, selectedStudentSerial) {
  const total = students.reduce(
    (result, student) => ({
      assigned: result.assigned + student.totalAssigned,
      collected: result.collected + student.totalPaid,
      pending: result.pending + student.totalPending,
      fineCollected: result.fineCollected + student.totalFinePaid,
    }),
    { assigned: 0, collected: 0, pending: 0, fineCollected: 0 }
  );

  if (reportType === 'Total Fee Report') {
    return [{
      Students: students.length,
      'Total Assigned': money(total.assigned),
      'Total Collected': money(total.collected),
      'Total Pending': money(total.pending),
      'Fine Collected': money(total.fineCollected),
    }];
  }

  if (reportType === 'Pending Fee Report') {
    return students
      .filter((student) => student.totalPending > 0)
      .map((student) => ({
        'Register No': student.registerNo,
        Student: student.studentName,
        Class: student.currentClass,
        Division: student.division || '-',
        Assigned: money(student.totalAssigned),
        Collected: money(student.totalPaid),
        Pending: money(student.totalPending),
        'Fine Due': money(student.totalFineDue),
        'Fine Collected': money(student.totalFinePaid),
      }));
  }

  if (reportType === 'Defaulter Report') {
    return students
      .filter((student) => student.totalAssigned > 0 && student.totalPaid === 0)
      .map((student) => ({
        'Register No': student.registerNo,
        Student: student.studentName,
        Class: student.currentClass,
        Division: student.division || '-',
        'Total Due': money(student.totalPending),
      }));
  }

  if (reportType === 'Daily Collection Report' || reportType === 'Monthly Collection Report') {
    const groups = new Map();
    payments.forEach((payment) => {
      const date = String(payment.paymentDate || '');
      const groupKey = reportType === 'Daily Collection Report' ? date : date.slice(0, 7);
      if (!groupKey) return;
      const group = groups.get(groupKey) || { date: groupKey, amount: 0, receipts: new Set() };
      group.amount += (Number(payment.amountPaid) || 0) + (Number(payment.finePaid) || 0);
      group.receipts.add(`${payment.serialNo}__${payment.invoiceNo || payment.receiptNo}`);
      groups.set(groupKey, group);
    });
    return Array.from(groups.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((group) => ({
        [reportType === 'Daily Collection Report' ? 'Date' : 'Month']: group.date,
        'Total Collected': money(group.amount),
        Receipts: group.receipts.size,
      }));
  }

  if (reportType === 'Class Wise Fee Report') {
    const groups = new Map();
    students.forEach((student) => {
      const className = student.currentClass || 'Unknown';
      const group = groups.get(className) || { className, students: 0, assigned: 0, collected: 0, pending: 0, fineCollected: 0 };
      group.students += 1;
      group.assigned += student.totalAssigned;
      group.collected += student.totalPaid;
      group.pending += student.totalPending;
      group.fineCollected += student.totalFinePaid;
      groups.set(className, group);
    });
    return Array.from(groups.values())
      .sort((a, b) => a.className.localeCompare(b.className))
      .map((group) => ({
        Class: group.className,
        Students: group.students,
        Assigned: money(group.assigned),
        Collected: money(group.collected),
        Pending: money(group.pending),
        'Fine Collected': money(group.fineCollected),
      }));
  }

  if (reportType === 'Student Fee History') {
    const student = students.find((item) => String(item.serialNo) === String(selectedStudentSerial));
    if (!student) return [];
    return student.feeItems.map((item) => {
      const itemPayments = payments.filter(
        (payment) =>
          String(payment.serialNo) === String(student.serialNo) &&
          payment.feetype === item.feetype
      );
      return {
        'Fee Type': item.feetype,
        Assigned: money(item.amount),
        Paid: money(item.paidAmount),
        Pending: money(item.pendingAmount),
        'Due Date': item.dueDate || '-',
        'Fine Due': money(item.fineDue),
        'Fine Paid': money(item.finePaid),
        'Payment Dates': Array.from(new Set(itemPayments.map((payment) => payment.paymentDate).filter(Boolean))).join(', ') || '-',
      };
    });
  }

  if (reportType === 'Fee Receipt Report') {
    const receipts = new Map();
    payments.forEach((payment) => {
      const receiptNo = payment.receiptNo || payment.invoiceNo;
      if (receiptNo === undefined || receiptNo === null || receiptNo === '') return;
      const key = `${payment.serialNo}__${receiptNo}`;
      const receipt = receipts.get(key) || {
        serialNo: payment.serialNo,
        receiptNo,
        studentName: payment.studentName,
        registerNo: payment.registerNo,
        currentClass: payment.currentClass,
        division: payment.division,
        paymentDate: payment.paymentDate,
        amount: 0,
        details: [],
      };
      receipt.amount += (Number(payment.amountPaid) || 0) + (Number(payment.finePaid) || 0);
      receipt.details.push(payment);
      if (!receipt.paymentDate || payment.paymentDate > receipt.paymentDate) {
        receipt.paymentDate = payment.paymentDate;
      }
      receipts.set(key, receipt);
    });
    return Array.from(receipts.values())
      .sort((a, b) => String(b.paymentDate).localeCompare(String(a.paymentDate)))
      .map((receipt) => ({
        'Receipt No': receipt.receiptNo,
        'Register No': receipt.registerNo,
        Student: receipt.studentName,
        Class: receipt.currentClass,
        Division: receipt.division || '-',
        Date: receipt.paymentDate || '-',
        Amount: money(receipt.amount),
        _receipt: receipt,
      }));
  }

  return [];
}

export default function FeeReports({ visible, initialYear, udiseNumber }) {
  const [reportType, setReportType] = useState(REPORTS[0]);
  const [financialYear, setFinancialYear] = useState(initialYear || '');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedStudentSerial, setSelectedStudentSerial] = useState('');
  const [searchText, setSearchText] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [ledger, setLedger] = useState({ students: [], payments: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    if (initialYear) setFinancialYear(initialYear);
  }, [initialYear]);

  const loadLedger = useCallback(async (year) => {
    if (!year) {
      setError('Select a financial year.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await buildFeeReportLedger({ finYear: year, udiseNumber });
      setLedger(result);
    } catch (loadError) {
      console.error('Unable to load fee report data:', loadError);
      setError(loadError.message || 'Unable to load fee report data.');
    } finally {
      setLoading(false);
    }
  }, [udiseNumber]);

  useEffect(() => {
    if (visible && financialYear && !appliedFilters) {
      setAppliedFilters({
        financialYear,
        selectedClass: '',
        selectedDivision: '',
        selectedStudentSerial: '',
        searchText: '',
        fromDate: '',
        toDate: '',
      });
      loadLedger(financialYear);
    }
  }, [visible, financialYear, appliedFilters, loadLedger]);

  const classes = useMemo(
    () => Array.from(new Set(ledger.students.map((student) => student.currentClass).filter(Boolean))).sort(),
    [ledger.students]
  );
  const divisions = useMemo(
    () =>
      Array.from(
        new Set(
          ledger.students
            .filter((student) => !selectedClass || student.currentClass === selectedClass)
            .map((student) => student.division)
            .filter(Boolean)
        )
      ).sort(),
    [ledger.students, selectedClass]
  );

  const filteredStudents = useMemo(() => {
    const filters = appliedFilters || {};
    const term = String(filters.searchText || '').trim().toLowerCase();
    return ledger.students.filter((student) => {
      if (filters.selectedClass && student.currentClass !== filters.selectedClass) return false;
      if (filters.selectedDivision && student.division !== filters.selectedDivision) return false;
      if (
        filters.selectedStudentSerial &&
        String(student.serialNo) !== String(filters.selectedStudentSerial)
      ) return false;
      if (term && ![
        student.studentName,
        student.registerNo,
        student.serialNo,
      ].some((value) => String(value || '').toLowerCase().includes(term))) return false;
      return true;
    });
  }, [ledger.students, appliedFilters]);

  const visiblePayments = useMemo(() => {
    const filters = appliedFilters || {};
    const studentMap = new Map(ledger.students.map((student) => [String(student.serialNo), student]));
    const term = String(filters.searchText || '').trim().toLowerCase();
    return ledger.payments
      .map((payment) => {
        const student = studentMap.get(String(payment.serialNo));
        return {
          ...payment,
          studentName: payment.studentName || student?.studentName || '',
          registerNo: payment.registerNo || student?.registerNo || '',
          currentClass: payment.currentClass || student?.currentClass || '',
          division: payment.division || student?.division || '',
        };
      })
      .filter((payment) => {
        const date = String(payment.paymentDate || '');
        if (filters.selectedClass && payment.currentClass !== filters.selectedClass) return false;
        if (filters.selectedDivision && payment.division !== filters.selectedDivision) return false;
        if (
          filters.selectedStudentSerial &&
          String(payment.serialNo) !== String(filters.selectedStudentSerial)
        ) return false;
        if (filters.fromDate && (!date || date < filters.fromDate)) return false;
        if (filters.toDate && (!date || date > filters.toDate)) return false;
        if (![
          payment.studentName,
          payment.registerNo,
          payment.serialNo,
          payment.invoiceNo,
          payment.receiptNo,
        ].some((value) => String(value || '').toLowerCase().includes(term))) return false;
        return true;
      });
  }, [ledger.payments, ledger.students, appliedFilters]);

  const rows = useMemo(
    () => createReportRows(reportType, filteredStudents, visiblePayments, appliedFilters?.selectedStudentSerial),
    [reportType, filteredStudents, visiblePayments, appliedFilters]
  );

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [reportType, rows.length]);

  const handleSearch = async (event) => {
    event.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setError('Start date cannot be after end date.');
      return;
    }
    await loadLedger(financialYear);
    setAppliedFilters({
      financialYear,
      selectedClass,
      selectedDivision,
      selectedStudentSerial,
      searchText,
      fromDate,
      toDate,
    });
    setPage(1);
  };

  const handleReset = async () => {
    setSelectedClass('');
    setSelectedDivision('');
    setSelectedStudentSerial('');
    setSearchText('');
    setFromDate('');
    setToDate('');
    setAppliedFilters({
      financialYear,
      selectedClass: '',
      selectedDivision: '',
      selectedStudentSerial: '',
      searchText: '',
      fromDate: '',
      toDate: '',
    });
    await loadLedger(financialYear);
    setPage(1);
  };

  const exportRows = rows.map(({ _receipt, ...row }) => row);
  const downloadExcel = () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(exportRows.length ? exportRows : [{ Message: 'No records found' }]),
      'Fee Report'
    );
    XLSX.writeFile(workbook, `Fee_${reportType.replace(/\s+/g, '_')}_${financialYear}.xlsx`);
  };

  const downloadPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.text(`${reportType} — ${financialYear}`, 14, 14);
    const headers = exportRows.length ? Object.keys(exportRows[0]) : ['Message'];
    const body = exportRows.length
      ? exportRows.map((row) => headers.map((header) => String(row[header] ?? '')))
      : [['No records found']];
    autoTable(doc, { head: [headers], body, startY: 20, styles: { fontSize: 8 } });
    doc.save(`Fee_${reportType.replace(/\s+/g, '_')}_${financialYear}.pdf`);
  };

  const openReceipt = (row) => setSelectedReceipt(row._receipt);

  if (!visible) return null;

  return (
    <section
      className="fee-reports-print"
      style={{ background: '#fff', border: '1px solid #d5d9e2', borderRadius: 6, padding: 16, marginBottom: 24 }}
    >
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .fee-reports-print, .fee-reports-print * { visibility: visible !important; }
          .fee-reports-print { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; }
          .fee-report-controls, .fee-report-actions, .fee-report-pagination, .fee-report-view-button { display: none !important; }
        }
      `}</style>
      <h2 style={{ color: '#03365e', fontSize: 20, margin: '0 0 14px' }}>Fee Reports</h2>
      <form className="fee-report-controls" onSubmit={handleSearch}>
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-3">
            <label className="form-label">Report</label>
            <select className="form-select form-select-sm" value={reportType} onChange={(event) => setReportType(event.target.value)}>
              {REPORTS.map((report) => <option key={report}>{report}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label">Financial Year</label>
            <input className="form-control form-control-sm" value={financialYear} onChange={(event) => setFinancialYear(event.target.value)} list="fee-report-years" required />
            <datalist id="fee-report-years">
              {Array.from({ length: 10 }, (_, index) => {
                const start = new Date().getFullYear() - index;
                return <option key={start} value={`${start}-${start + 1}`} />;
              })}
            </datalist>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label">Class</label>
            <select className="form-select form-select-sm" value={selectedClass} onChange={(event) => { setSelectedClass(event.target.value); setSelectedDivision(''); }}>
              <option value="">All Classes</option>
              {classes.map((className) => <option key={className}>{className}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label">Division</label>
            <select className="form-select form-select-sm" value={selectedDivision} onChange={(event) => setSelectedDivision(event.target.value)}>
              <option value="">All Divisions</option>
              {divisions.map((division) => <option key={division}>{division}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label">Student</label>
            <select className="form-select form-select-sm" value={selectedStudentSerial} onChange={(event) => setSelectedStudentSerial(event.target.value)}>
              <option value="">All Students</option>
              {ledger.students.map((student) => (
                <option key={student.serialNo} value={student.serialNo}>
                  {student.registerNo} — {student.studentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-3">
            <label className="form-label">Search</label>
            <input className="form-control form-control-sm" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Student, register or receipt no." />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label">From Date</label>
            <input type="date" className="form-control form-control-sm" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label">To Date</label>
            <input type="date" className="form-control form-control-sm" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <div className="col-12 col-md-5 d-flex gap-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>Search</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReset} disabled={loading}>Reset</button>
          </div>
        </div>
      </form>

      <div className="fee-report-actions d-flex flex-wrap gap-2 my-3">
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={downloadPdf} disabled={loading}>Export PDF</button>
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={downloadExcel} disabled={loading}>Export Excel</button>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => window.print()} disabled={loading}>Print</button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {loading ? (
        <div className="text-center p-3">Loading fee report…</div>
      ) : (
        <div className="table-responsive fee-report-table-area">
          <table className="table table-bordered table-sm align-middle">
            <thead className="table-light">
              <tr>
                {(pageRows.length ? Object.keys(pageRows[0]).filter((key) => key !== '_receipt') : ['No records found']).map((header) => (
                  <th key={header}>{header}</th>
                ))}
                {reportType === 'Fee Receipt Report' && <th className="fee-report-view-button">Action</th>}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr><td colSpan={reportType === 'Fee Receipt Report' ? 2 : 1} className="text-center text-muted">No records found for the selected filters.</td></tr>
              ) : pageRows.map((row, index) => (
                <tr key={`${page}-${index}`}>
                  {Object.entries(row).filter(([key]) => key !== '_receipt').map(([key, value]) => <td key={key}>{value}</td>)}
                  {reportType === 'Fee Receipt Report' && (
                    <td className="fee-report-view-button">
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => openReceipt(row)}>View / Print</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="fee-report-pagination d-flex align-items-center justify-content-end gap-2">
        <span className="small text-muted">{rows.length} record(s) · Page {page} of {pageCount}</span>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>Next</button>
      </div>

      {selectedReceipt && (
        <div className="fee-report-receipt-overlay" role="dialog" aria-modal="true" aria-label="Fee receipt details" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="fee-report-receipt-print" style={{ width: 'min(650px, 100%)', maxHeight: '90vh', overflow: 'auto', background: '#fff', padding: 20, borderRadius: 6 }}>
            <h3 style={{ color: '#03365e', textAlign: 'center' }}>Fee Receipt</h3>
            <p><strong>Receipt No:</strong> {selectedReceipt.receiptNo} &nbsp; <strong>Date:</strong> {selectedReceipt.paymentDate || '-'}</p>
            <p><strong>Student:</strong> {selectedReceipt.studentName || '-'} &nbsp; <strong>Register No:</strong> {selectedReceipt.registerNo || '-'}</p>
            <p><strong>Class / Division:</strong> {selectedReceipt.currentClass || '-'} / {selectedReceipt.division || '-'}</p>
            <table className="table table-bordered table-sm">
              <thead><tr><th>Fee Type</th><th>Paid Amount</th></tr></thead>
              <tbody>
                {selectedReceipt.details.map((detail, index) => (
                  <tr key={`${detail.feetype}-${index}`}><td>{detail.feetype}</td><td>₹{money((Number(detail.amountPaid) || 0) + (Number(detail.finePaid) || 0))}</td></tr>
                ))}
                <tr><th>Total</th><th>₹{money(selectedReceipt.amount)}</th></tr>
              </tbody>
            </table>
            <div className="d-flex justify-content-end gap-2 fee-report-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>Print Receipt</button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setSelectedReceipt(null)}>Close</button>
            </div>
          </div>
          <style>{`
            @media print {
              .fee-reports-print > :not(.fee-report-receipt-overlay) { display: none !important; }
              .fee-report-receipt-overlay { position: absolute !important; inset: 0 !important; display: block !important; background: #fff !important; padding: 0 !important; }
              .fee-report-receipt-print { position: absolute; inset: 0 auto auto 0; width: 100% !important; max-height: none !important; overflow: visible !important; border-radius: 0 !important; }
            }
          `}</style>
        </div>
      )}
    </section>
  );
}
