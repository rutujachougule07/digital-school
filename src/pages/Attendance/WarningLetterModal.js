import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
  getLetterContent,
  buildWhatsAppMessage,
  validateWhatsAppNumber,
  updateWarningLetterDelivery,
} from './warningLetterService';

export function PrintableWarningLetter({ letter, innerRef }) {
  if (!letter) return null;
  const school = letter.schoolInfo || {};
  const monthLabel = letter.month;
  const content = getLetterContent(letter.language, {
    studentName: letter.studentName,
    parentName: letter.parentName,
    className: letter.className,
    division: letter.division,
    rollNo: letter.rollNo,
    monthLabel,
    workingDays: letter.workingDays,
    presentDays: letter.presentDays,
    absentDays: letter.absentDays,
    percentage: letter.percentage,
    requiredPercentage: letter.requiredPercentage,
    schoolName: school.schoolName || 'Digital School',
  });

  const contactParts = [school.mobileNumber, school.telephoneNumber, school.email].filter(Boolean);

  return (
    <div
      ref={innerRef}
      className="bg-white text-dark mx-auto"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '16mm 18mm',
        border: '1px solid #cbd5e1',
        boxSizing: 'border-box',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: '13.5px',
        lineHeight: 1.6,
      }}
    >
      {/* School Header */}
      <div
        className="d-flex align-items-center justify-content-between pb-3 mb-3"
        style={{ borderBottom: '2px solid rgb(3, 54, 94)' }}
      >
        <div style={{ width: '80px', textAlign: 'left' }}>
          {school.schoolLogo ? (
            <img
              src={school.schoolLogo}
              alt="School Logo"
              crossOrigin="anonymous"
              style={{ maxWidth: '72px', maxHeight: '72px', objectFit: 'contain' }}
            />
          ) : (
            <div
              className="border rounded d-flex align-items-center justify-content-center text-muted small"
              style={{ width: '68px', height: '68px', fontSize: '11px' }}
            >
              LOGO
            </div>
          )}
        </div>
        <div className="text-center flex-grow-1 px-2">
          <h3 className="mb-1 fw-bold text-uppercase" style={{ color: 'rgb(3, 54, 94)', fontSize: '20px' }}>
            {school.schoolName || 'Digital School'}
          </h3>
          {school.address && <div className="small text-secondary">{school.address}</div>}
          {contactParts.length > 0 && (
            <div className="small text-secondary">{contactParts.join(' | ')}</div>
          )}
        </div>
        <div style={{ width: '80px' }} />
      </div>

      {/* Letter Title */}
      <div className="text-center my-3">
        <span
          className="px-4 py-1 fw-bold d-inline-block rounded"
          style={{
            backgroundColor: '#eef5ff',
            color: 'rgb(3, 54, 94)',
            border: '1px solid #bfdbfe',
            fontSize: '15px',
          }}
        >
          {content.title}
        </span>
      </div>

      {/* Letter Metadata */}
      <div className="d-flex justify-content-between mb-3 small fw-semibold">
        <div>
          {content.labels.letterNo}: <span className="fw-normal">{letter.letterNumber}</span>
        </div>
        <div>
          {content.labels.date}: <span className="fw-normal">{letter.letterDate}</span>
        </div>
      </div>

      {/* Subject & Salutation */}
      <div className="fw-bold mb-3" style={{ color: 'rgb(3, 54, 94)' }}>
        {content.subject}
      </div>
      <div className="mb-3 fw-semibold">{content.salutation}</div>

      {/* Student & Attendance Summary Table */}
      <table className="table table-bordered table-sm mb-4" style={{ borderColor: '#94a3b8' }}>
        <tbody>
          <tr>
            <th className="bg-light" style={{ width: '28%' }}>{content.labels.studentName}</th>
            <td style={{ width: '22%' }}>{letter.studentName}</td>
            <th className="bg-light" style={{ width: '28%' }}>{content.labels.parentName}</th>
            <td style={{ width: '22%' }}>{letter.parentName}</td>
          </tr>
          <tr>
            <th className="bg-light">{content.labels.classDiv}</th>
            <td>{letter.className}{letter.division ? ` - ${letter.division}` : ''}</td>
            <th className="bg-light">{content.labels.rollNo}</th>
            <td>{letter.rollNo}</td>
          </tr>
          <tr>
            <th className="bg-light">{content.labels.academicYear}</th>
            <td>{letter.academicYear || 'All'}</td>
            <th className="bg-light">{content.labels.month}</th>
            <td>{letter.month}</td>
          </tr>
          <tr>
            <th className="bg-light">{content.labels.workingDays}</th>
            <td>{letter.workingDays}</td>
            <th className="bg-light">{content.labels.presentDays}</th>
            <td>{letter.presentDays}</td>
          </tr>
          <tr>
            <th className="bg-light">{content.labels.absentDays}</th>
            <td>{letter.absentDays}</td>
            <th className="bg-light">{content.labels.attendancePct}</th>
            <td className="fw-bold text-danger">{letter.percentage}%</td>
          </tr>
          <tr>
            <th className="bg-light">{content.labels.requiredPct}</th>
            <td colSpan="3" className="fw-semibold">{letter.requiredPercentage}%</td>
          </tr>
        </tbody>
      </table>

      {/* Warning Body */}
      <div className="mb-5">
        {content.body.map((paragraph, idx) => (
          <p key={idx} className="mb-3" style={{ textAlign: 'justify' }}>
            {paragraph}
          </p>
        ))}
      </div>

      {/* Signature & Stamp Footer */}
      <div className="d-flex justify-content-between align-items-end pt-4 mt-5">
        <div
          className="border rounded d-flex align-items-center justify-content-center text-muted small"
          style={{ width: '130px', height: '75px', borderStyle: 'dashed' }}
        >
          {content.stampLabel}
        </div>

        <div className="text-center" style={{ minWidth: '210px' }}>
          <div className="mb-1 fw-semibold">{content.closing}</div>
          <div style={{ height: '48px' }} className="d-flex align-items-center justify-content-center">
            {school.signature && (
              <img
                src={school.signature}
                alt="Principal Signature"
                crossOrigin="anonymous"
                style={{ maxHeight: '44px', maxWidth: '150px', objectFit: 'contain' }}
              />
            )}
          </div>
          <div style={{ borderTop: '1px solid #334155', paddingTop: '4px' }}>
            <div className="fw-bold">{school.principalName || content.principalTitle}</div>
            <div className="small text-secondary">{content.signatureLabel}</div>
            <div className="small text-secondary">{content.schoolLabel}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export async function buildLetterPdf(element) {
  const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, Math.min(pdfHeight, 297));
  return pdf;
}

