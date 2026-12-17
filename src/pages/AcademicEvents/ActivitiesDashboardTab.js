import React, { useMemo, useState } from 'react';
import {
  FaAward,
  FaCalendarAlt,
  FaCalendarCheck,
  FaCertificate,
  FaClock,
  FaEye,
  FaPlus,
  FaTrophy,
  FaUsers,
} from 'react-icons/fa';
import { ACADEMIC_YEARS } from './academicEventData';

export default function ActivitiesDashboardTab({
  events,
  students,
  participations,
  results,
  certificates,
  onNavigateTab,
  onQuickSelectEvent,
  onPreviewCertificate,
}) {
  const [academicYear, setAcademicYear] = useState('');

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const filteredEvents = useMemo(() => {
    if (!academicYear) return events;
    return events.filter((e) => e.academicYear === academicYear);
  }, [events, academicYear]);

  const eventMap = useMemo(() => new Map(filteredEvents.map((e) => [e.id, e])), [filteredEvents]);

  const upcomingEvents = useMemo(
    () =>
      filteredEvents.filter((e) =>
        ['Upcoming', 'Registration Open', 'Ongoing'].includes(e.status)
      ),
    [filteredEvents]
  );

  const completedEvents = useMemo(
    () => filteredEvents.filter((e) => e.status === 'Completed'),
    [filteredEvents]
  );

  const filteredParticipations = useMemo(
    () => participations.filter((p) => eventMap.has(p.eventId)),
    [participations, eventMap]
  );

  const filteredWinners = useMemo(
    () =>
      results.filter(
        (r) =>
          eventMap.has(r.eventId) &&
          r.position &&
          r.position !== 'Participation Only'
      ),
    [results, eventMap]
  );

  const filteredCertificates = useMemo(
    () => certificates.filter((c) => eventMap.has(c.eventId)),
    [certificates, eventMap]
  );

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Activities Overview</h2>
            <p>
              Real-time overview of academic events, student participation, winners, and issued
              certificates.
            </p>
          </div>
          <div className="aem-dash-toolbar">
            <label className="td-field aem-inline-select">
              <span>Academic Year</span>
              <select
                aria-label="Dashboard Academic Year Filter"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              >
                <option value="">All Academic Years</option>
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="td-btn td-btn-primary"
              onClick={() => onNavigateTab('create')}
            >
              <FaPlus aria-hidden="true" /> Create Event
            </button>
          </div>
        </div>

        <div className="aem-kpi-grid-6">
          <div className="td-kpi-card">
            <div>
              <span>Total Events</span>
              <strong>{filteredEvents.length}</strong>
              <small>{academicYear || 'All Academic Years'}</small>
            </div>
            <div className="td-kpi-icon blue" aria-hidden="true">
              <FaCalendarAlt />
            </div>
          </div>

          <div className="td-kpi-card">
            <div>
              <span>Upcoming Events</span>
              <strong>{upcomingEvents.length}</strong>
              <small>Open &amp; scheduled</small>
            </div>
            <div className="td-kpi-icon amber" aria-hidden="true">
              <FaClock />
            </div>
          </div>

          <div className="td-kpi-card">
            <div>
              <span>Completed Events</span>
              <strong>{completedEvents.length}</strong>
              <small>Concluded activities</small>
            </div>
            <div className="td-kpi-icon green" aria-hidden="true">
              <FaCalendarCheck />
            </div>
          </div>

          <div className="td-kpi-card">
            <div>
              <span>Total Participants</span>
              <strong>{filteredParticipations.length}</strong>
              <small>Registered entries</small>
            </div>
            <div className="td-kpi-icon teal" aria-hidden="true">
              <FaUsers />
            </div>
          </div>

          <div className="td-kpi-card">
            <div>
              <span>Total Winners</span>
              <strong>{filteredWinners.length}</strong>
              <small>Podium &amp; special awards</small>
            </div>
            <div className="td-kpi-icon purple" aria-hidden="true">
              <FaTrophy />
            </div>
          </div>

          <div className="td-kpi-card">
            <div>
              <span>Certificates Generated</span>
              <strong>{filteredCertificates.length}</strong>
              <small>Issued records</small>
            </div>
            <div className="td-kpi-icon blue" aria-hidden="true">
              <FaCertificate />
            </div>
          </div>
        </div>
      </section>

      <div className="aem-two-col-panels">
        <section className="td-panel">
          <div className="td-panel-head">
            <div>
              <h3>Upcoming Events</h3>
              <p>Events scheduled or currently accepting student registrations.</p>
            </div>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              onClick={() => onNavigateTab('participation')}
            >
              Register Students
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="td-empty">
              <strong>No upcoming events for this selection</strong>
              <span>Create a new event or switch the Academic Year filter.</span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date &amp; Venue</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <strong>{ev.name}</strong>
                        <small>{ev.category} · {ev.eventType}</small>
                      </td>
                      <td>
                        <div>{ev.eventDate}</div>
                        <small>{ev.venue}</small>
                      </td>
                      <td>
                        <span className="aem-status-badge is-upcoming">{ev.status}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="td-btn td-btn-light td-btn-sm"
                          onClick={() => onQuickSelectEvent(ev.id, 'participation')}
                        >
                          Participate
                        </button>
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
              <h3>Recently Completed Events</h3>
              <p>Concluded events ready for results and certificate generation.</p>
            </div>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              onClick={() => onNavigateTab('results')}
            >
              Manage Results
            </button>
          </div>

          {completedEvents.length === 0 ? (
            <div className="td-empty">
              <strong>No completed events found</strong>
              <span>Completed events will appear here once concluded.</span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Organizer</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {completedEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <strong>{ev.name}</strong>
                        <small>{ev.category} · {ev.academicYear}</small>
                      </td>
                      <td>{ev.eventDate}</td>
                      <td>{ev.organizingTeacher}</td>
                      <td>
                        <button
                          type="button"
                          className="td-btn td-btn-light td-btn-sm"
                          onClick={() => onQuickSelectEvent(ev.id, 'certificates')}
                        >
                          Certificates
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

      <div className="aem-two-col-panels">
        <section className="td-panel">
          <div className="td-panel-head">
            <div>
              <h3>Recent Winners</h3>
              <p>Latest award winners across school competitions.</p>
            </div>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              onClick={() => onNavigateTab('results')}
            >
              View All Results
            </button>
          </div>

          {filteredWinners.length === 0 ? (
            <div className="td-empty">
              <strong>No winners recorded yet</strong>
              <span>Publish competition results in Result &amp; Winners.</span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Event</th>
                    <th>Position</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWinners.slice(0, 6).map((res) => {
                    const st = studentMap.get(res.studentId);
                    const ev = eventMap.get(res.eventId);
                    return (
                      <tr key={res.id}>
                        <td>
                          <strong>{st?.name || 'Student'}</strong>
                          <small>{st ? `${st.className} - ${st.division}` : ''}</small>
                        </td>
                        <td>{ev?.name || 'Event'}</td>
                        <td>
                          <span className="aem-status-badge is-winner">
                            <FaAward aria-hidden="true" /> {res.position}
                          </span>
                        </td>
                        <td>{res.marks || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="td-panel">
          <div className="td-panel-head">
            <div>
              <h3>Recent Certificates</h3>
              <p>Recently generated student certificates ready for preview or print.</p>
            </div>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              onClick={() => onNavigateTab('achievements')}
            >
              Achievement History
            </button>
          </div>

          {filteredCertificates.length === 0 ? (
            <div className="td-empty">
              <strong>No certificates generated yet</strong>
              <span>Generate individual or bulk certificates in Certificate Generator.</span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Certificate ID</th>
                    <th>Student &amp; Event</th>
                    <th>Type</th>
                    <th>Preview</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCertificates.slice(0, 6).map((cert) => {
                    const st = studentMap.get(cert.studentId);
                    const ev = eventMap.get(cert.eventId);
                    return (
                      <tr key={cert.id}>
                        <td>
                          <code>{cert.id}</code>
                          <small>{cert.issuedDate}</small>
                        </td>
                        <td>
                          <strong>{st?.name || 'Student'}</strong>
                          <small>{ev?.name || 'Event'}</small>
                        </td>
                        <td>{cert.certificateType}</td>
                        <td>
                          <button
                            type="button"
                            className="td-btn td-btn-light td-btn-sm"
                            aria-label={`Preview certificate ${cert.id}`}
                            onClick={() => onPreviewCertificate(cert)}
                          >
                            <FaEye aria-hidden="true" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
