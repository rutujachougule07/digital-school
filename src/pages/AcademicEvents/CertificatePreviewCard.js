import React from 'react';
import { FaAward, FaCertificate, FaGraduationCap } from 'react-icons/fa';

function interpolateBody(templateText, data) {
  const fallback =
    'For commendable achievement and securing {position} in {eventName} ({category}) held on {eventDate} during Academic Year {academicYear}.';
  const raw = templateText || fallback;
  return raw
    .replace(/\{studentName\}/g, data.studentName || 'Student Name')
    .replace(/\{position\}/g, data.position || 'Participation')
    .replace(/\{eventName\}/g, data.eventName || 'Academic Event')
    .replace(/\{category\}/g, data.category || 'Competition')
    .replace(/\{eventDate\}/g, data.eventDate || '2026-12-10')
    .replace(/\{academicYear\}/g, data.academicYear || '2026-2027')
    .replace(/\{venue\}/g, data.venue || 'School Campus');
}

export default function CertificatePreviewCard({
  template,
  schoolName = localStorage.getItem('schoolName') || 'Digital School',
  studentName = 'Student Name',
  className = '—',
  rollNo = '',
  eventName = 'Academic Event',
  category = 'Competition',
  eventDate = '',
  academicYear = '2026-2027',
  venue = 'School Campus',
  certificateType = 'Winner Certificate',
  position = 'Winner',
  organizingTeacher = 'Event Coordinator',
  certificateId = 'CERT-2026-0001',
  issuedDate = '',
  compact = false,
}) {
  const tpl = template || {};
  const variant = tpl.variant || 'gold-border';
  const primary = tpl.primaryColor || '#03365e';
  const accent = tpl.accentColor || '#c69b48';
  const bgColor = tpl.backgroundColor || '#ffffff';
  const textColor = tpl.textColor || '#0f172a';

  const bodyText = interpolateBody(tpl.bodyTemplate, {
    studentName,
    position,
    eventName,
    category,
    eventDate,
    academicYear,
    venue,
  });

  const wrapperStyle = {
    '--cert-primary': primary,
    '--cert-accent': accent,
    '--cert-bg': bgColor,
    '--cert-text': textColor,
    backgroundColor: bgColor,
    backgroundImage: tpl.backgroundImage ? `url(${tpl.backgroundImage})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };

  return (
    <div
      className={`aem-cert-sheet variant-${variant}${compact ? ' is-compact' : ''}`}
      style={wrapperStyle}
    >
      <div className="aem-cert-inner-frame">
        {variant === 'blue-gold' && (
          <div className="aem-cert-top-band" style={{ backgroundColor: primary }}>
            <span style={{ backgroundColor: accent }} />
          </div>
        )}
        {variant === 'modern-participation' && (
          <div
            className="aem-cert-modern-stripe"
            style={{ background: `linear-gradient(90deg, ${primary} 0%, ${accent} 100%)` }}
          />
        )}

        <div className="aem-cert-head">
          <div className="aem-cert-school-row">
            {tpl.schoolLogo ? (
              <img src={tpl.schoolLogo} alt={schoolName} className="aem-cert-logo" />
            ) : (
              <div
                className="aem-cert-logo-placeholder"
                style={{ borderColor: accent, color: primary }}
                aria-hidden="true"
              >
                <FaGraduationCap />
              </div>
            )}
            <div>
              <h2 style={{ color: primary }}>{schoolName}</h2>
              <p>Academic Year {academicYear} · Official Co-Curricular &amp; Academic Record</p>
            </div>
          </div>

          <div
            className="aem-cert-type-badge"
            style={{ borderColor: accent, color: primary, backgroundColor: `${accent}22` }}
          >
            <FaCertificate aria-hidden="true" />
            <span>{certificateType}</span>
          </div>
        </div>

        <div className="aem-cert-center">
          <div className="aem-cert-title" style={{ color: primary }}>
            {tpl.titleText || 'CERTIFICATE OF ACHIEVEMENT'}
          </div>
          <div className="aem-cert-subtitle" style={{ color: accent }}>
            {tpl.subtitleText || 'PROUDLY PRESENTED TO'}
          </div>

          <div className="aem-cert-student-name" style={{ color: textColor, borderBottomColor: accent }}>
            {studentName}
          </div>

          <div className="aem-cert-student-meta">
            <span>Class: {className}</span>
            {rollNo && <span>Roll No: {rollNo}</span>}
            <span>Position: {position}</span>
          </div>

          <p className="aem-cert-body" style={{ color: textColor }}>
            {bodyText}
          </p>
        </div>

        <div className="aem-cert-footer">
          <div className="aem-cert-sign-col">
            <div className="aem-cert-sign-space">
              <span className="aem-cert-organizer-name">{organizingTeacher}</span>
            </div>
            <div className="aem-cert-sign-line" style={{ borderColor: primary }} />
            <span className="aem-cert-sign-label">Event Coordinator</span>
          </div>

          <div className="aem-cert-seal-col">
            <div className="aem-cert-seal" style={{ borderColor: accent, color: primary }}>
              <FaAward aria-hidden="true" />
              <span>VERIFIED</span>
            </div>
            <small className="aem-cert-id-tag">ID: {certificateId}</small>
          </div>

          <div className="aem-cert-sign-col">
            <div className="aem-cert-sign-space">
              {tpl.signatureImage ? (
                <img
                  src={tpl.signatureImage}
                  alt="Principal Signature"
                  className="aem-cert-sig-img"
                />
              ) : (
                <span className="aem-cert-sig-script" style={{ color: primary }}>
                  Principal
                </span>
              )}
            </div>
            <div className="aem-cert-sign-line" style={{ borderColor: primary }} />
            <span className="aem-cert-sign-label">Principal / Headmaster · {issuedDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
