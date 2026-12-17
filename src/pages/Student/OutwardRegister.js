import React, { useMemo, useRef, useState } from 'react';
import {
  FaCheckCircle,
  FaDownload,
  FaEdit,
  FaEye,
  FaFileAlt,
  FaPlus,
  FaPrint,
  FaSearch,
  FaTrash,
  FaUsers,
} from 'react-icons/fa';
import './OutwardRegister.css';

const RECIPIENT_TYPES = ['Parent', 'Education Officer', 'Other School', 'Government Office', 'Other'];
const DOCUMENT_TYPES = ['Official Letter', 'Student Report', 'Certificate', 'Notice', 'Application', 'Other'];
const SENDING_MODES = ['Hand Delivery', 'Post', 'Courier', 'Email'];
const STUDENTS = [
  { id: 'std-1001', name: 'Aarav Patil', registerNumber: 'GR-2021-014', className: 'Class VIII', division: 'A' },
  { id: 'std-1002', name: 'Anaya Deshmukh', registerNumber: 'GR-2022-028', className: 'Class VII', division: 'B' },
  { id: 'std-1003', name: 'Vihaan Shinde', registerNumber: 'GR-2023-041', className: 'Class VI', division: 'A' },
  { id: 'std-1004', name: 'Ira Kulkarni', registerNumber: 'GR-2020-009', className: 'Class IX', division: 'C' },
];

function getLocalDate(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function offsetDate(date, offset) {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + offset);
  return getLocalDate(result);
}

const TODAY = getLocalDate();
const CURRENT_YEAR = TODAY.slice(0, 4);

function generateOutwardNumber(records, date = TODAY) {
  const year = date.slice(0, 4);
  const largestNumber = records.reduce((largest, record) => {
    const match = /^OUT\/(\d{4})\/(\d+)$/.exec(record.outwardNumber || '');
    return match && match[1] === year ? Math.max(largest, Number(match[2])) : largest;
  }, 0);
  return `OUT/${year}/${String(largestNumber + 1).padStart(3, '0')}`;
}

function createEmptyForm(records, date = TODAY) {
  return {
    outwardNumber: generateOutwardNumber(records, date),
    outwardDate: date,
    recipientName: '',
    recipientType: 'Parent',
    address: '',
    studentId: '',
    subject: '',
    documentType: 'Official Letter',
    purpose: '',
    sendingMode: 'Hand Delivery',
    dispatchReferenceNumber: '',
    remarks: '',
    attachmentName: '',
  };
}

const INITIAL_RECORDS = [
  {
    id: 'outward-demo-001',
    outwardNumber: `OUT/${CURRENT_YEAR}/001`,
    outwardDate: TODAY,
    recipientName: 'Mrs. Sunita Patil',
    recipientType: 'Parent',
    address: '12, Shastri Nagar, Pune, Maharashtra',
    studentId: 'std-1001',
    student: STUDENTS[0],
    subject: 'Student progress report',
    documentType: 'Student Report',
    purpose: 'Forwarding the term progress report for review.',
    sendingMode: 'Hand Delivery',
    dispatchReferenceNumber: 'HD-2026-001',
    remarks: 'Received by parent.',
    attachmentName: 'aarav-term-report.pdf',
  },
  {
    id: 'outward-demo-002',
    outwardNumber: `OUT/${CURRENT_YEAR}/002`,
    outwardDate: offsetDate(TODAY, -1),
    recipientName: 'Block Education Officer',
    recipientType: 'Education Officer',
    address: 'Block Education Office, Haveli, Pune, Maharashtra',
    studentId: '',
    student: null,
    subject: 'Submission of monthly attendance statement',
    documentType: 'Official Letter',
    purpose: 'Submitting the school attendance statement for the current month.',
    sendingMode: 'Email',
    dispatchReferenceNumber: 'MAIL-2026-118',
    remarks: 'Copy retained in the school office.',
    attachmentName: 'attendance-statement.pdf',
  },
  {
    id: 'outward-demo-003',
    outwardNumber: `OUT/${CURRENT_YEAR}/003`,
    outwardDate: offsetDate(TODAY, -8),
    recipientName: 'Green Valley Secondary School',
    recipientType: 'Other School',
    address: '45, Station Road, Satara, Maharashtra',
    studentId: 'std-1002',
    student: STUDENTS[1],
    subject: 'Transfer certificate verification',
    documentType: 'Certificate',
    purpose: 'Sending student certificate details for verification.',
    sendingMode: 'Post',
    dispatchReferenceNumber: 'POST-2026-084',
    remarks: 'Sent by registered post.',
    attachmentName: '',
  },
];

