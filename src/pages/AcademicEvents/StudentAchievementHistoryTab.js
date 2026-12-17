import React, { useMemo, useState } from 'react';
import { FaAward, FaEye, FaSearch } from 'react-icons/fa';
import { ACADEMIC_YEARS, CLASS_OPTIONS, EVENT_CATEGORIES } from './academicEventData';

export default function StudentAchievementHistoryTab({
  events,
  students,
  certificates,
  onPreviewCertificate,
}) {
  const [yearFilter, setYearFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');

  const eventMap = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates
      .map((cert) => {
        const ev = eventMap.get(cert.eventId);
        const st = studentMap.get(cert.studentId);
        if (!ev || !st) return null;
        return { cert, ev, st };
      })
      .filter(Boolean)
      .filter(({ cert, ev, st }) => {
        if (yearFilter && ev.academicYear !== yearFilter) return false;
        if (categoryFilter && ev.category !== categoryFilter) return false;
        if (classFilter && st.className !== classFilter) return false;
        if (q) {
          const hay = `${st.name} ${st.className} ${ev.name} ${cert.id} ${cert.position}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [certificates, eventMap, studentMap, yearFilter, categoryFilter, classFilter, search]);

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Student Achievement History</h2>
            <p>
              Complete academic and co-curricular achievement timeline with certificate IDs and
              instant certificate previews.
            </p>
          </div>
          <span className="td-section-pill">{rows.length} Achievements</span>
        </div>

        <div className="td-form-grid">
          <label className="td-field">
            <span>Academic Year</span>
            <select
              aria-label="Achievement Academic Year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              <option value="">All Academic Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Event Category</span>
            <select
              aria-label="Achievement Event Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Class</span>
            <select
              aria-label="Achievement Class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="">All Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Search</span>
            <div className="aem-input-icon">
              <FaSearch aria-hidden="true" />
              <input
                type="text"
                aria-label="Search Achievement History"
                placeholder="Student, event, or Certificate ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="td-empty">
            <strong>No achievement records match your filters</strong>
            <span>Adjust filters or generate new certificates in Certificate Generator.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Event Name</th>
                  <th>Academic Year</th>
                  <th>Achievement</th>
                  <th>Position</th>
                  <th>Certificate ID</th>
                  <th>Certificate Preview</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ cert, ev, st }) => (
                  <tr key={cert.id}>
                    <td>
                      <strong>{st.name}</strong>
                      <small>Roll #{st.rollNo}</small>
                    </td>
                    <td>
                      {st.className} - {st.division}
                    </td>
                    <td>
                      <strong>{ev.name}</strong>
                      <small>{ev.category}</small>
                    </td>
                    <td>{ev.academicYear}</td>
                    <td>{cert.certificateType}</td>
                    <td>
                      <span className="aem-status-badge is-winner">
                        <FaAward aria-hidden="true" /> {cert.position || 'Participation'}
                      </span>
                    </td>
                    <td>
                      <code>{cert.id}</code>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="td-btn td-btn-light td-btn-sm"
                        onClick={() => onPreviewCertificate(cert)}
                      >
                        <FaEye aria-hidden="true" /> Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
