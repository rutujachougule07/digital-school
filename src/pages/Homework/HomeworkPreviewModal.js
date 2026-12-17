import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FaBookOpen,
  FaCheck,
  FaDownload,
  FaFilePdf,
  FaPaperclip,
  FaTimes,
  FaWhatsapp,
} from 'react-icons/fa';
import {
  buildHomeworkWhatsAppMessage,
  formatSchoolAddress,
  formatStudentName,
  getStudentContacts,
  sanitizeRichHtml,
  validateWhatsAppNumber,
} from './homeworkService';

function HomeworkPreviewModal({
  open,
  homework,
  schoolInfo,
  studentsBySrNo,
  isDraftPreview = false,
  busy = false,
  onAssignFromPreview,
  onClose,
  onNotify,
}) {
  const docRef = useRef(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedContact, setSelectedContact] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const assignedList = useMemo(() => {
    if (!homework) return [];
    const ids = homework.assignedStudentIds || [];
    if (ids.length) {
      return ids.map((id) => {
        const live = studentsBySrNo?.get(String(id));
        if (live) return live;
        const stored = (homework.assignedStudents || []).find(
          (item) => String(item.srNo) === String(id)
        );
        return (
          stored || {
            srNo: String(id),
            name: `Student ID ${id}`,
          }
        );
      });
    }
    return homework.assignedStudents || [];
  }, [homework, studentsBySrNo]);

  const activeShareStudent = useMemo(
    () =>
      assignedList.find((s) => String(s.srNo) === String(selectedStudentId)) ||
      assignedList[0] ||
      null,
    [assignedList, selectedStudentId]
  );

  const activeContacts = useMemo(
    () => (activeShareStudent ? getStudentContacts(activeShareStudent) : []),
    [activeShareStudent]
  );

  useEffect(() => {
    if (!open || !assignedList.length) return;
    setSelectedStudentId(String(assignedList[0].srNo));
    setShareOpen(false);
    setPhoneError('');
  }, [open, assignedList]);

  useEffect(() => {
    if (!activeShareStudent) return;
    const contacts = getStudentContacts(activeShareStudent);
    if (contacts.length > 0) {
      setSelectedContact(contacts[0].number);
      setCustomPhone(contacts[0].number);
    } else {
      setSelectedContact('custom');
      setCustomPhone('');
    }
    setPhoneError('');
  }, [activeShareStudent]);

  if (!open || !homework) return null;

  const schoolName = schoolInfo?.schoolName || 'Digital School';
  const schoolAddress = formatSchoolAddress(schoolInfo || {});
  const subjectEntries =
    Array.isArray(homework.subjectEntries) && homework.subjectEntries.length > 0
      ? homework.subjectEntries
      : null;
  const isMultiSubject = Boolean(subjectEntries && subjectEntries.length > 1);
  const safeDescriptionHtml = sanitizeRichHtml(homework.description || '');
  const studentNamesLabel =
    assignedList.length > 0
      ? assignedList.map((s) => s.studentName || formatStudentName(s)).join(', ')
      : '—';

  const handleDownloadPdf = async () => {
    if (!docRef.current || pdfBusy) return;
    setPdfBusy(true);
    try {
      const module = await import('html2pdf.js');
      const html2pdf = module.default || module;
      const safeTitle = String(homework.title || 'homework')
        .replace(/[\\/:*?"<>|]/g, '-')
        .slice(0, 50);
      await html2pdf()
        .set({
          margin: [10, 10, 12, 10],
          filename: `${safeTitle}-${homework.assignedDate || 'assignment'}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(docRef.current)
        .save();
      onNotify?.('Homework PDF downloaded successfully.', 'success');
    } catch (err) {
      console.error('Homework PDF export failed:', err);
      onNotify?.(`PDF download failed: ${err.message}`, 'error');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleShareWhatsApp = async () => {
    const rawNumber = selectedContact === 'custom' ? customPhone : selectedContact;
    const check = validateWhatsAppNumber(rawNumber);
    if (!check.valid) {
      setPhoneError(check.error);
      return;
    }
    setPhoneError('');
    const message = buildHomeworkWhatsAppMessage({
      homework,
      student: activeShareStudent,
      schoolName,
    });
    const waUrl = `https://wa.me/${check.formatted}?text=${encodeURIComponent(message)}`;
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (popup) {
      onNotify?.(
        `Opened WhatsApp for ${activeShareStudent ? formatStudentName(activeShareStudent) : 'parent'} (+${check.formatted}).`,
        'success'
      );
    } else {
      onNotify?.(
        'Popup was blocked by the browser. Please allow popups to open WhatsApp.',
        'error'
      );
    }
  };

  return (
    <div
      className="hw-modal-backdrop hw-preview-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="hw-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hw-preview-dialog-title"
      >
        <div className="hw-preview-toolbar">
          <div>
            <h2 id="hw-preview-dialog-title">Homework Preview</h2>
            <span>
              {homework.className}
              {homework.divisionName ? ` · ${homework.divisionName}` : ''} ·{' '}
              {homework.subjectName || homework.subjectId}
            </span>
          </div>
          <div className="hw-preview-actions">
            {isDraftPreview && onAssignFromPreview && (
              <button
                type="button"
                className="hw-btn hw-btn-success"
                disabled={busy}
                onClick={onAssignFromPreview}
              >
                <FaCheck aria-hidden="true" /> {busy ? 'Assigning…' : 'Assign Homework'}
              </button>
            )}
            <button
              type="button"
              className="hw-btn hw-btn-light"
              onClick={() => setShareOpen((prev) => !prev)}
            >
              <FaWhatsapp aria-hidden="true" /> Share on WhatsApp
            </button>
            <button
              type="button"
              className="hw-btn hw-btn-primary"
              disabled={pdfBusy}
              onClick={handleDownloadPdf}
            >
              <FaDownload aria-hidden="true" /> {pdfBusy ? 'Generating…' : 'Download PDF'}
            </button>
            <button
              type="button"
              className="hw-icon-btn"
              onClick={onClose}
              aria-label="Close preview"
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>
        </div>

        {shareOpen && (
          <div className="hw-wa-panel">
            <div className="hw-wa-panel-row">
              {assignedList.length > 1 && (
                <label className="hw-wa-field">
                  <span>Student</span>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                  >
                    {assignedList.map((student) => (
                      <option key={student.srNo} value={student.srNo}>
                        {student.studentName || formatStudentName(student)} (ID {student.srNo})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="hw-wa-field">
                <span>Parent WhatsApp Number</span>
                <select
                  value={selectedContact}
                  onChange={(e) => {
                    setSelectedContact(e.target.value);
                    setPhoneError('');
                  }}
                >
                  {activeContacts.map((contact) => (
                    <option key={`${contact.label}-${contact.digits}`} value={contact.number}>
                      {contact.label}: {contact.number}
                    </option>
                  ))}
                  <option value="custom">Enter another WhatsApp number</option>
                </select>
              </label>
              {selectedContact === 'custom' && (
                <label className="hw-wa-field">
                  <span>Mobile Number</span>
                  <input
                    type="tel"
                    value={customPhone}
                    onChange={(e) => {
                      setCustomPhone(e.target.value);
                      setPhoneError('');
                    }}
                    placeholder="10-digit parent mobile number"
                  />
                </label>
              )}
              <button
                type="button"
                className="hw-btn hw-btn-whatsapp"
                onClick={handleShareWhatsApp}
              >
                <FaWhatsapp aria-hidden="true" /> Send on WhatsApp
              </button>
            </div>
            {phoneError && (
              <div className="hw-inline-error" role="alert">
                {phoneError}
              </div>
            )}
          </div>
        )}

        <div className="hw-preview-scroll">
          <article className="hw-document" ref={docRef}>
            <header className="hw-doc-header">
              <div className="hw-doc-school">
                {schoolInfo?.schoolLogo ? (
                  <img src={schoolInfo.schoolLogo} alt={schoolName} className="hw-doc-logo" />
                ) : (
                  <div className="hw-doc-logo-placeholder" aria-hidden="true">
                    <FaBookOpen />
                  </div>
                )}
                <div>
                  <h1>{schoolName}</h1>
                  {schoolAddress && <p>{schoolAddress}</p>}
                </div>
              </div>
              <div className="hw-doc-badge">HOMEWORK ASSIGNMENT</div>
            </header>

            <div className="hw-doc-title-block">
              <h2>{homework.title || 'Untitled Homework'}</h2>
              {homework.topic && (
                <p className="hw-doc-topic">
                  <strong>Topic / Chapter:</strong> {homework.topic}
                </p>
              )}
            </div>

            <div className="hw-doc-meta-grid">
              <div>
                <span>Student Name(s)</span>
                <strong>{studentNamesLabel}</strong>
              </div>
              <div>
                <span>Class &amp; Division</span>
                <strong>
                  {homework.className || '—'}
                  {homework.divisionName ? ` - ${homework.divisionName}` : ''}
                </strong>
              </div>
              <div>
                <span>{isMultiSubject ? 'Subjects' : 'Subject'}</span>
                <strong>
                  {isMultiSubject
                    ? subjectEntries.map((e) => e.subjectName || e.subjectId).join(', ')
                    : homework.subjectName || homework.subjectId || '—'}
                </strong>
              </div>
              <div>
                <span>Teacher Name</span>
                <strong>{homework.assignedBy || '—'}</strong>
              </div>
              <div>
                <span>Assigned Date</span>
                <strong>{homework.assignedDate || '—'}</strong>
              </div>
              <div>
                <span>Submission Date</span>
                <strong>{homework.submissionDeadline || '—'}</strong>
              </div>
            </div>

            {isMultiSubject ? (
              <section className="hw-doc-section">
                <h3>Subject-Wise Homework Details</h3>
                <div className="hw-doc-subject-list">
                  {subjectEntries.map((entry, idx) => {
                    const entryHtml = sanitizeRichHtml(entry.description || '');
                    return (
                      <div
                        className="hw-doc-subject-card"
                        key={entry.homeworkId || `${entry.subjectName}-${idx}`}
                      >
                        <div className="hw-doc-subject-head">
                          <strong>
                            {idx + 1}. {entry.subjectName || entry.subjectId}
                          </strong>
                          {entry.topic && <span>Topic: {entry.topic}</span>}
                        </div>
                        {entryHtml && (
                          <div
                            className="hw-doc-richtext"
                            dangerouslySetInnerHTML={{ __html: entryHtml }}
                          />
                        )}
                        {entry.instructions && (
                          <p className="hw-doc-instructions">
                            <strong>Instructions:</strong> {entry.instructions}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (
              <>
                <section className="hw-doc-section">
                  <h3>Homework Description</h3>
                  {safeDescriptionHtml ? (
                    <div
                      className="hw-doc-richtext"
                      dangerouslySetInnerHTML={{ __html: safeDescriptionHtml }}
                    />
                  ) : (
                    <p className="hw-doc-muted">No description provided.</p>
                  )}
                </section>

                {homework.instructions && (
                  <section className="hw-doc-section">
                    <h3>Homework Instructions</h3>
                    <p className="hw-doc-instructions">{homework.instructions}</p>
                  </section>
                )}
              </>
            )}

            {(homework.attachments || []).length > 0 && (
              <section className="hw-doc-section">
                <h3>Reference Attachments</h3>
                <div className="hw-doc-attachments">
                  {homework.attachments.map((file, idx) => (
                    <div className="hw-doc-attachment-item" key={file.id || `${file.name}-${idx}`}>
                      {String(file.type || '').startsWith('image/') && file.dataUrl ? (
                        <figure className="hw-doc-image-preview">
                          <img src={file.dataUrl} alt={file.name} />
                          <figcaption>{file.name}</figcaption>
                        </figure>
                      ) : (
                        <div className="hw-doc-file-pill">
                          {file.type === 'application/pdf' ? (
                            <FaFilePdf aria-hidden="true" />
                          ) : (
                            <FaPaperclip aria-hidden="true" />
                          )}
                          <span>{file.name}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <footer className="hw-doc-footer">
              <span>Assigned by: {homework.assignedBy || 'Class Teacher'}</span>
              <span>Academic Year: {homework.academicYear || ''}</span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}

export default HomeworkPreviewModal;
