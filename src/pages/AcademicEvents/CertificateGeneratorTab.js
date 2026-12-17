import React, { useMemo, useRef, useState } from 'react';
import { FaCertificate, FaDownload, FaTimes } from 'react-icons/fa';
import CertificatePreviewCard from './CertificatePreviewCard';
import { mapPositionToCertType } from './academicEventData';

export default function CertificateGeneratorTab({
  events,
  students,
  participations,
  results,
  templates,
  selectedEventId,
  onSelectEventId,
  onRecordCertificates,
  onNotify,
}) {
  const [generatingStudentId, setGeneratingStudentId] = useState('');
  const [certificateWinner, setCertificateWinner] = useState(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const certificateRef = useRef(null);

  const activeEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  );

  const winners = useMemo(() => {
    if (!activeEvent) return [];
    const studentMap = new Map(students.map((student) => [student.id, student]));
    const resultMap = new Map(
      results
        .filter((result) => result.eventId === activeEvent.id)
        .map((result) => [result.studentId, result])
    );

    return participations
      .filter((participation) => participation.eventId === activeEvent.id)
      .map((participation) => {
        const student = studentMap.get(participation.studentId);
        const result = resultMap.get(participation.studentId);
        if (!student || !result || !result.position || result.position === 'Participation Only') {
          return null;
        }
        return {
          student,
          position: result.position,
          certificateType: mapPositionToCertType(result.position),
        };
      })
      .filter(Boolean);
  }, [activeEvent, students, participations, results]);

  const selectedTemplate = templates.find((template) => template.id === selectedTemplateId);

  const openTemplatePicker = (winner) => {
    setCertificateWinner(winner);
    setSelectedTemplateId('');
  };

  const downloadWinnerCertificate = async () => {
    const certificateElement = certificateRef.current;
    if (!activeEvent || !certificateWinner || !selectedTemplate || !certificateElement || generatingStudentId) {
      if (!selectedTemplate) onNotify('Select a certificate design first.', 'error');
      return;
    }

    setGeneratingStudentId(certificateWinner.student.id);
    try {
      const module = await import('html2pdf.js');
      const html2pdf = module.default || module;
      const safeName = `${certificateWinner.student.name}-${activeEvent.name}`
        .replace(/[\\/:*?"<>|]/g, '-')
        .slice(0, 60);
      await html2pdf()
        .set({
          margin: [6, 6, 6, 6],
          filename: `${safeName}-Certificate.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(certificateElement)
        .save();

      onRecordCertificates([
        {
          eventId: activeEvent.id,
          studentId: certificateWinner.student.id,
          certificateType: certificateWinner.certificateType,
          templateId: selectedTemplate.id,
          position: certificateWinner.position,
          issuedDate: new Date().toISOString().slice(0, 10),
        },
      ]);
      onNotify(`Downloaded certificate for ${certificateWinner.student.name}.`);
      setCertificateWinner(null);
      setSelectedTemplateId('');
    } catch (error) {
      console.error('Certificate PDF error:', error);
      onNotify(`Certificate download failed: ${error.message}`, 'error');
    } finally {
      setGeneratingStudentId('');
    }
  };

  const academicYear = activeEvent?.academicYear || '2026-2027';
  const certificateYear = academicYear.slice(0, 4);

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Step 4: Certificates</h2>
            <p>Select an event and download certificates for its winners.</p>
          </div>
        </div>

        <label className="td-field">
          <span>Selected Event</span>
          <select
            aria-label="Certificate Event"
            value={activeEvent?.id || ''}
            onChange={(event) => onSelectEventId(event.target.value)}
          >
            {events.length === 0 ? (
              <option value="">No events created yet</option>
            ) : (
              events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} ({event.eventDate})
                </option>
              ))
            )}
          </select>
        </label>

        <div className="aem-participation-student-list">
          <h3>Winners ({winners.length})</h3>
          {winners.length === 0 ? (
            <div className="td-empty">
              <strong>No winners for this event</strong>
              <span>Set winner positions in Step 3 to create their certificates.</span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Class</th>
                    <th>Roll No</th>
                    <th>Position</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {winners.map((winner) => (
                    <tr key={winner.student.id}>
                      <td><strong>{winner.student.name}</strong></td>
                      <td>{winner.student.className} - {winner.student.division}</td>
                      <td>{winner.student.rollNo}</td>
                      <td>{winner.position}</td>
                      <td>
                        <button
                          type="button"
                          className="td-btn td-btn-primary td-btn-sm"
                          aria-label={`Create certificate for ${winner.student.name}`}
                          disabled={Boolean(generatingStudentId)}
                          onClick={() => openTemplatePicker(winner)}
                        >
                          <FaCertificate aria-hidden="true" /> Create Certificate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <div className="aem-print-cert-stack" aria-hidden="true">
        {certificateWinner && selectedTemplate && (
          <div className="aem-pdf-cert-page" ref={certificateRef}>
            <CertificatePreviewCard
              template={selectedTemplate}
              studentName={certificateWinner.student.name}
              className={`${certificateWinner.student.className} - ${certificateWinner.student.division}`}
              rollNo={certificateWinner.student.rollNo}
              eventName={activeEvent?.name}
              category={activeEvent?.category}
              eventDate={activeEvent?.eventDate}
              academicYear={academicYear}
              venue={activeEvent?.venue}
              organizingTeacher={activeEvent?.organizingTeacher}
              certificateType={certificateWinner.certificateType}
              position={certificateWinner.position}
              certificateId={`CERT-${certificateYear}-${certificateWinner.student.rollNo}1`}
              issuedDate={new Date().toISOString().slice(0, 10)}
            />
          </div>
        )}
      </div>

      {certificateWinner && (
        <div
          className="td-modal-backdrop aem-no-print"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !generatingStudentId) {
              setCertificateWinner(null);
              setSelectedTemplateId('');
            }
          }}
        >
          <div
            className="td-modal td-modal-lg"
            role="dialog"
            aria-modal="true"
            aria-label={`Choose certificate template for ${certificateWinner.student.name}`}
          >
            <div className="td-modal-head">
              <div>
                <h2>Choose Certificate Template</h2>
                <p>Select a design for {certificateWinner.student.name}&apos;s {certificateWinner.position} certificate.</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close template selection"
                disabled={Boolean(generatingStudentId)}
                onClick={() => {
                  setCertificateWinner(null);
                  setSelectedTemplateId('');
                }}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="aem-template-grid">
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className={`aem-template-card aem-certificate-template-choice${selectedTemplateId === template.id ? ' is-selected' : ''}`}
                  aria-label={`Choose ${template.name}`}
                  aria-pressed={selectedTemplateId === template.id}
                  onClick={() => setSelectedTemplateId(template.id)}
                >
                  <strong>{template.name}</strong>
                  <CertificatePreviewCard
                    template={template}
                    studentName={certificateWinner.student.name}
                    className={`${certificateWinner.student.className} - ${certificateWinner.student.division}`}
                    rollNo={certificateWinner.student.rollNo}
                    eventName={activeEvent?.name}
                    category={activeEvent?.category}
                    eventDate={activeEvent?.eventDate}
                    academicYear={academicYear}
                    venue={activeEvent?.venue}
                    organizingTeacher={activeEvent?.organizingTeacher}
                    certificateType={certificateWinner.certificateType}
                    position={certificateWinner.position}
                    certificateId={`CERT-${certificateYear}-${certificateWinner.student.rollNo}1`}
                    issuedDate={new Date().toISOString().slice(0, 10)}
                    compact
                  />
                </button>
              ))}
            </div>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                disabled={Boolean(generatingStudentId)}
                onClick={() => {
                  setCertificateWinner(null);
                  setSelectedTemplateId('');
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="td-btn td-btn-primary"
                disabled={!selectedTemplateId || Boolean(generatingStudentId)}
                onClick={downloadWinnerCertificate}
              >
                <FaDownload aria-hidden="true" />{' '}
                {generatingStudentId ? 'Generating…' : 'Create Certificate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
