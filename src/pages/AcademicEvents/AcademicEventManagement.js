import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  FaAward,
  FaCalendarAlt,
  FaCertificate,
  FaPlusCircle,
  FaTimes,
  FaTrophy,
  FaUsers,
} from 'react-icons/fa';
import '../Teacher/TeachingDiary.css';
import './AcademicEventManagement.css';
import {
  INITIAL_CERTIFICATES,
  INITIAL_EVENTS,
  INITIAL_PARTICIPATIONS,
  INITIAL_RESULTS,
  INITIAL_TEMPLATES,
  SAMPLE_STUDENTS,
} from './academicEventData';
import CreateEventTab from './CreateEventTab';
import StudentParticipationTab from './StudentParticipationTab';
import ResultWinnersTab from './ResultWinnersTab';
import CertificateGeneratorTab from './CertificateGeneratorTab';
import { loadAllStudents } from '../Homework/homeworkService';

function normalizeEventStudents(rows) {
  return rows
    .map((student) => {
      const id = String(student.srNo || student.studentId || student.id || '');
      const name =
        [student.stdName, student.stdFather, student.stdSurname].filter(Boolean).join(' ').trim() ||
        String(student.name || '').trim();
      return {
        ...student,
        id,
        name,
        rollNo: String(student.rollNo || student.rollNumber || student.srNo || '—'),
        className: String(student.currentClass || student.className || student.class || '').trim(),
        division: String(student.division || '').trim(),
      };
    })
    .filter((student) => student.id && student.name);
}

export const ACADEMIC_EVENT_TABS = [
  { key: 'create', step: 1, label: 'Create Event', icon: FaPlusCircle },
  { key: 'participation', step: 2, label: 'Register Students', icon: FaUsers },
  { key: 'results', step: 3, label: 'Winner List', icon: FaTrophy },
  { key: 'certificates', step: 4, label: 'Certificate & Download', icon: FaCertificate },
];

