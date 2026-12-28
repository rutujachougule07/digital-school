import React, { useMemo, useRef, useState } from 'react';
import html2pdf from 'html2pdf.js';
import { FaBookOpen, FaDownload, FaTimes } from 'react-icons/fa';

const PDF_SECTIONS = [
  { key: 'teacherInfo', label: 'Teacher & School Info' },
  { key: 'objectives', label: 'Learning Objectives' },
  { key: 'methods', label: 'Teaching Methods & Aids' },
  { key: 'actualTeaching', label: 'Actual Teaching Details' },
  { key: 'homework', label: 'Classwork & Homework' },
  { key: 'outcomes', label: 'Learning Outcomes' },
  { key: 'remarks', label: 'Teacher & Principal Remarks' },
];

const REVIEW_STATUS_MAP = {
  reviewed: { label: 'Reviewed', className: 'is-reviewed' },
  needs_correction: { label: 'Needs Correction', className: 'is-correction' },
  pending: { label: 'Pending Review', className: 'is-pending' },
};

function getReviewMeta(status) {
  return REVIEW_STATUS_MAP[status] || REVIEW_STATUS_MAP.pending;
}

function summarizeList(values, emptyLabel = '—') {
  const unique = [...new Set(values.filter(Boolean))];
  if (unique.length === 0) return emptyLabel;
  if (unique.length <= 3) return unique.join(', ');
  return `${unique.slice(0, 2).join(', ')} +${unique.length - 2} more`;
}

function applyTeachingDiaryPageBreaks(documentRoot, ownerDocument, containerEl) {
  if (!documentRoot || !ownerDocument) return;
  // Force reflow after .is-pdf-export is applied
  void documentRoot.offsetHeight;

  const containerWidth = containerEl ? containerEl.getBoundingClientRect().width : 0;
  const docWidth = documentRoot.getBoundingClientRect().width;
  const refWidth = containerWidth || docWidth;
  if (!refWidth) return;

  // Matches A4 (210x297mm) with html2pdf margin: [6, 8, 8, 8]
  const contentWidthMm = 210 - 8 - 8;
  const contentHeightMm = 297 - 6 - 8;
  const pageHeight = refWidth * (contentHeightMm / contentWidthMm);
  if (!pageHeight) return;

  // Buffer accounts for minor text-height differences between DOM layout and html2canvas rendering
  const bottomGuardPx = 24;

  const insertSpacerBefore = (targetEl, elementTop) => {
    const pageOffset = elementTop % pageHeight;
    if (pageOffset < 4) return;
    const spacerHeight = Math.ceil(pageHeight - pageOffset + 4);
    const spacer = ownerDocument.createElement('div');
    spacer.className = 'td-a4-pdf-spacer';
    spacer.style.height = `${spacerHeight}px`;
    spacer.style.display = 'block';
    spacer.style.margin = '0';
    spacer.style.padding = '0';
    spacer.style.border = '0';
    targetEl.parentNode.insertBefore(spacer, targetEl);
  };

  const blocks = documentRoot.querySelectorAll('.td-a4-entry, .td-a4-footer');
  blocks.forEach((el) => {
    const rootTop = documentRoot.getBoundingClientRect().top;
    const rect = el.getBoundingClientRect();
    const elTop = rect.top - rootTop;

    if (rect.height + bottomGuardPx <= pageHeight) {
      const startPage = Math.floor(elTop / pageHeight);
      const endPage = Math.floor((elTop + rect.height + bottomGuardPx) / pageHeight);
      if (endPage !== startPage) {
        insertSpacerBefore(el, elTop);
      }
    } else {
      // If a single entry exceeds one full A4 page, break cleanly between internal blocks
      const subBlocks = el.querySelectorAll(
        '.td-a4-topic-bar, .td-a4-two-col, .td-a4-card-full'
      );
      subBlocks.forEach((sub) => {
        const currentRootTop = documentRoot.getBoundingClientRect().top;
        const subRect = sub.getBoundingClientRect();
        const subTop = subRect.top - currentRootTop;
        const startPage = Math.floor(subTop / pageHeight);
        const endPage = Math.floor((subTop + subRect.height + bottomGuardPx) / pageHeight);
        if (subRect.height + bottomGuardPx <= pageHeight && endPage !== startPage) {
          insertSpacerBefore(sub, subTop);
        }
      });
    }
  });
}