export async function renderLetterElementToPdf(element, filename) {
  const pdf = await buildLetterPdf(element);
  pdf.save(filename);
}

export function printLetterElement(element, title = 'Attendance Warning Letter') {
  if (!element) return;
  const printWindow = window.open('', '_blank', 'width=900,height=1000');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" />
        <style>
          @page { size: A4; margin: 0; }
          body { margin: 0; padding: 0; background: #fff; }
        </style>
      </head>
      <body>${element.outerHTML}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 400);
}

function WarningLetterModal({ letter, show, onClose, udiseNumber, onUpdated, onNotify }) {
  const [selectedContact, setSelectedContact] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [sendingApi, setSendingApi] = useState(false);
  const letterRef = useRef(null);

  const cloudApiEndpoint = process.env.REACT_APP_WHATSAPP_API_ENDPOINT || '';

  useEffect(() => {
    if (letter) {
      const contacts = letter.parentContacts || [];
      if (contacts.length > 0) {
        setSelectedContact(contacts[0].number);
        setCustomPhone(contacts[0].number);
      } else {
        setSelectedContact('custom');
        setCustomPhone(letter.lastSentPhone || '');
      }
      setPhoneError('');
    }
  }, [letter]);

  if (!show || !letter) return null;

  const activePhone = selectedContact === 'custom' ? customPhone : selectedContact;
  const messagePreview = buildWhatsAppMessage(letter.language, {
    studentName: letter.studentName,
    className: letter.className,
    division: letter.division,
    percentage: letter.percentage,
    requiredPercentage: letter.requiredPercentage,
    schoolName: letter.schoolInfo?.schoolName || 'School',
  });

  const handleDownloadPDF = async () => {
    if (!letterRef.current) return;
    setDownloading(true);
    try {
      await renderLetterElementToPdf(
        letterRef.current,
        `Warning_Letter_${letter.studentName.replace(/\s+/g, '_')}_${letter.month}.pdf`
      );
    } catch (err) {
      console.error('PDF generation failed:', err);
      onNotify('Failed to generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    printLetterElement(letterRef.current, `Warning Letter - ${letter.studentName}`);
  };

  const handleSendWhatsApp = async () => {
    const check = validateWhatsAppNumber(activePhone);
    if (!check.valid) {
      setPhoneError(check.error);
      return;
    }
    setPhoneError('');

    const confirmed = window.confirm(
      `Share the ${letter.language} warning letter for ${letter.studentName} with ${letter.parentName} (+${check.formatted}) via WhatsApp?`
    );
    if (!confirmed) return;

    const fileName = `Warning_Letter_${letter.studentName.replace(/\s+/g, '_')}_${letter.month}.pdf`;

    try {
      // 1. Attempt direct PDF sharing via Web Share API where supported
      if (letterRef.current && navigator.share && navigator.canShare) {
        const pdf = await buildLetterPdf(letterRef.current);
        const blob = pdf.output('blob');
        const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
        if (navigator.canShare({ files: [pdfFile] })) {
          await navigator.share({
            title: `Attendance Warning Letter - ${letter.studentName}`,
            text: messagePreview,
            files: [pdfFile],
          });
          const updated = await updateWarningLetterDelivery(
            letter.id,
            {
              status: 'Opened in WhatsApp',
              method: 'Share Sheet (PDF + Message)',
              phone: check.formatted,
              note: 'Shared generated PDF via device share sheet',
            },
            udiseNumber
          );
          onUpdated(updated);
          onNotify('Shared warning letter PDF via share sheet.');
          return;
        }
      }

      // 2. Fallback when direct PDF sharing is not supported: download PDF + open WhatsApp with pre-filled message
      if (letterRef.current) {
        await renderLetterElementToPdf(letterRef.current, fileName);
      }

      const waUrl = `https://wa.me/${check.formatted}?text=${encodeURIComponent(messagePreview)}`;
      const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');

      const status = popup ? 'Opened in WhatsApp' : 'Failed';
      const note = popup
        ? 'Downloaded PDF and opened WhatsApp Web/App for manual PDF attachment'
        : 'Downloaded PDF, but browser blocked WhatsApp popup window';
      const updated = await updateWarningLetterDelivery(
        letter.id,
        { status, method: 'WhatsApp Web/App + PDF Download', phone: check.formatted, note },
        udiseNumber
      );
      onUpdated(updated);
      onNotify(
        popup
          ? 'PDF downloaded and WhatsApp opened with the pre-filled message. Attach the downloaded PDF in chat.'
          : 'PDF downloaded, but popup was blocked by browser. Allow popups to open WhatsApp.'
      );
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.error(err);
      onNotify('Failed to share warning letter on WhatsApp.');
    }
  };

  const handleSendCloudApi = async () => {
    if (!cloudApiEndpoint) return;
    const check = validateWhatsAppNumber(activePhone);
    if (!check.valid) {
      setPhoneError(check.error);
      return;
    }
    setPhoneError('');

    const confirmed = window.confirm(
      `Send official WhatsApp Business Cloud API message to +${check.formatted}?`
    );
    if (!confirmed) return;

    setSendingApi(true);
    try {
      const res = await fetch(cloudApiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          udiseNumber,
          to: check.formatted,
          letterId: letter.id,
          letterNumber: letter.letterNumber,
          language: letter.language,
          studentName: letter.studentName,
          className: letter.className,
          division: letter.division,
          percentage: letter.percentage,
          requiredPercentage: letter.requiredPercentage,
          message: messagePreview,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const updated = await updateWarningLetterDelivery(
        letter.id,
        {
          status: 'Sent',
          method: 'WhatsApp Business Cloud API',
          phone: check.formatted,
          note: data?.messageId ? `Message ID: ${data.messageId}` : 'Delivered via Cloud API',
        },
        udiseNumber
      );
      onUpdated(updated);
      onNotify('Warning message sent via WhatsApp Business Cloud API.');
    } catch (err) {
      const updated = await updateWarningLetterDelivery(
        letter.id,
        {
          status: 'Failed',
          method: 'WhatsApp Business Cloud API',
          phone: check.formatted,
          note: err.message || 'Cloud API delivery failed',
        },
        udiseNumber
      );
      onUpdated(updated);
      onNotify(`WhatsApp Cloud API failed: ${err.message}`);
    } finally {
      setSendingApi(false);
    }
  };

  const statusBadge = {
    Pending: 'bg-secondary',
    'Opened in WhatsApp': 'bg-info text-dark',
    Sent: 'bg-success',
    Failed: 'bg-danger',
  }[letter.deliveryStatus] || 'bg-secondary';

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1055, overflowY: 'auto' }}
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header bg-white">
            <div>
              <h5 className="modal-title fw-bold mb-0" style={{ color: 'rgb(3, 54, 94)' }}>
                Warning Letter Preview ({letter.letterNumber})
              </h5>
              <small className="text-muted">
                Language: {letter.language} | Delivery Status:{' '}
                <span className={`badge ${statusBadge}`}>{letter.deliveryStatus}</span>
              </small>
            </div>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>

          <div className="modal-body bg-light">
            <div className="row g-3">
              {/* Left: WhatsApp & Export Controls */}
              <div className="col-12 col-lg-4">
                <div className="card border-0 shadow-sm mb-3">
                  <div className="card-body">
                    <h6 className="fw-bold mb-3" style={{ color: 'rgb(3, 54, 94)' }}>
                      Actions &amp; WhatsApp Sharing
                    </h6>

                    <div className="d-grid gap-2 mb-3">
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={handleDownloadPDF}
                        disabled={downloading}
                      >
                        {downloading ? 'Generating PDF...' : 'Download Letter (PDF)'}
                      </button>
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={handlePrint}>
                        Print A4 Letter
                      </button>
                    </div>

                    <hr />

                    <label className="form-label small fw-semibold">Parent Registered WhatsApp Number</label>
                    <select
                      className="form-select form-select-sm mb-2"
                      value={selectedContact}
                      onChange={(e) => {
                        setSelectedContact(e.target.value);
                        setPhoneError('');
                      }}
                    >
                      {(letter.parentContacts || []).map((c) => (
                        <option key={c.digits} value={c.number}>
                          {c.label}: {c.number}
                        </option>
                      ))}
                      <option value="custom">Enter / Edit Number Manually</option>
                    </select>

                    {selectedContact === 'custom' && (
                      <input
                        type="tel"
                        className="form-control form-control-sm mb-2"
                        placeholder="Enter 10-digit mobile number"
                        value={customPhone}
                        onChange={(e) => {
                          setCustomPhone(e.target.value);
                          setPhoneError('');
                        }}
                      />
                    )}

                    {phoneError && <div className="text-danger small mb-2">{phoneError}</div>}

                    <label className="form-label small fw-semibold">Message Preview</label>
                    <textarea
                      className="form-control form-control-sm mb-3"
                      rows="7"
                      readOnly
                      value={messagePreview}
                    />

                    <div className="d-grid gap-2">
                      <button
                        type="button"
                        className="btn btn-success btn-sm fw-semibold"
                        onClick={handleSendWhatsApp}
                      >
                        Send WhatsApp
                      </button>

                      {cloudApiEndpoint ? (
                        <button
                          type="button"
                          className="btn btn-outline-success btn-sm"
                          onClick={handleSendCloudApi}
                          disabled={sendingApi}
                        >
                          {sendingApi ? 'Sending via Cloud API...' : 'Send via WhatsApp Cloud API'}
                        </button>
                      ) : (
                        <small className="text-muted">
                          Opens WhatsApp Web/App with the pre-filled message. Download the PDF above to attach it in chat.
                        </small>
                      )}
                    </div>
                  </div>
                </div>

                {/* Delivery Audit Log */}
                <div className="card border-0 shadow-sm">
                  <div className="card-body">
                    <h6 className="fw-bold mb-2" style={{ color: 'rgb(3, 54, 94)' }}>
                      Delivery Audit Log
                    </h6>
                    <div className="small" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(letter.deliveryLogs || []).map((log, idx) => (
                        <div key={idx} className="border-bottom py-1">
                          <div className="fw-semibold">
                            {log.status} <span className="text-muted fw-normal">({log.method})</span>
                          </div>
                          {log.phone && <div className="text-muted">To: +{log.phone}</div>}
                          {log.note && <div className="text-muted">{log.note}</div>}
                          <div className="text-muted" style={{ fontSize: '11px' }}>
                            {log.actor} • {new Date(log.timestamp).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: A4 Printable Preview */}
              <div className="col-12 col-lg-8">
                <div className="overflow-auto p-2 bg-secondary bg-opacity-25 rounded" style={{ maxHeight: '72vh' }}>
                  <PrintableWarningLetter letter={letter} innerRef={letterRef} />
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer bg-white">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WarningLetterModal;