export default function AcademicEventManagement({ initialTab = 'create' }) {
  const { section } = useParams();
  const navigate = useNavigate();

  const validKeys = useMemo(() => new Set(ACADEMIC_EVENT_TABS.map((t) => t.key)), []);
  const activeTab = section && validKeys.has(section) ? section : initialTab;

  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [students, setStudents] = useState(SAMPLE_STUDENTS);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsLoadError, setStudentsLoadError] = useState('');
  const [participations, setParticipations] = useState(INITIAL_PARTICIPATIONS);
  const [results, setResults] = useState(INITIAL_RESULTS);
  const [templates] = useState(INITIAL_TEMPLATES);
  const [, setCertificates] = useState(INITIAL_CERTIFICATES);

  const [selectedEventId, setSelectedEventId] = useState(INITIAL_EVENTS[0]?.id || '');
  const [banner, setBanner] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const udiseNumber = localStorage.getItem('udiseNumber') || '';

  useEffect(() => {
    let active = true;
    loadAllStudents(udiseNumber)
      .then((rows) => {
        if (!active) return;
        const normalizedStudents = normalizeEventStudents(rows);
        setStudents((current) => {
          const byId = new Map(current.map((student) => [student.id, student]));
          normalizedStudents.forEach((student) => byId.set(student.id, student));
          return [...byId.values()];
        });
      })
      .catch((error) => {
        console.error('Unable to load academic-event students:', error);
        if (active) setStudentsLoadError(`Unable to load students: ${error.message}`);
      })
      .finally(() => {
        if (active) setStudentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [udiseNumber]);

  const notify = useCallback((text, type = 'success') => {
    setBanner({ text, type });
  }, []);

  const navigateTab = useCallback(
    (tabKey) => {
      if (!validKeys.has(tabKey)) return;
      navigate(`/academic-events/${tabKey}`);
    },
    [navigate, validKeys]
  );

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  );

  const activeEventStats = useMemo(() => {
    if (!activeEvent) return { participants: 0, winners: 0 };
    const participants = participations.filter((p) => p.eventId === activeEvent.id).length;
    const winners = results.filter(
      (r) => r.eventId === activeEvent.id && r.position && r.position !== 'Participation Only'
    ).length;
    return { participants, winners };
  }, [activeEvent, participations, results]);

  // Step 1: Event CRUD
  const handleSaveEvent = (payload) => {
    if (payload.id) {
      setEvents((prev) => prev.map((ev) => (ev.id === payload.id ? payload : ev)));
      notify(`Event "${payload.name}" updated.`);
      return payload;
    }
    const created = { ...payload, id: `EVT-${Date.now()}` };
    setEvents((prev) => [created, ...prev]);
    setSelectedEventId(created.id);
    notify(`Event "${created.name}" created. You can now register students.`);
    return created;
  };

  const handleDeleteEvent = (eventId) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setParticipations((prev) => prev.filter((p) => p.eventId !== eventId));
    setResults((prev) => prev.filter((r) => r.eventId !== eventId));
    setCertificates((prev) => prev.filter((c) => c.eventId !== eventId));
    notify('Event removed.', 'info');
  };

  // Step 2: Student Participation
  const handleRegisterParticipants = (eventId, studentIds) => {
    const today = new Date().toISOString().slice(0, 10);
    setParticipations((prev) => {
      const existing = new Set(
        prev.filter((p) => p.eventId === eventId).map((p) => p.studentId)
      );
      const additions = studentIds
        .filter((sid) => !existing.has(sid))
        .map((sid, idx) => ({
          id: `PAR-${Date.now()}-${idx}`,
          eventId,
          studentId: sid,
          registeredAt: today,
        }));
      return [...prev, ...additions];
    });
    notify(`Registered ${studentIds.length} student(s) for this event.`);
  };

  const handleRemoveParticipation = (participationId) => {
    setParticipations((prev) => prev.filter((p) => p.id !== participationId));
    notify('Participant removed.', 'info');
  };

  // Step 3: Pick Winners
  const handleSaveResultRow = ({ eventId, studentId, position, marks, remarks }) => {
    setResults((prev) => {
      const idx = prev.findIndex((r) => r.eventId === eventId && r.studentId === studentId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          position,
          marks,
          remarks,
          resultStatus: updated[idx].resultStatus === 'Published' ? 'Published' : 'Saved',
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `RES-${Date.now()}`,
          eventId,
          studentId,
          position,
          marks,
          remarks,
          resultStatus: 'Saved',
        },
      ];
    });
  };

  const handlePublishResults = (eventId) => {
    const eventParticipants = participations.filter((p) => p.eventId === eventId);
    setResults((prev) => {
      const existingMap = new Map(
        prev.filter((r) => r.eventId === eventId).map((r) => [r.studentId, r])
      );
      const updatedOther = prev.filter((r) => r.eventId !== eventId);
      const publishedForEvent = eventParticipants.map((p, idx) => {
        const existing = existingMap.get(p.studentId);
        return existing
          ? { ...existing, resultStatus: 'Published' }
          : {
              id: `RES-${Date.now()}-${idx}`,
              eventId,
              studentId: p.studentId,
              position: 'Participation Only',
              marks: '',
              remarks: '',
              resultStatus: 'Published',
            };
      });
      return [...updatedOther, ...publishedForEvent];
    });
    notify('Winner list published! Proceed to Certificate & Download.');
  };

  // Step 4: Certificates & Templates
  const handleRecordCertificates = (items) => {
    const created = items.map((item, idx) => ({
      ...item,
      id: `CERT-2026-${String(Math.floor(1000 + Math.random() * 9000))}-${idx + 1}`,
    }));
    setCertificates((prev) => {
      const next = [...prev];
      created.forEach((cert) => {
        const existingIdx = next.findIndex(
          (c) =>
            c.eventId === cert.eventId &&
            c.studentId === cert.studentId &&
            c.certificateType === cert.certificateType
        );
        if (existingIdx >= 0) {
          next[existingIdx] = { ...next[existingIdx], ...cert, id: next[existingIdx].id };
        } else {
          next.unshift(cert);
        }
      });
      return next;
    });
    return created;
  };

  return (
    <main className="td-page aem-page main-content-of-page">
      <div className="td-shell">
        <header className="td-hero aem-no-print">
          <div className="td-hero-brand">
            <div className="td-hero-icon" aria-hidden="true">
              <FaAward />
            </div>
            <div>
              <span className="td-eyebrow">Academic Event Management</span>
              <h1>Events, Winners &amp; Certificates</h1>
              <p>
                Simple 4-step flow: Create an event, register students, pick winners, and download
                certificates to send.
              </p>
            </div>
          </div>

          <div className="td-hero-actions">
            <label className="aem-active-event-picker">
              <span>
                <FaCalendarAlt aria-hidden="true" /> Active Event:
              </span>
              <select
                aria-label="Global Active Event"
                value={activeEvent?.id || ''}
                onChange={(e) => setSelectedEventId(e.target.value)}
              >
                {events.length === 0 ? (
                  <option value="">No events created yet</option>
                ) : (
                  events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>
        </header>

        <nav className="aem-stepper-bar aem-no-print" aria-label="Academic Event Workflow">
          {ACADEMIC_EVENT_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            const badgeText =
              tab.key === 'participation'
                ? `${activeEventStats.participants}`
                : tab.key === 'results'
                  ? `${activeEventStats.winners}`
                  : null;
            return (
              <button
                key={tab.key}
                type="button"
                className={`aem-step-btn${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => navigateTab(tab.key)}
              >
                <span className="aem-step-num">{tab.step}</span>
                <Icon aria-hidden="true" />
                <span className="aem-step-label">{tab.label}</span>
                {badgeText !== null && <span className="aem-step-count">{badgeText}</span>}
              </button>
            );
          })}
        </nav>

        {banner && (
          <div
            className={`td-alert aem-no-print ${
              banner.type === 'error'
                ? 'td-alert-error'
                : banner.type === 'info'
                  ? 'td-alert-info'
                  : 'td-alert-success'
            }`}
            role="status"
          >
            <span>{banner.text}</span>
            <button
              type="button"
              className="td-btn td-btn-sm td-btn-light"
              aria-label="Dismiss message"
              onClick={() => setBanner(null)}
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'create' && (
          <CreateEventTab
            events={events}
            selectedEventId={selectedEventId}
            onSaveEvent={handleSaveEvent}
            onDeleteEvent={handleDeleteEvent}
            onProceedToStudents={(eventId) => {
              if (eventId) setSelectedEventId(eventId);
              navigateTab('participation');
            }}
            onConfirm={setConfirmState}
            onNotify={notify}
          />
        )}

        {activeTab === 'participation' && (
          <StudentParticipationTab
            events={events}
            students={students}
            studentsLoading={studentsLoading}
            studentsLoadError={studentsLoadError}
            participations={participations}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onRegisterParticipants={handleRegisterParticipants}
            onRemoveParticipation={handleRemoveParticipation}
            onProceedToWinners={() => navigateTab('results')}
            onConfirm={setConfirmState}
            onNotify={notify}
          />
        )}

        {activeTab === 'results' && (
          <ResultWinnersTab
            events={events}
            students={students}
            participations={participations}
            results={results}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onSaveResultRow={handleSaveResultRow}
            onPublishResults={handlePublishResults}
            onGenerateAllWinnerCertificates={(eventId) => {
              if (eventId) setSelectedEventId(eventId);
              navigateTab('certificates');
            }}
            onConfirm={setConfirmState}
            onNotify={notify}
          />
        )}

        {activeTab === 'certificates' && (
          <CertificateGeneratorTab
            events={events}
            students={students}
            participations={participations}
            results={results}
            templates={templates}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onRecordCertificates={handleRecordCertificates}
            onNotify={notify}
          />
        )}
      </div>

      {confirmState && (
        <div
          className="td-modal-backdrop aem-no-print"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmState(null);
          }}
        >
          <div
            className="td-modal aem-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-label={confirmState.title}
          >
            <div className="td-modal-head">
              <div>
                <h2>{confirmState.title}</h2>
                <p>{confirmState.message}</p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close confirmation"
                onClick={() => setConfirmState(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-form-actions">
              <button
                type="button"
                className="td-btn td-btn-light"
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="td-btn td-btn-primary"
                onClick={() => {
                  confirmState.onConfirm?.();
                  setConfirmState(null);
                }}
              >
                {confirmState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