export default function TeachingDiaryPdfModal({
  open,
  onClose,
  entries = [],
  schoolInfo = {},
  schoolAddress = '',
  academicYear = '',
  defaultTeacher = '',
  teachers = [],
  isReviewer = false,
  onStatusNotice,
}) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [teacherFilter, setTeacherFilter] = useState(defaultTeacher || '');
  const [selectedSections, setSelectedSections] = useState(PDF_SECTIONS.map((s) => s.key));
  const [busy, setBusy] = useState(false);
  const [modalNotice, setModalNotice] = useState('');
  const pdfRef = useRef(null);

  const hasSection = (key) => selectedSections.includes(key);

  const toggleSection = (key) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const filteredEntries = useMemo(() => {
    return (entries || [])
      .filter((entry) => {
        if (fromDate && entry.date < fromDate) return false;
        if (toDate && entry.date > toDate) return false;
        if (
          teacherFilter &&
          !String(entry.teacherName || '')
            .toLowerCase()
            .includes(teacherFilter.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [entries, fromDate, toDate, teacherFilter]);

  const diarySummary = useMemo(() => {
    const classes = filteredEntries.map(
      (e) => `${e.className || ''}${e.division ? ` - ${e.division}` : ''}`.trim()
    );
    const subjects = filteredEntries.map((e) => e.subject);
    const reviewedCount = filteredEntries.filter((e) => e.reviewStatus === 'reviewed').length;
    const dates = filteredEntries.map((e) => e.date).filter(Boolean).sort();
    return {
      total: filteredEntries.length,
      classesLabel: summarizeList(classes),
      subjectsLabel: summarizeList(subjects),
      reviewedLabel: `${reviewedCount} / ${filteredEntries.length}`,
      dateSpan:
        dates.length > 0
          ? dates[0] === dates[dates.length - 1]
            ? dates[0]
            : `${dates[0]} to ${dates[dates.length - 1]}`
          : '—',
    };
  }, [filteredEntries]);

  if (!open) return null;

  const schoolName = schoolInfo?.schoolName || 'Digital School';
  const displayTeacher = teacherFilter || defaultTeacher || 'All Teachers';

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || busy) return;
    setBusy(true);
    setModalNotice('');
    try {
      const safeTeacher = displayTeacher.replace(/[\\/:*?"<>|]/g, '-').slice(0, 40);
      await html2pdf()
        .set({
          margin: [6, 8, 8, 8],
          filename: `Teaching-Diary-${safeTeacher}-${academicYear || 'record'}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
            scrollX: 0,
            scrollY: 0,
            onclone: (clonedDocument, clonedContainer) => {
              const docEl =
                (clonedContainer && clonedContainer.querySelector('.td-a4-doc')) ||
                clonedDocument.querySelector('.html2pdf__container .td-a4-doc') ||
                clonedDocument.querySelector('.td-a4-doc');
              if (docEl) {
                docEl.classList.add('is-pdf-export');
                applyTeachingDiaryPageBreaks(docEl, clonedDocument, clonedContainer);
              }
            },
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: [] },
        })
        .from(pdfRef.current)
        .save();
      setModalNotice('Teaching Diary PDF downloaded.');
      onStatusNotice?.('Teaching Diary PDF downloaded.');
    } catch (err) {
      console.error('Teaching Diary PDF export error:', err);
      setModalNotice(`PDF generation failed: ${err.message}`);
      onStatusNotice?.(`PDF generation failed: ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="td-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="td-modal td-modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-pdf-modal-title"
      >
        <div className="td-modal-head">
          <div>
            <h2 id="td-pdf-modal-title">Generate Complete Teaching Diary PDF</h2>
            <p>Select date range and sections to include in the printable A4 Teaching Diary.</p>
          </div>
          <button
            type="button"
            className="td-icon-close"
            aria-label="Close PDF generator"
            onClick={onClose}
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>

        <div className="td-pdf-controls">
          <label className="td-field" style={{ flex: '1 1 160px' }}>
            <span>From Date</span>
            <input
              type="date"
              aria-label="PDF From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </label>
          <label className="td-field" style={{ flex: '1 1 160px' }}>
            <span>To Date</span>
            <input
              type="date"
              aria-label="PDF To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </label>
          {isReviewer && (
            <label className="td-field" style={{ flex: '1 1 200px' }}>
              <span>Teacher</span>
              <select
                aria-label="PDF Teacher Filter"
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
              >
                <option value="">All Teachers</option>
                {teachers.map((t) => (
                  <option key={t.teacherId || t.name} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="td-pdf-section-checks" aria-label="PDF Sections">
            {PDF_SECTIONS.map((sec) => (
              <label key={sec.key} className={hasSection(sec.key) ? 'is-checked' : ''}>
                <input
                  type="checkbox"
                  checked={hasSection(sec.key)}
                  onChange={() => toggleSection(sec.key)}
                />
                <span>{sec.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="td-pdf-preview-box">
          <article className="td-a4-doc" ref={pdfRef}>
            <div className="td-a4-top-ribbon" aria-hidden="true" />

            <header className="td-a4-header">
              <div className="td-a4-school">
                {schoolInfo?.schoolLogo ? (
                  <img src={schoolInfo.schoolLogo} alt={schoolName} />
                ) : (
                  <div className="td-a4-logo-fallback" aria-hidden="true">
                    <FaBookOpen />
                  </div>
                )}
                <div className="td-a4-school-text">
                  <h1>{schoolName}</h1>
                  <p>{schoolAddress || 'School Address'}</p>
                </div>
              </div>

              <div className="td-a4-meta">
                <span className="td-a4-badge">TEACHING DIARY</span>
                <div className="td-a4-meta-list">
                  <div>
                    <span>Academic Year</span>
                    <strong>{academicYear || '—'}</strong>
                  </div>
                  {hasSection('teacherInfo') && (
                    <div>
                      <span>Teacher</span>
                      <strong>{displayTeacher}</strong>
                    </div>
                  )}
                  <div>
                    <span>Period</span>
                    <strong>
                      {fromDate || toDate
                        ? `${fromDate || 'Start'} to ${toDate || 'Present'}`
                        : diarySummary.dateSpan}
                    </strong>
                  </div>
                </div>
              </div>
            </header>

            {filteredEntries.length > 0 && (
              <div className="td-a4-summary-strip">
                <div className="td-a4-summary-item">
                  <span>Total Entries</span>
                  <strong>{diarySummary.total}</strong>
                </div>
                <div className="td-a4-summary-item">
                  <span>Classes</span>
                  <strong>{diarySummary.classesLabel}</strong>
                </div>
                <div className="td-a4-summary-item">
                  <span>Subjects</span>
                  <strong>{diarySummary.subjectsLabel}</strong>
                </div>
                <div className="td-a4-summary-item">
                  <span>Reviewed</span>
                  <strong>{diarySummary.reviewedLabel}</strong>
                </div>
              </div>
            )}

            {filteredEntries.length === 0 ? (
              <div className="td-empty">
                <strong>No teaching entries match this date range</strong>
                <span>Adjust the dates or add entries in Daily Teaching Entry.</span>
              </div>
            ) : (
              <div className="td-a4-entries-list">
                {filteredEntries.map((entry, idx) => {
                  const reviewMeta = getReviewMeta(entry.reviewStatus);
                  const classLabel = `${entry.className || '—'}${entry.division ? ` - ${entry.division}` : ''}`;

                  return (
                    <section className="td-a4-entry" key={entry.entryId || idx}>
                      <div className="td-a4-entry-banner">
                        <div className="td-a4-entry-id">
                          <span className="td-a4-entry-num">
                            #{String(idx + 1).padStart(2, '0')}
                          </span>
                          <div>
                            <strong>{entry.date || '—'}</strong>
                            <span>
                              Period {entry.periodNumber || '—'}
                              {entry.periodTime ? ` · ${entry.periodTime}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="td-a4-entry-class">
                          <strong>{classLabel}</strong>
                          <span>{entry.subject || '—'}</span>
                        </div>

                        <div className="td-a4-entry-right">
                          {hasSection('teacherInfo') && (
                            <span className="td-a4-entry-teacher">
                              {entry.teacherName || '—'}
                            </span>
                          )}
                          <span className={`td-a4-status-pill ${reviewMeta.className}`}>
                            {reviewMeta.label}
                          </span>
                        </div>
                      </div>

                      <div className="td-a4-topic-bar">
                        <div className="td-a4-topic-main">
                          <span className="td-a4-block-label">Chapter &amp; Topic</span>
                          <div className="td-a4-topic-title">
                            <strong>{entry.chapterName || '—'}</strong>
                            {entry.topicName && (
                              <span className="td-a4-topic-sep"> — {entry.topicName}</span>
                            )}
                            {entry.subtopic && (
                              <span className="td-a4-subtopic"> ({entry.subtopic})</span>
                            )}
                          </div>
                        </div>
                        <div className="td-a4-topic-chips">
                          {hasSection('methods') && entry.teachingDuration && (
                            <span className="td-a4-chip">{entry.teachingDuration}</span>
                          )}
                          {entry.syllabusCompleted && (
                            <span className="td-a4-chip is-accent">Syllabus Completed</span>
                          )}
                        </div>
                      </div>

                      <div className="td-a4-entry-body">
                        {(hasSection('objectives') || hasSection('methods')) && (
                          <div className="td-a4-two-col">
                            {hasSection('objectives') && (
                              <div className="td-a4-card">
                                <span className="td-a4-block-label">Learning Objectives</span>
                                <p className="td-a4-card-text">
                                  {entry.learningObjectives || '—'}
                                </p>
                              </div>
                            )}
                            {hasSection('methods') && (
                              <div className="td-a4-card">
                                <span className="td-a4-block-label">
                                  Teaching Method &amp; Aids
                                </span>
                                <div className="td-a4-kv-list">
                                  <div>
                                    <span>Method:</span>{' '}
                                    <strong>{entry.teachingMethod || '—'}</strong>
                                  </div>
                                  {entry.teachingAids && (
                                    <div>
                                      <span>Aids:</span> <strong>{entry.teachingAids}</strong>
                                    </div>
                                  )}
                                  {entry.teachingDuration && (
                                    <div>
                                      <span>Duration:</span>{' '}
                                      <strong>{entry.teachingDuration}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {hasSection('actualTeaching') && (
                          <div className="td-a4-card td-a4-card-full">
                            <div className="td-a4-card-head">
                              <span className="td-a4-block-label">Actual Teaching Details</span>
                              {entry.studentParticipation && (
                                <span className="td-a4-chip">
                                  Participation: {entry.studentParticipation}
                                </span>
                              )}
                            </div>
                            <p className="td-a4-card-text">{entry.taughtToday || '—'}</p>
                            {(entry.classroomActivities || entry.questionsAsked) && (
                              <div className="td-a4-subgrid">
                                {entry.classroomActivities && (
                                  <div className="td-a4-subbox">
                                    <span>Classroom Activities</span>
                                    <p>{entry.classroomActivities}</p>
                                  </div>
                                )}
                                {entry.questionsAsked && (
                                  <div className="td-a4-subbox">
                                    <span>Questions Asked</span>
                                    <p>{entry.questionsAsked}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {hasSection('homework') && (
                          <div className="td-a4-two-col">
                            <div className="td-a4-card">
                              <span className="td-a4-block-label">Classwork</span>
                              <p className="td-a4-card-text">
                                {entry.classworkDetails || '—'}
                              </p>
                            </div>
                            <div className="td-a4-card">
                              <div className="td-a4-card-head">
                                <span className="td-a4-block-label">Homework</span>
                                {entry.homeworkSubmissionDate && (
                                  <span className="td-a4-chip">
                                    Due: {entry.homeworkSubmissionDate}
                                  </span>
                                )}
                              </div>
                              <p className="td-a4-card-text">
                                {entry.homeworkDetails || '—'}
                              </p>
                            </div>
                          </div>
                        )}

                        {(hasSection('outcomes') || hasSection('remarks')) && (
                          <div className="td-a4-two-col">
                            {hasSection('outcomes') && (
                              <div className="td-a4-card">
                                <span className="td-a4-block-label">Learning Outcomes</span>
                                <p className="td-a4-card-text">
                                  {entry.learningOutcomes || '—'}
                                </p>
                                {entry.difficultiesFaced && (
                                  <div className="td-a4-inline-note">
                                    <span>Difficulties Faced:</span> {entry.difficultiesFaced}
                                  </div>
                                )}
                              </div>
                            )}
                            {hasSection('remarks') && (
                              <div className="td-a4-card">
                                <span className="td-a4-block-label">Remarks &amp; Review</span>
                                <div className="td-a4-kv-list">
                                  <div>
                                    <span>Teacher Remarks:</span>{' '}
                                    <strong>{entry.teacherRemarks || '—'}</strong>
                                  </div>
                                  {entry.reviewRemarks && (
                                    <div className="td-a4-principal-note">
                                      <span>
                                        Principal Remarks ({reviewMeta.label}):
                                      </span>{' '}
                                      <strong>{entry.reviewRemarks}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            <footer className="td-a4-footer">
              <div className="td-a4-signatures">
                <div className="td-a4-sign-box">
                  <div className="td-a4-sign-line" />
                  <span>Teacher Signature</span>
                </div>
                <div className="td-a4-seal-box">
                  <span>School Seal / Date</span>
                </div>
                <div className="td-a4-sign-box">
                  <div className="td-a4-sign-line" />
                  <span>Principal / Headmaster Signature</span>
                </div>
              </div>
              <div className="td-a4-doc-foot-note">
                <span>{schoolName} — Official Teaching Diary Record</span>
                {academicYear && <span>Academic Year {academicYear}</span>}
              </div>
            </footer>
          </article>
        </div>

        {modalNotice && (
          <div className="td-alert td-alert-info" role="status">
            <span>{modalNotice}</span>
          </div>
        )}

        <div className="td-form-actions">
          <button
            type="button"
            className="td-btn td-btn-primary"
            disabled={busy || filteredEntries.length === 0}
            onClick={handleDownloadPdf}
          >
            <FaDownload aria-hidden="true" /> {busy ? 'Generating…' : 'Download PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
