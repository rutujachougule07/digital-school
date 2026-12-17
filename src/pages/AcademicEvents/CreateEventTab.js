import React, { useEffect, useMemo, useState } from 'react';
import {
  FaArrowRight,
  FaEdit,
  FaEye,
  FaPlus,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
} from 'react-icons/fa';
import {
  ACADEMIC_YEARS,
  CLASS_OPTIONS,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  EVENT_TYPES,
} from './academicEventData';
import { loadTeachers } from '../Teacher/teacherServiceBookService';

function buildEmptyEventForm() {
  return {
    id: '',
    name: '',
    academicYear: ACADEMIC_YEARS[0],
    category: EVENT_CATEGORIES[0],
    eventType: EVENT_TYPES[2],
    eventDate: '',
    venue: '',
    description: '',
    organizingTeacher: '',
    participatingClasses: [],
    regStartDate: '',
    regLastDate: '',
    status: 'Registration Open',
  };
}

export default function CreateEventTab({
  events,
  selectedEventId,
  onSaveEvent,
  onDeleteEvent,
  onProceedToStudents,
  onConfirm,
  onNotify,
}) {
  const [form, setForm] = useState(buildEmptyEventForm);
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState('');
  const [viewingEvent, setViewingEvent] = useState(null);
  const [organizingTeachers, setOrganizingTeachers] = useState([]);
  const [teacherLoadError, setTeacherLoadError] = useState('');

  const isEditing = Boolean(form.id);

  useEffect(() => {
    let active = true;
    loadTeachers(localStorage.getItem('udiseNumber'))
      .then((teachers) => {
        if (active) setOrganizingTeachers(teachers);
      })
      .catch((error) => {
        if (active) {
          setTeacherLoadError(`Unable to load staff names: ${error.message}`);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleClass = (cls) => {
    setForm((prev) => {
      const exists = prev.participatingClasses.includes(cls);
      return {
        ...prev,
        participatingClasses: exists
          ? prev.participatingClasses.filter((c) => c !== cls)
          : [...prev.participatingClasses, cls],
      };
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Event Name is required.';
    if (!form.eventDate) nextErrors.eventDate = 'Event Date is required.';
    if (!form.venue.trim()) nextErrors.venue = 'Venue is required.';
    if (form.participatingClasses.length === 0) {
      nextErrors.participatingClasses = 'Select at least one participating class.';
    }
    if (form.regStartDate && form.regLastDate && form.regLastDate < form.regStartDate) {
      nextErrors.regLastDate = 'Registration Last Date cannot be before Start Date.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (goNext = false) => {
    if (!validate()) {
      onNotify('Please fill in the required Event Name, Date, Venue, and Classes.', 'error');
      return;
    }
    const saved = onSaveEvent({
      ...form,
      name: form.name.trim(),
      venue: form.venue.trim(),
      description: form.description.trim(),
    });
    setForm(buildEmptyEventForm());
    setErrors({});
    if (goNext && saved?.id) {
      onProceedToStudents(saved.id);
    }
  };

  const handleEdit = (ev) => {
    setForm({
      ...ev,
      participatingClasses: Array.isArray(ev.participatingClasses) ? ev.participatingClasses : [],
    });
    setErrors({});
    onNotify(`Editing "${ev.name}".`, 'info');
  };

  const handleCancel = () => {
    setForm(buildEmptyEventForm());
    setErrors({});
  };

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((ev) =>
      `${ev.name} ${ev.venue} ${ev.organizingTeacher} ${ev.category}`
        .toLowerCase()
        .includes(q)
    );
  }, [events, search]);

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>{isEditing ? `Edit Event — ${form.name}` : 'Step 1: Create Academic Event'}</h2>
            <p>Create an event and proceed directly to register students for it.</p>
          </div>
          {isEditing && (
            <button type="button" className="td-btn td-btn-light td-btn-sm" onClick={handleCancel}>
              <FaPlus aria-hidden="true" /> New Event
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave(false);
          }}
          noValidate
        >
          <div className="td-form-grid">
            <label className="td-field td-field-span-2">
              <span>Event Name *</span>
              <input
                type="text"
                aria-label="Event Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g., Inter-School Science & Robotics Fair"
              />
              {errors.name && <em className="aem-field-error">{errors.name}</em>}
            </label>

            <label className="td-field">
              <span>Event Category</span>
              <select
                aria-label="Event Category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="td-field">
              <span>Academic Year</span>
              <select
                aria-label="Event Academic Year"
                value={form.academicYear}
                onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </label>

            <label className="td-field">
              <span>Event Date *</span>
              <input
                type="date"
                aria-label="Event Date"
                value={form.eventDate}
                onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
              />
              {errors.eventDate && <em className="aem-field-error">{errors.eventDate}</em>}
            </label>

            <label className="td-field td-field-span-2">
              <span>Venue *</span>
              <input
                type="text"
                aria-label="Event Venue"
                value={form.venue}
                onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                placeholder="e.g., School Auditorium / Assembly Hall"
              />
              {errors.venue && <em className="aem-field-error">{errors.venue}</em>}
            </label>

            <label className="td-field">
              <span>Organizing Teacher</span>
              <select
                aria-label="Organizing Teacher"
                value={form.organizingTeacher}
                onChange={(e) => setForm((f) => ({ ...f, organizingTeacher: e.target.value }))}
              >
                <option value="">Select teacher</option>
                {form.organizingTeacher &&
                  !organizingTeachers.some((teacher) => teacher.name === form.organizingTeacher) && (
                    <option value={form.organizingTeacher}>{form.organizingTeacher}</option>
                  )}
                {organizingTeachers.map((teacher) => (
                  <option key={teacher.teacherId} value={teacher.name}>
                    {teacher.name}
                  </option>
                ))}
              </select>
              {teacherLoadError && <em className="aem-field-error" role="alert">{teacherLoadError}</em>}
            </label>

            <label className="td-field">
              <span>Event Type</span>
              <select
                aria-label="Event Type"
                value={form.eventType}
                onChange={(e) => setForm((f) => ({ ...f, eventType: e.target.value }))}
              >
                {EVENT_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </label>

            <label className="td-field">
              <span>Registration Start Date</span>
              <input
                type="date"
                aria-label="Registration Start Date"
                value={form.regStartDate}
                onChange={(e) => setForm((f) => ({ ...f, regStartDate: e.target.value }))}
              />
            </label>

            <label className="td-field">
              <span>Registration Last Date</span>
              <input
                type="date"
                aria-label="Registration Last Date"
                value={form.regLastDate}
                onChange={(e) => setForm((f) => ({ ...f, regLastDate: e.target.value }))}
              />
              {errors.regLastDate && <em className="aem-field-error">{errors.regLastDate}</em>}
            </label>

            <label className="td-field">
              <span>Event Status</span>
              <select
                aria-label="Event Status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {EVENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="td-field td-field-span-4">
              <span>Description</span>
              <textarea
                rows={2}
                aria-label="Event Description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Optional guidelines or competition details..."
              />
            </label>
          </div>

          <div className="aem-class-picker">
            <div className="aem-class-picker-head">
              <span>Participating Classes *</span>
              <div>
                <button
                  type="button"
                  className="td-btn td-btn-light td-btn-sm"
                  onClick={() => setForm((f) => ({ ...f, participatingClasses: [...CLASS_OPTIONS] }))}
                >
                  Select All
                </button>
                <button
                  type="button"
                  className="td-btn td-btn-light td-btn-sm"
                  onClick={() => setForm((f) => ({ ...f, participatingClasses: [] }))}
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="aem-class-pills">
              {CLASS_OPTIONS.map((cls) => {
                const checked = form.participatingClasses.includes(cls);
                return (
                  <label key={cls} className={`aem-check-pill${checked ? ' is-active' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleClass(cls)}
                    />
                    <span>{cls}</span>
                  </label>
                );
              })}
            </div>
            {errors.participatingClasses && (
              <em className="aem-field-error">{errors.participatingClasses}</em>
            )}
          </div>

          <div className="td-form-actions">
            <button type="submit" className="td-btn td-btn-light">
              <FaSave aria-hidden="true" /> {isEditing ? 'Update Event' : 'Save Event'}
            </button>
            <button
              type="button"
              className="td-btn td-btn-primary"
              onClick={() => handleSave(true)}
            >
              {isEditing ? 'Update & Register Students' : 'Save & Register Students'}{' '}
              <FaArrowRight aria-hidden="true" />
            </button>
            {isEditing && (
              <button type="button" className="td-btn td-btn-light" onClick={handleCancel}>
                <FaTimes aria-hidden="true" /> Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h3>Your Events ({filteredEvents.length})</h3>
            <p>Select any event to register students, pick winners, or generate certificates.</p>
          </div>
          <label className="td-field aem-search-field">
            <span>Search</span>
            <div className="aem-input-icon">
              <FaSearch aria-hidden="true" />
              <input
                type="text"
                placeholder="Search event, venue, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </label>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="td-empty">
            <strong>No events found</strong>
            <span>Create a new event above or clear your search filter.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  <th>Event Name</th>
                  <th>Date &amp; Venue</th>
                  <th>Classes</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => {
                  const isCurrent = ev.id === selectedEventId;
                  return (
                    <tr key={ev.id} className={isCurrent ? 'aem-selected-row' : ''}>
                      <td>
                        <strong>{ev.name}</strong>
                        <small>
                          {ev.category} · {ev.academicYear} · {ev.organizingTeacher}
                        </small>
                      </td>
                      <td>
                        <div>{ev.eventDate}</div>
                        <small>{ev.venue}</small>
                      </td>
                      <td>
                        <small>{(ev.participatingClasses || []).join(', ') || '—'}</small>
                      </td>
                      <td>
                        <span
                          className={`aem-status-badge ${
                            ev.status === 'Completed'
                              ? 'is-completed'
                              : ev.status === 'Cancelled'
                                ? 'is-cancelled'
                                : 'is-upcoming'
                          }`}
                        >
                          {ev.status}
                        </span>
                      </td>
                      <td>
                        <div className="aem-row-actions">
                          <button
                            type="button"
                            className="td-btn td-btn-light td-btn-sm"
                            aria-label={`View ${ev.name}`}
                            onClick={() => setViewingEvent(ev)}
                          >
                            <FaEye aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="td-btn td-btn-light td-btn-sm"
                            aria-label={`Edit ${ev.name}`}
                            onClick={() => handleEdit(ev)}
                          >
                            <FaEdit aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="td-btn td-btn-danger td-btn-sm"
                            aria-label={`Delete ${ev.name}`}
                            onClick={() =>
                              onConfirm({
                                title: 'Delete Event',
                                message: `Delete "${ev.name}" and its registrations?`,
                                confirmLabel: 'Delete Event',
                                onConfirm: () => {
                                  onDeleteEvent(ev.id);
                                  if (form.id === ev.id) handleCancel();
                                },
                              })
                            }
                          >
                            <FaTrash aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {viewingEvent && (
        <div
          className="td-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewingEvent(null);
          }}
        >
          <div className="td-modal" role="dialog" aria-modal="true" aria-label="Event Details">
            <div className="td-modal-head">
              <div>
                <h2>{viewingEvent.name}</h2>
                <p>
                  {viewingEvent.category} · {viewingEvent.eventType} ({viewingEvent.academicYear})
                </p>
              </div>
              <button
                type="button"
                className="td-icon-close"
                aria-label="Close event details"
                onClick={() => setViewingEvent(null)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className="td-detail-grid">
              <div className="td-detail-item">
                <span>Event Date</span>
                <strong>{viewingEvent.eventDate}</strong>
              </div>
              <div className="td-detail-item">
                <span>Status</span>
                <strong>{viewingEvent.status}</strong>
              </div>
              <div className="td-detail-item">
                <span>Venue</span>
                <strong>{viewingEvent.venue}</strong>
              </div>
              <div className="td-detail-item">
                <span>Organizing Teacher</span>
                <strong>{viewingEvent.organizingTeacher}</strong>
              </div>
              <div className="td-detail-item wide">
                <span>Participating Classes</span>
                <strong>{(viewingEvent.participatingClasses || []).join(', ') || '—'}</strong>
              </div>
              <div className="td-detail-item wide">
                <span>Description</span>
                <strong>{viewingEvent.description || 'No description provided.'}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
