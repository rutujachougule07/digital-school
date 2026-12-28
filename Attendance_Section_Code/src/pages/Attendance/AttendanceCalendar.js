import React, { useState, useEffect, useMemo } from 'react';
import AlertMessage from '../../AlertMessage';
import loadingspinner from '../../assets/images/loading2.gif';
import './attendance.css';
import {
  getClassDivData,
  getDivisionOptions,
  fetchStudentsByClassDivision,
  fetchAllAttendanceRecords,
  getMonthWorkingDays,
  getHolidays,
  saveHoliday,
  removeHoliday,
  saveAttendanceSettings,
  normalizeStatus,
  getAttendanceWeight,
  isAuthorizedStaff,
} from './attendanceService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function AttendanceCalendar() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [classValue, setClassValue] = useState('');
  const [divisionValue, setDivisionValue] = useState('');
  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState({});
  const [allDivisions, setAllDivisions] = useState([]);

  const [monthDays, setMonthDays] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [settings, setSettings] = useState({ warningPercentage: 75, excludeSundays: true, excludeWeekends: false });
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayReason, setNewHolidayReason] = useState('');
  const [savingData, setSavingData] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);

  const udiseNumber = localStorage.getItem('udiseNumber');
  const authorized = isAuthorizedStaff();

  useEffect(() => {
    if (alertMessage) {
      setShowAlert(true);
      const t = setTimeout(() => {
        setShowAlert(false);
        setAlertMessage('');
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [alertMessage]);

  useEffect(() => {
    const { classes: clsList, divisions: divMap } = getClassDivData();
    setClasses(clsList);
    setDivisions(divMap);
    setAllDivisions(getDivisionOptions('', divMap));
  }, [udiseNumber]);

  const loadCalendarData = async () => {
    setSavingData(true);
    try {
      const [workingInfo, holidayList, classStudents, allAtt] = await Promise.all([
        getMonthWorkingDays(month, udiseNumber),
        getHolidays(udiseNumber),
        fetchStudentsByClassDivision(classValue, divisionValue),
        fetchAllAttendanceRecords(),
      ]);
      setMonthDays(workingInfo.days);
      setSettings(workingInfo.settings);
      setHolidays(holidayList);
      setStudents(classStudents);
      setAttendanceRecords(allAtt);
    } catch (err) {
      console.error(err);
      setAlertMessage('Failed to load calendar data.');
    } finally {
      setSavingData(false);
    }
  };

  useEffect(() => {
    loadCalendarData();
  }, [month, classValue, divisionValue]);

  const handleClassChange = (e) => {
    const selected = e.target.value;
    setClassValue(selected);
    setDivisionValue('');
    setAllDivisions(getDivisionOptions(selected, divisions));
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    if (!authorized) {
      setAlertMessage('Only authorized staff can manage holidays.');
      return;
    }
    if (!newHolidayDate) {
      setAlertMessage('Please select a holiday date.');
      return;
    }
    setSavingData(true);
    try {
      await saveHoliday({ date: newHolidayDate, reason: newHolidayReason || 'School Holiday' }, udiseNumber);
      setNewHolidayDate('');
      setNewHolidayReason('');
      setAlertMessage('Holiday added and excluded from attendance calculations.');
      await loadCalendarData();
    } catch (err) {
      setAlertMessage(err.message || 'Failed to add holiday.');
    } finally {
      setSavingData(false);
    }
  };

  const handleDeleteHoliday = async (dateStr) => {
    if (!authorized) return;
    setSavingData(true);
    try {
      await removeHoliday(dateStr, udiseNumber);
      setAlertMessage('Holiday removed.');
      await loadCalendarData();
    } catch {
      setAlertMessage('Failed to remove holiday.');
    } finally {
      setSavingData(false);
    }
  };

  const handleToggleNonWorking = async (field) => {
    if (!authorized) return;
    setSavingData(true);
    try {
      const updated = { ...settings, [field]: !settings[field] };
      await saveAttendanceSettings(updated, udiseNumber);
      setSettings(updated);
      await loadCalendarData();
    } catch (err) {
      setAlertMessage(err.message || 'Failed to update settings.');
    } finally {
      setSavingData(false);
    }
  };

  const calendarCells = useMemo(() => {
    if (monthDays.length === 0) return [];
    const [yearNum, monthNum] = month.split('-').map(Number);
    const monthShort = new Date(yearNum, monthNum - 1, 1).toLocaleString('en-US', { month: 'short' });
    const attBySrNo = new Map(attendanceRecords.map((r) => [String(r.srNo), r]));

    const firstDow = monthDays[0].dayOfWeek;
    const blanks = Array.from({ length: firstDow }, (_, idx) => ({ empty: true, key: `blank-${idx}` }));

    const dayCells = monthDays.map((d) => {
      let present = 0;
      let absent = 0;
      let late = 0;
      let halfDay = 0;
      let leave = 0;
      let weighted = 0;
      let marked = 0;

      if (!d.isNonWorking && students.length > 0) {
        students.forEach((student) => {
          const rec = attBySrNo.get(String(student.srNo));
          const st = normalizeStatus(rec?.Presenty?.Presenty?.[yearNum]?.[monthShort]?.[d.day]);
          if (st) {
            marked += 1;
            weighted += getAttendanceWeight(st);
            if (st === 'present') present += 1;
            else if (st === 'absent') absent += 1;
            else if (st === 'late') late += 1;
            else if (st === 'half_day') halfDay += 1;
            else if (st === 'leave') leave += 1;
          }
        });
      }

      const pct = marked > 0 ? ((weighted / marked) * 100).toFixed(0) : null;
      return { ...d, present, absent, late, halfDay, leave, marked, pct };
    });

    return [...blanks, ...dayCells];
  }, [monthDays, month, students, attendanceRecords]);

  return (
    <div className="container-fluid attendance-page-container">
      <AlertMessage message={alertMessage} show={showAlert} />
      {savingData && (
        <img width="80px" className="registerLoading" src={loadingspinner} alt="Loading" style={{ top: '50%', left: '50%' }} />
      )}

      <div className="card border-0 shadow-sm bg-white rounded-3 mb-4">
        <div className="card-header bg-white border-bottom py-3">
          <h4 className="mb-0 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
            Attendance Calendar &amp; Holidays
          </h4>
          <small className="text-muted">
            View monthly attendance status and configure holidays / non-working days
          </small>
        </div>

        <div className="card-body p-3 p-md-4">
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Month</label>
              <input type="month" className="form-control" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Class</label>
              <select className="form-select" value={classValue} onChange={handleClassChange}>
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Division</label>
              <select
                className="form-select"
                value={divisionValue}
                onChange={(e) => setDivisionValue(e.target.value)}
                disabled={allDivisions.length === 0}
              >
                <option value="">All Divisions</option>
                {allDivisions.map((div) => (
                  <option key={div} value={div}>{div}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3 d-flex flex-column justify-content-end gap-1">
              <div className="form-check">
                <input
                  id="excludeSundays"
                  type="checkbox"
                  className="form-check-input"
                  checked={settings.excludeSundays}
                  onChange={() => handleToggleNonWorking('excludeSundays')}
                  disabled={!authorized}
                />
                <label htmlFor="excludeSundays" className="form-check-label small">Exclude Sundays</label>
              </div>
              <div className="form-check">
                <input
                  id="excludeWeekends"
                  type="checkbox"
                  className="form-check-input"
                  checked={settings.excludeWeekends}
                  onChange={() => handleToggleNonWorking('excludeWeekends')}
                  disabled={!authorized}
                />
                <label htmlFor="excludeWeekends" className="form-check-label small">Exclude Saturdays &amp; Sundays</label>
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="table-responsive">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(110px, 1fr))', gap: '8px' }}>
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-center fw-bold py-2 rounded text-white" style={{ backgroundColor: 'rgb(3, 54, 94)' }}>
                  {wd}
                </div>
              ))}
              {calendarCells.map((cell) =>
                cell.empty ? (
                  <div key={cell.key} className="p-2 rounded bg-light border border-0" />
                ) : (
                  <div
                    key={cell.dateStr}
                    className={`p-2 rounded border ${cell.isNonWorking ? 'bg-light text-muted' : 'bg-white'}`}
                    style={{ minHeight: '95px' }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="fw-bold">{cell.day}</span>
                      {cell.isNonWorking ? (
                        <span className="badge bg-secondary">Holiday</span>
                      ) : cell.pct !== null ? (
                        <span className="badge bg-primary">{cell.pct}%</span>
                      ) : (
                        <span className="badge bg-light text-muted border">No Data</span>
                      )}
                    </div>
                    {cell.isNonWorking ? (
                      <div className="small">{cell.nonWorkingReason}</div>
                    ) : cell.marked > 0 ? (
                      <div className="small">
                        <div className="text-success">Present: {cell.present}</div>
                        <div className="text-danger">Absent: {cell.absent}</div>
                        {(cell.late > 0 || cell.halfDay > 0 || cell.leave > 0) && (
                          <div className="text-muted">
                            L:{cell.late} HD:{cell.halfDay} LV:{cell.leave}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="small text-muted">Working day</div>
                    )}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Holiday Management Card */}
      <div className="card border-0 shadow-sm bg-white rounded-3">
        <div className="card-header bg-white border-bottom py-3">
          <h5 className="mb-0 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
            Configure Holidays
          </h5>
        </div>
        <div className="card-body p-3 p-md-4">
          <form className="row g-2 align-items-end mb-3" onSubmit={handleAddHoliday}>
            <div className="col-12 col-sm-4">
              <label className="form-label small fw-semibold">Holiday Date</label>
              <input
                type="date"
                className="form-control"
                value={newHolidayDate}
                onChange={(e) => setNewHolidayDate(e.target.value)}
                disabled={!authorized}
              />
            </div>
            <div className="col-12 col-sm-5">
              <label className="form-label small fw-semibold">Holiday Name / Reason</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Republic Day, Annual Day"
                value={newHolidayReason}
                onChange={(e) => setNewHolidayReason(e.target.value)}
                disabled={!authorized}
              />
            </div>
            <div className="col-12 col-sm-3">
              <button type="submit" className="btn btn-primary w-100" disabled={!authorized}>
                Add Holiday
              </button>
            </div>
          </form>

          {holidays.length === 0 ? (
            <div className="text-muted small">No custom holidays configured yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-bordered mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Reason</th>
                    <th style={{ width: '110px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.map((h) => (
                    <tr key={h.date}>
                      <td>{h.date}</td>
                      <td>{h.reason}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleDeleteHoliday(h.date)}
                          disabled={!authorized}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AttendanceCalendar;
