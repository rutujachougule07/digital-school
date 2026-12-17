import React, { useMemo, useState } from 'react';
import {
  FaArrowRight,
  FaBullhorn,
  FaCertificate,
  FaEdit,
  FaEye,
  FaFileExcel,
  FaFilePdf,
  FaSearch,
  FaTimes,
  FaTrash,
  FaTrophy,
} from 'react-icons/fa';
import {
  RESULT_POSITIONS,
  exportEventReportExcel,
  exportEventReportPdf,
} from './academicEventData';

export default function ResultWinnersTab({
  events,
  students,
  participations,
  results,
  selectedEventId,
  onSelectEventId,
  onSaveResultRow,
  onPublishResults,
  onGenerateAllWinnerCertificates,
  onConfirm,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [viewingWinner, setViewingWinner] = useState(null);
  const [editingWinner, setEditingWinner] = useState(null);
  const [editPosition, setEditPosition] = useState('');
  const [editMarks, setEditMarks] = useState('');
  const [editRemarks, setEditRemarks] = useState('');

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  );

  const rows = useMemo(() => {
    if (!activeEvent) return [];
    const studentMap = new Map(students.map((s) => [s.id, s]));
    const resultMap = new Map(
      results.filter((r) => r.eventId === activeEvent.id).map((r) => [r.studentId, r])
    );
    const q = search.trim().toLowerCase();

    return participations
      .filter((p) => p.eventId === activeEvent.id)
      .map((p) => {
        const student = studentMap.get(p.studentId);
        if (!student) return null;
        const existing = resultMap.get(p.studentId);
        return {
          student,
          position: existing?.position || 'Participation Only',
          marks: existing?.marks || '',
          remarks: existing?.remarks || '',
          resultStatus: existing?.resultStatus || 'Pending',
        };
      })
      .filter(Boolean)
      .filter((row) => {
        if (!q) return true;
        return `${row.student.name} ${row.student.className} ${row.position}`
          .toLowerCase()
          .includes(q);
      });
  }, [activeEvent, students, participations, results, search]);

  const winnerRows = useMemo(
    () => rows.filter((r) => r.position && r.position !== 'Participation Only'),
    [rows]
  );

  const handleFieldChange = (row, patch) => {
    if (!activeEvent) return;
    onSaveResultRow({
      eventId: activeEvent.id,
      studentId: row.student.id,
      position: patch.position ?? row.position,
      marks: patch.marks ?? row.marks,
      remarks: patch.remarks ?? row.remarks,
    });
  };

  const handleExportWinners = async (format) => {
    if (!activeEvent || winnerRows.length === 0) return;
    const payload = {
      title: `${activeEvent.name} - Winner List`,
      columns: ['Position', 'Student Name', 'Roll No', 'Class / Div', 'Marks', 'Remarks'],
      rows: winnerRows.map((w) => [
        w.position,
        w.student.name,
        w.student.rollNo,
        `${w.student.className} - ${w.student.division}`,
        w.marks || '—',
        w.remarks || '—',
      ]),
    };
    if (format === 'pdf') {
      await exportEventReportPdf(payload);
      onNotify('Winner List PDF downloaded.');
    } else {
      await exportEventReportExcel(payload);
      onNotify('Winner List Excel downloaded.');
    }
  };

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Step 3: Pick Winners from Participants</h2>
            <p>
              Select positions and enter marks directly for registered participants, then publish
              or generate winner certificates.
            </p>
          </div>
          <div className="aem-row-actions">
            <button
              type="button"
              className="td-btn td-btn-success"
              disabled={rows.length === 0}
              onClick={() =>
                onConfirm({
                  title: 'Publish Winner List',
                  message: `Publish results for "${activeEvent?.name}"?`,
                  confirmLabel: 'Publish Winners',
                  onConfirm: () => onPublishResults(activeEvent.id),
                })
              }
            >
              <FaBullhorn aria-hidden="true" /> Publish Winners
            </button>
            <button
              type="button"
              className="td-btn td-btn-primary"
              disabled={rows.length === 0}
              onClick={() => onGenerateAllWinnerCertificates(activeEvent?.id)}
            >
              Next: Certificates ({winnerRows.length || rows.length}){' '}
              <FaArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="td-form-grid cols-2">
          <label className="td-field">
            <span>Selected Event</span>
            <select
              aria-label="Select Result Event"
              value={activeEvent?.id || ''}
              onChange={(e) => onSelectEventId(e.target.value)}
            >
              {events.length === 0 ? (
                <option value="">No events created yet</option>
              ) : (
                events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name} ({ev.eventDate})
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="td-field">
            <span>Search Participant</span>
            <div className="aem-input-icon">
              <FaSearch aria-hidden="true" />
              <input
                type="text"
                placeholder="Search student, class, or position..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="td-empty">
            <strong>No registered participants for this event yet</strong>
            <span>Go to Step 2 (Register Students) to add participants first.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Class / Div</th>
                  <th>Position</th>
                  <th>Marks / Score</th>
                  <th>Remarks</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.student.id}>
                    <td>
                      <strong>{row.student.name}</strong>
                      <small>Roll #{row.student.rollNo}</small>
                    </td>
                    <td>
                      {row.student.className} - {row.student.division}
                    </td>
                    <td>
                      <select
                        aria-label={`Position for ${row.student.name}`}
                        className="aem-inline-select-input"
                        value={row.position}
                        onChange={(e) => handleFieldChange(row, { position: e.target.value })}
                      >
                        {RESULT_POSITIONS.map((pos) => (
                          <option key={pos} value={pos}>
                            {pos}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        aria-label={`Marks for ${row.student.name}`}
                        className="aem-inline-input"
                        value={row.marks}
                        onChange={(e) => handleFieldChange(row, { marks: e.target.value })}
                        placeholder="e.g., 95 / 100"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        aria-label={`Remarks for ${row.student.name}`}
                        className="aem-inline-input"
                        value={row.remarks}
                        onChange={(e) => handleFieldChange(row, { remarks: e.target.value })}
                        placeholder="Optional remarks..."
                      />
                    </td>
                    <td>
                      <span
                        className={`aem-status-badge ${
                          row.resultStatus === 'Published'
                            ? 'is-completed'
                            : row.resultStatus === 'Saved'
                              ? 'is-upcoming'
                              : 'is-pending'
                        }`}
                      >
                        {row.resultStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h3>
              <FaTrophy aria-hidden="true" /> Winner List ({winnerRows.length})
            </h3>
            <p>
              Selected winners from {activeEvent?.name || 'this event'}. Generate certificates or
              download the official winner list.
            </p>
          </div>
          <div className="aem-row-actions">
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={winnerRows.length === 0}
              onClick={() => handleExportWinners('pdf')}
            >
              <FaFilePdf aria-hidden="true" /> Winner List PDF
            </button>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={winnerRows.length === 0}
              onClick={() => handleExportWinners('excel')}
            >
              <FaFileExcel aria-hidden="true" /> Excel
            </button>
            <button
              type="button"
              className="td-btn td-btn-primary td-btn-sm"
              disabled={winnerRows.length === 0}
              onClick={() => onGenerateAllWinnerCertificates(activeEvent?.id)}
            >
              <FaCertificate aria-hidden="true" /> Generate All Winner Certificates
            </button>
          </div>
        </div>

        {winnerRows.length === 0 ? (
          <div className="td-empty">
            <strong>No winners selected yet</strong>
            <span>Change any participant&apos;s Position above to Winner, Runner-up, or Third Position.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Winner Name</th>
                  <th>Class / Div</th>
                  <th>Marks</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {winnerRows.map((w) => (
                  <tr key={w.student.id}>
                    <td>
                      <span className="aem-status-badge is-winner">{w.position}</span>
                    </td>
                    <td>
                      <strong>{w.student.name}</strong>
                      <small>{w.remarks || `Roll #${w.student.rollNo}`}</small>
                    </td>
                    <td>
                      {w.student.className} - {w.student.division}
                    </td>
                    <td>{w.marks || '—'}</td>
                    <td>
                      <div className="aem-row-actions">
                        <button
                          type="button"
                          className="td-btn td-btn-light td-btn-sm"
                          aria-label={`View ${w.student.name}`}
                          onClick={() => setViewingWinner(w)}
                        >
                          <FaEye aria-hidden="true" /> View
                        </button>
                        <button
                          type="button"
                          className="td-btn td-btn-light td-btn-sm"
                          aria-label={`Edit ${w.student.name}`}
                          onClick={() => {
                            setEditingWinner(w);
                            setEditPosition(w.position);
                            setEditMarks(w.marks);
                            setEditRemarks(w.remarks);
                          }}
                        >
                          <FaEdit aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          className="td-btn td-btn-danger td-btn-sm"
                          aria-label={`Delete ${w.student.name}`}
                          onClick={() =>
                            onConfirm({
                              title: 'Remove Winner',
                              message: `Remove ${w.student.name} from this winner list? The student will remain registered for the event.`,
                              confirmLabel: 'Remove Winner',
                              onConfirm: () =>
                                handleFieldChange(w, {
                                  position: 'Participation Only',
                                  marks: '',
                                  remarks: '',
                                }),
                            })
                          }
                        >
                          <FaTrash aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {viewingWinner && (
        <div
          className="td-modal-backdrop aem-no-print"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewingWinner(null);
          }}
        >
          <div
            className="td-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Winner details for ${viewingWinner.student.name}`}
          >
            <div className="td-modal-head">
              <div>
                <h2>{viewingWinner.student.name}</h2>
                <p>Winner details for {activeEvent?.name}</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close winner details"
                onClick={() => setViewingWinner(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-form-grid cols-2">
              <div><strong>Position</strong><p>{viewingWinner.position}</p></div>
              <div><strong>Class / Division</strong><p>{viewingWinner.student.className} - {viewingWinner.student.division}</p></div>
              <div><strong>Roll No</strong><p>{viewingWinner.student.rollNo}</p></div>
              <div><strong>Marks</strong><p>{viewingWinner.marks || '—'}</p></div>
              <div className="td-field-span-2"><strong>Remarks</strong><p>{viewingWinner.remarks || '—'}</p></div>
            </div>
          </div>
        </div>
      )}

      {editingWinner && (
        <div
          className="td-modal-backdrop aem-no-print"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEditingWinner(null);
          }}
        >
          <div
            className="td-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit winner ${editingWinner.student.name}`}
          >
            <div className="td-modal-head">
              <div>
                <h2>Edit {editingWinner.student.name}</h2>
                <p>Update this student&apos;s winner details.</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close edit winner"
                onClick={() => setEditingWinner(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-form-grid cols-2">
              <label className="td-field">
                <span>Position</span>
                <select
                  aria-label="Edit winner position"
                  value={editPosition}
                  onChange={(event) => setEditPosition(event.target.value)}
                >
                  {RESULT_POSITIONS.filter((position) => position !== 'Participation Only').map((position) => (
                    <option key={position} value={position}>{position}</option>
                  ))}
                </select>
              </label>
              <label className="td-field">
                <span>Marks / Score</span>
                <input
                  aria-label="Edit winner marks"
                  value={editMarks}
                  onChange={(event) => setEditMarks(event.target.value)}
                />
              </label>
              <label className="td-field td-field-span-2">
                <span>Remarks</span>
                <input
                  aria-label="Edit winner remarks"
                  value={editRemarks}
                  onChange={(event) => setEditRemarks(event.target.value)}
                />
              </label>
            </div>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setEditingWinner(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="td-btn td-btn-primary"
                onClick={() => {
                  handleFieldChange(editingWinner, {
                    position: editPosition,
                    marks: editMarks,
                    remarks: editRemarks,
                  });
                  setEditingWinner(null);
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