function formatDate(date) {
  if (!date) return '—';
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function openPrintWindow(title, content) {
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) return false;
  printWindow.document.open();
  printWindow.document.write(`<!doctype html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; }
          body { color: #172b45; font: 12px Arial, sans-serif; margin: 0; }
          h1 { color: #123457; font-size: 21px; margin: 0 0 5px; }
          h2 { color: #1d4c73; font-size: 15px; margin: 18px 0 8px; }
          p { color: #66788c; margin: 0 0 16px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #b9c9d8; padding: 7px; text-align: left; vertical-align: top; }
          th { background: #eaf2f9; color: #173c60; }
          .details { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .detail { border: 1px solid #d5e0ea; padding: 8px; min-height: 48px; }
          .label { color: #718198; display: block; font-size: 10px; margin-bottom: 4px; }
          .value { color: #233e58; font-weight: 600; white-space: pre-wrap; }
          .print-footer { border-top: 1px solid #d5e0ea; color: #8290a1; font-size: 10px; margin-top: 22px; padding-top: 8px; }
          tr { page-break-inside: avoid; }
        </style>
      </head>
      <body>${content}<div class="print-footer">School Outward Register · Printed ${escapeHtml(formatDate(TODAY))}</div></body>
    </html>`);
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
  return true;
}

function printRecord(record) {
  const detail = (label, value) => `<div class="detail"><span class="label">${escapeHtml(label)}</span><span class="value">${escapeHtml(value || '—')}</span></div>`;
  const studentDetails = record.student
    ? `<h2>Student details</h2><div class="details">
        ${detail('Student name', record.student.name)}
        ${detail('Register number', record.student.registerNumber)}
        ${detail('Class', record.student.className)}
        ${detail('Division', record.student.division)}
      </div>`
    : '';
  const content = `<h1>Outward Report</h1>
    <p>Outward Register Number: <strong>${escapeHtml(record.outwardNumber)}</strong> &nbsp; · &nbsp; Date: ${escapeHtml(formatDate(record.outwardDate))}</p>
    <div class="details">
      ${detail('Recipient name', record.recipientName)}
      ${detail('Recipient type', record.recipientType)}
      ${detail('Address', record.address)}
      ${detail('Subject', record.subject)}
      ${detail('Document type', record.documentType)}
      ${detail('Purpose / description', record.purpose)}
      ${detail('Sending mode', record.sendingMode)}
      ${detail('Dispatch reference number', record.dispatchReferenceNumber)}
      ${detail('Remarks', record.remarks)}
      ${detail('Attachment', record.attachmentName)}
    </div>${studentDetails}`;
  return openPrintWindow(`Outward ${record.outwardNumber}`, content);
}

