import React, { useMemo, useState } from 'react';
import {
  FaArrowRight,
  FaFileExcel,
  FaFilePdf,
  FaTrash,
  FaUserCheck,
  FaUserPlus,
} from 'react-icons/fa';
import {
  CLASS_OPTIONS,
  DIVISION_OPTIONS,
  exportEventReportExcel,
  exportEventReportPdf,
} from './academicEventData';

export default function StudentParticipationTab({
  events,
  students,
  studentsLoading,
  studentsLoadError,
  participations,
  selectedEventId,
  onSelectEventId,
  onRegisterParticipants,
  onRemoveParticipation,
  onProceedToWinners,
  onConfirm,
  onNotify,
}) {
  const [classFilter, setClassFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  );

  const registeredIds = useMemo(() => {
    if (!activeEvent) return new Set();
    return new Set(
      participations.filter((p) => p.eventId === activeEvent.id).map((p) => p.studentId)
    );
  }, [participations, activeEvent]);

  const classOptions = useMemo(() => {
    if (activeEvent?.participatingClasses?.length) {
      return activeEvent.participatingClasses;
    }
    return CLASS_OPTIONS;
  }, [activeEvent]);
  const hasClassDivisionSelection = Boolean(classFilter && divisionFilter);

  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      if (classFilter && st.className !== classFilter) return false;
      if (divisionFilter && st.division !== divisionFilter) return false;
      return true;
    });
  }, [students, classFilter, divisionFilter]);

  const handleRegister = (studentId) => {
    if (!activeEvent) {
      onNotify('Please select an event first.', 'error');
      return;
    }
    if (registeredIds.has(studentId)) return;
    onRegisterParticipants(activeEvent.id, [studentId]);
  };

  const registeredRoster = useMemo(() => {
    if (!activeEvent) return [];
    const studentMap = new Map(students.map((s) => [s.id, s]));
    return participations
      .filter((p) => p.eventId === activeEvent.id)
      .map((p) => ({ ...p, student: studentMap.get(p.studentId) }))
      .filter((item) => Boolean(item.student));
  }, [participations, activeEvent, students]);

  const exportRoster = async (format) => {
    if (!activeEvent || registeredRoster.length === 0) return;
    const payload = {
      title: `${activeEvent.name} - Participants List`,
      columns: ['Roll No', 'Student Name', 'Class', 'Division', 'Registered Date'],
      rows: registeredRoster.map(({ student, registeredAt }) => [
        student.rollNo,
        student.name,
        student.className,
        student.division,
        registeredAt,
      ]),
    };
    if (format === 'pdf') {
      await exportEventReportPdf(payload);
      onNotify('Participants list PDF downloaded.');
    } else {
      await exportEventReportExcel(payload);
      onNotify('Participants list Excel downloaded.');
    }
  };

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>Step 2: Register Students for Event</h2>
            <p>
              Filter by Class &amp; Division, then register students individually from the list.
            </p>
          </div>
          <div className="aem-row-actions">
            <button
              type="button"
              className="td-btn td-btn-primary"
              disabled={registeredRoster.length === 0}
              onClick={onProceedToWinners}
            >
              Next: Pick Winners ({registeredRoster.length}) <FaArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="td-form-grid">
          <label className="td-field td-field-span-2">
            <span>Selected Event</span>
            <select
              aria-label="Select Participation Event"
              value={activeEvent?.id || ''}
              onChange={(e) => {
                onSelectEventId(e.target.value);
                setClassFilter('');
                setDivisionFilter('');
              }}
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
            <span>Filter Class</span>
            <select
              aria-label="Participation Class"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setDivisionFilter('');
              }}
            >
              <option value="">All Classes</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Filter Division</span>
            <select
              aria-label="Participation Division"
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
            >
              <option value="">All Divisions</option>
              {DIVISION_OPTIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </label>

        </div>

        <div className="aem-participation-student-list">
          {studentsLoadError && (
            <div className="td-alert td-alert-error" role="alert">
              {studentsLoadError}
            </div>
          )}
          {studentsLoading ? (
            <div className="td-empty">
              <strong>Loading students…</strong>
            </div>
          ) : !hasClassDivisionSelection ? (
            <div className="td-empty">
              <strong>Select a class and division</strong>
              <span>Choose both filters to display students for registration.</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="td-empty">
              <strong>{students.length === 0 ? 'No students found' : 'No students match the selected filters'}</strong>
              <span>
                {students.length === 0
                  ? 'No existing student records were found for this school.'
                  : 'Try changing the selected class or division.'}
              </span>
            </div>
          ) : (
            <div className="aem-table-wrap">
              <table className="aem-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll No</th>
                    <th>Class</th>
                    <th>Division</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((st) => {
                    const isRegistered = registeredIds.has(st.id);
                    return (
                      <tr key={st.id} className={isRegistered ? 'is-muted-row' : ''}>
                        <td>
                          <strong>{st.name}</strong>
                        </td>
                        <td>{st.rollNo}</td>
                        <td>{st.className}</td>
                        <td>{st.division}</td>
                        <td>
                          {isRegistered ? (
                            <span className="aem-status-badge is-completed">
                              <FaUserCheck aria-hidden="true" /> Registered
                            </span>
                          ) : (
                            <span className="aem-status-badge is-pending">Not Registered</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`td-btn td-btn-sm ${isRegistered ? 'td-btn-light' : 'td-btn-primary'}`}
                            aria-label={isRegistered ? `Registered ${st.name}` : `Register ${st.name}`}
                            disabled={isRegistered || !activeEvent}
                            onClick={() => handleRegister(st.id)}
                          >
                            {!isRegistered && <FaUserPlus aria-hidden="true" />}{' '}
                            {isRegistered ? 'Registered' : 'Register'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h3>
              Registered Participants ({registeredRoster.length})
            </h3>
            <p>Students registered for {activeEvent?.name || 'this event'}.</p>
          </div>
          <div className="aem-row-actions">
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={registeredRoster.length === 0}
              onClick={() => exportRoster('pdf')}
            >
              <FaFilePdf aria-hidden="true" /> Participants PDF
            </button>
            <button
              type="button"
              className="td-btn td-btn-light td-btn-sm"
              disabled={registeredRoster.length === 0}
              onClick={() => exportRoster('excel')}
            >
              <FaFileExcel aria-hidden="true" /> Excel
            </button>
            <button
              type="button"
              className="td-btn td-btn-primary td-btn-sm"
              disabled={registeredRoster.length === 0}
              onClick={onProceedToWinners}
            >
              Pick Winners <FaArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>

        {registeredRoster.length === 0 ? (
          <div className="td-empty">
            <strong>No participants registered yet</strong>
            <span>Click Register beside a student to add them to this event.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Class / Division</th>
                  <th>Registered On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {registeredRoster.map(({ id, student, registeredAt }) => (
                  <tr key={id}>
                    <td>
                      <strong>{student.name}</strong>
                    </td>
                    <td>{student.rollNo}</td>
                    <td>
                      {student.className} - {student.division}
                    </td>
                    <td>{registeredAt}</td>
                    <td>
                      <button
                        type="button"
                        className="td-btn td-btn-danger td-btn-sm"
                        aria-label={`Remove ${student.name}`}
                        onClick={() =>
                          onConfirm({
                            title: 'Remove Participant',
                            message: `Remove ${student.name} from "${activeEvent?.name}"?`,
                            confirmLabel: 'Remove',
                            onConfirm: () => onRemoveParticipation(id),
                          })
                        }
                      >
                        <FaTrash aria-hidden="true" /> Remove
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