function printRegister(records) {
  const rows = records.map((record) => `<tr>
    <td>${escapeHtml(record.outwardNumber)}</td>
    <td>${escapeHtml(formatDate(record.outwardDate))}</td>
    <td>${escapeHtml(record.recipientName)}</td>
    <td>${escapeHtml(record.recipientType)}</td>
    <td>${escapeHtml(record.subject)}</td>
    <td>${escapeHtml(record.documentType)}</td>
    <td>${escapeHtml(record.sendingMode)}</td>
  </tr>`).join('');
  const content = `<h1>Outward Register</h1>
    <p>Complete register · ${records.length} ${records.length === 1 ? 'record' : 'records'}</p>
    <table><thead><tr>
      <th>Outward Number</th><th>Outward Date</th><th>Recipient Name</th><th>Recipient Type</th>
      <th>Subject</th><th>Document Type</th><th>Sending Mode</th>
    </tr></thead><tbody>${rows || '<tr><td colspan="7">No outward records</td></tr>'}</tbody></table>`;
  return openPrintWindow('Outward Register', content);
}

function OutwardRegister() {
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [formData, setFormData] = useState(() => createEmptyForm(INITIAL_RECORDS));
  const [editingId, setEditingId] = useState(null);
  const [activeView, setActiveView] = useState('form');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [notice, setNotice] = useState('');
  const [searchText, setSearchText] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const attachmentInputRef = useRef(null);

  const filteredRecords = useMemo(() => records
    .filter((record) => {
      const search = searchText.trim().toLowerCase();
      const matchesSearch = !search ||
        record.outwardNumber.toLowerCase().includes(search) ||
        record.recipientName.toLowerCase().includes(search);
      return matchesSearch &&
        (!documentTypeFilter || record.documentType === documentTypeFilter) &&
        (!dateFilter || record.outwardDate === dateFilter);
    })
    .sort((a, b) => b.outwardDate.localeCompare(a.outwardDate) || b.outwardNumber.localeCompare(a.outwardNumber)),
  [records, searchText, documentTypeFilter, dateFilter]);

  const handleFieldChange = (field, value) => {
    setFormData((current) => {
      const next = { ...current, [field]: value };
      if (field === 'outwardDate' && !editingId) {
        next.outwardNumber = generateOutwardNumber(records, value);
      }
      return next;
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData(createEmptyForm(records));
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };

  const handleSave = (event) => {
    event.preventDefault();
    const requiredValues = [
      formData.outwardDate,
      formData.recipientName,
      formData.recipientType,
      formData.address,
      formData.subject,
      formData.documentType,
      formData.purpose,
      formData.sendingMode,
    ];
    if (requiredValues.some((value) => !String(value || '').trim())) {
      setNotice('Please complete all required fields before saving.');
      return;
    }

    const student = STUDENTS.find((item) => item.id === formData.studentId) || null;
    const savedRecord = {
      ...formData,
      id: editingId || `outward-${Date.now()}`,
      recipientName: formData.recipientName.trim(),
      address: formData.address.trim(),
      subject: formData.subject.trim(),
      purpose: formData.purpose.trim(),
      student,
    };
    const updatedRecords = editingId
      ? records.map((record) => record.id === editingId ? savedRecord : record)
      : [...records, savedRecord];
    setRecords(updatedRecords);
    setEditingId(null);
    setFormData(createEmptyForm(updatedRecords));
    setNotice(editingId
      ? `Outward record ${savedRecord.outwardNumber} updated.`
      : `Outward record ${savedRecord.outwardNumber} saved successfully.`);
  };

  const handleClear = () => {
    resetForm();
    setNotice('Form cleared.');
  };

  const handleCancel = () => {
    resetForm();
    setActiveView('register');
    setNotice('');
  };

  const handleEdit = (record) => {
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
    setEditingId(record.id);
    setFormData({
      ...createEmptyForm(records, record.outwardDate),
      ...record,
      studentId: record.student?.id || '',
    });
    setActiveView('form');
    setNotice('');
  };

  const handleDelete = (record) => {
    if (!window.confirm(`Delete outward record ${record.outwardNumber}?`)) return;
    const updatedRecords = records.filter((item) => item.id !== record.id);
    setRecords(updatedRecords);
    if (editingId === record.id) {
      setEditingId(null);
      setFormData(createEmptyForm(updatedRecords));
    }
    if (selectedRecord?.id === record.id) setSelectedRecord(null);
    setNotice(`Outward record ${record.outwardNumber} deleted.`);
  };

  const handleAttachment = (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) handleFieldChange('attachmentName', file.name);
  };

  const handlePrint = (record) => {
    if (!printRecord(record)) setNotice('Printing was blocked. Allow pop-ups to print this outward record.');
  };

  const handlePrintRegister = () => {
    if (!printRegister(records)) setNotice('Printing was blocked. Allow pop-ups to print the outward register.');
  };

  const resetFilters = () => {
    setSearchText('');
    setDocumentTypeFilter('');
    setDateFilter('');
  };

  return (
    <main className="main-content-of-page outward-page">
      {notice && <div className="or-notice" role="status"><FaCheckCircle aria-hidden="true" />{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}

      {activeView === 'form' ? (
        <section className="or-panel or-form-panel" aria-labelledby="outward-form-heading">
          <div className="or-panel-heading">
            <div><span className="or-section-kicker">SCHOOL CORRESPONDENCE</span><h2 id="outward-form-heading">{editingId ? 'Edit Outward Record' : 'Outward Report'}</h2><p>Enter recipient and dispatch details. Fields marked * are required.</p></div>
          </div>

          <form onSubmit={handleSave}>
            <div className="or-form-grid">
              <label className="or-field"><span>Outward Register Number</span><input aria-label="Outward Register Number" type="text" value={formData.outwardNumber} readOnly /></label>
              <label className="or-field"><span>Outward Date *</span><input aria-label="Outward Date" type="date" required value={formData.outwardDate} onChange={(event) => handleFieldChange('outwardDate', event.target.value)} /></label>
              <label className="or-field"><span>Recipient Name *</span><input aria-label="Recipient Name" type="text" required value={formData.recipientName} onChange={(event) => handleFieldChange('recipientName', event.target.value)} placeholder="Enter recipient name" /></label>
              <label className="or-field"><span>Recipient Type *</span><select aria-label="Recipient Type" required value={formData.recipientType} onChange={(event) => handleFieldChange('recipientType', event.target.value)}>{RECIPIENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label className="or-field or-field-wide"><span>Address *</span><textarea aria-label="Address" required rows="2" value={formData.address} onChange={(event) => handleFieldChange('address', event.target.value)} placeholder="Enter full postal address" /></label>
            </div>

            <div className="or-form-section-heading"><span className="or-form-section-icon"><FaUsers aria-hidden="true" /></span><div><h3>Student Details <small>Optional</small></h3><p>Select a student if this outward document is student-related.</p></div></div>
            <div className="or-form-grid">
              <label className="or-field or-field-wide"><span>Select Student</span><select aria-label="Select Student" value={formData.studentId} onChange={(event) => handleFieldChange('studentId', event.target.value)}><option value="">Not related to a student</option>{STUDENTS.map((student) => <option key={student.id} value={student.id}>{student.name} · {student.registerNumber}</option>)}</select></label>
              {formData.studentId && (() => {
                const student = STUDENTS.find((item) => item.id === formData.studentId);
                return student ? (
                  <div className="or-student-summary or-field-wide">
                    <span><small>Student Name</small><strong>{student.name}</strong></span>
                    <span><small>Register Number</small><strong>{student.registerNumber}</strong></span>
                    <span><small>Class</small><strong>{student.className}</strong></span>
                    <span><small>Division</small><strong>{student.division}</strong></span>
                  </div>
                ) : null;
              })()}
            </div>

            <div className="or-form-section-heading"><span className="or-form-section-icon"><FaFileAlt aria-hidden="true" /></span><div><h3>Document Information</h3><p>Describe the document and its dispatch details.</p></div></div>
            <div className="or-form-grid">
              <label className="or-field"><span>Subject *</span><input aria-label="Subject" type="text" required value={formData.subject} onChange={(event) => handleFieldChange('subject', event.target.value)} placeholder="Enter document subject" /></label>
              <label className="or-field"><span>Document Type *</span><select aria-label="Document Type" required value={formData.documentType} onChange={(event) => handleFieldChange('documentType', event.target.value)}>{DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label className="or-field or-field-wide"><span>Purpose / Description *</span><textarea aria-label="Purpose / Description" required rows="3" value={formData.purpose} onChange={(event) => handleFieldChange('purpose', event.target.value)} placeholder="Describe the purpose of this outward document" /></label>
              <label className="or-field"><span>Sending Mode *</span><select aria-label="Sending Mode" required value={formData.sendingMode} onChange={(event) => handleFieldChange('sendingMode', event.target.value)}>{SENDING_MODES.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
              <label className="or-field"><span>Dispatch Reference Number</span><input aria-label="Dispatch Reference Number" type="text" value={formData.dispatchReferenceNumber} onChange={(event) => handleFieldChange('dispatchReferenceNumber', event.target.value)} placeholder="Optional reference number" /></label>
              <label className="or-field"><span>Remarks</span><textarea aria-label="Remarks" rows="2" value={formData.remarks} onChange={(event) => handleFieldChange('remarks', event.target.value)} placeholder="Additional remarks (optional)" /></label>
              <label className="or-field"><span>Document Attachment</span><input ref={attachmentInputRef} aria-label="Document Attachment" type="file" accept=".pdf,image/*,application/pdf" onChange={handleAttachment} />{formData.attachmentName && <small className="or-attachment-name"><FaDownload aria-hidden="true" /> {formData.attachmentName}</small>}</label>
            </div>

            <div className="or-form-actions">
              <button type="button" className="or-button or-button-secondary" onClick={handleClear}>Clear Form</button>
              <div>
                <button type="button" className="or-button or-button-ghost" onClick={handleCancel}>Cancel</button>
                <button type="submit" className="or-button or-button-primary"><FaCheckCircle aria-hidden="true" /> {editingId ? 'Update Record' : 'Save Record'}</button>
              </div>
            </div>
          </form>
        </section>
      ) : (
      <section className="or-panel or-register-panel" aria-labelledby="outward-register-heading">
        <div className="or-panel-heading or-register-heading">
          <div><span className="or-section-kicker">OUTGOING DOCUMENTS</span><h2 id="outward-register-heading">Outward Register</h2><p>Search, filter, view and print school dispatch records.</p></div>
          <div className="or-register-actions">
            <button type="button" className="or-button or-button-outline" onClick={() => {
              resetForm();
              setActiveView('form');
            }}><FaPlus aria-hidden="true" /> New Outward Record</button>
            <button type="button" className="or-button or-button-outline" onClick={handlePrintRegister}><FaPrint aria-hidden="true" /> Print Register</button>
          </div>
        </div>

        <div className="or-filter-grid">
          <label className="or-search-field"><FaSearch aria-hidden="true" /><input aria-label="Search outward records" type="search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search number or recipient..." /></label>
          <label className="or-filter-field"><span>Document Type</span><select aria-label="Filter by Document Type" value={documentTypeFilter} onChange={(event) => setDocumentTypeFilter(event.target.value)}><option value="">All document types</option>{DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
          <label className="or-filter-field"><span>Outward Date</span><input aria-label="Filter by Date" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>
          <button type="button" className="or-button or-button-secondary or-reset-button" onClick={resetFilters}>Reset Filters</button>
        </div>

        <div className="or-table-summary"><span>{filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}</span>{filteredRecords.length !== records.length && <span>filtered from {records.length} total</span>}</div>
        <div className="or-table-wrap">
          <table className="or-table">
            <thead><tr><th>Outward Number</th><th>Outward Date</th><th>Recipient Name</th><th>Recipient Type</th><th>Subject</th><th>Document Type</th><th>Sending Mode</th><th>Action</th></tr></thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td><span className="or-register-number">{record.outwardNumber}</span></td>
                  <td>{formatDate(record.outwardDate)}</td>
                  <td><strong>{record.recipientName}</strong></td>
                  <td>{record.recipientType}</td>
                  <td className="or-subject-cell">{record.subject}</td>
                  <td><span className="or-type-badge">{record.documentType}</span></td>
                  <td>{record.sendingMode}</td>
                  <td><div className="or-row-actions">
                    <button type="button" aria-label={`View ${record.outwardNumber}`} title="View" onClick={() => setSelectedRecord(record)}><FaEye /></button>
                    <button type="button" aria-label={`Edit ${record.outwardNumber}`} title="Edit" onClick={() => handleEdit(record)}><FaEdit /></button>
                    <button type="button" aria-label={`Print ${record.outwardNumber}`} title="Print" onClick={() => handlePrint(record)}><FaPrint /></button>
                    <button type="button" className="is-delete" aria-label={`Delete ${record.outwardNumber}`} title="Delete" onClick={() => handleDelete(record)}><FaTrash /></button>
                  </div></td>
                </tr>
              ))}
              {filteredRecords.length === 0 && <tr><td colSpan="8"><div className="or-empty-state"><FaSearch aria-hidden="true" /><strong>No outward records found</strong><span>Try changing your search or filters.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {selectedRecord && (
        <div className="or-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedRecord(null);
        }}>
          <section className="or-detail-modal" role="dialog" aria-modal="true" aria-labelledby="outward-detail-heading">
            <div className="or-modal-header"><div><span className="or-section-kicker">OUTWARD REGISTER RECORD</span><h2 id="outward-detail-heading">{selectedRecord.outwardNumber}</h2><p>{formatDate(selectedRecord.outwardDate)} · {selectedRecord.documentType}</p></div><button type="button" aria-label="Close record details" onClick={() => setSelectedRecord(null)}>×</button></div>
            <div className="or-detail-grid">
              <div><span>Recipient Name</span><strong>{selectedRecord.recipientName}</strong></div>
              <div><span>Recipient Type</span><strong>{selectedRecord.recipientType}</strong></div>
              <div className="or-detail-wide"><span>Address</span><strong>{selectedRecord.address}</strong></div>
              {selectedRecord.student && <>
                <div><span>Student Name</span><strong>{selectedRecord.student.name}</strong></div>
                <div><span>Register Number</span><strong>{selectedRecord.student.registerNumber}</strong></div>
                <div><span>Class</span><strong>{selectedRecord.student.className}</strong></div>
                <div><span>Division</span><strong>{selectedRecord.student.division}</strong></div>
              </>}
              <div><span>Subject</span><strong>{selectedRecord.subject}</strong></div>
              <div><span>Document Type</span><strong>{selectedRecord.documentType}</strong></div>
              <div className="or-detail-wide"><span>Purpose / Description</span><strong>{selectedRecord.purpose}</strong></div>
              <div><span>Sending Mode</span><strong>{selectedRecord.sendingMode}</strong></div>
              <div><span>Dispatch Reference Number</span><strong>{selectedRecord.dispatchReferenceNumber || '—'}</strong></div>
              <div className="or-detail-wide"><span>Remarks</span><strong>{selectedRecord.remarks || '—'}</strong></div>
              <div className="or-detail-wide"><span>Document Attachment</span><strong>{selectedRecord.attachmentName || 'No attachment'}</strong></div>
            </div>
            <div className="or-modal-actions"><button type="button" className="or-button or-button-secondary" onClick={() => setSelectedRecord(null)}>Close</button><button type="button" className="or-button or-button-primary" onClick={() => handlePrint(selectedRecord)}><FaPrint aria-hidden="true" /> Print Record</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

export default OutwardRegister;
