import React, { useState, useEffect, useMemo, useRef } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import AlertMessage from '../../AlertMessage';
import loadingspinner from '../../assets/images/loading2.gif';
import './attendance.css';
import {
  STATUS_MAP,
  getClassDivData,
  getDivisionOptions,
  fetchStudentsByClassDivision,
  fetchAllAttendanceRecords,
  getMonthWorkingDays,
  normalizeStatus,
  getAttendanceWeight,
  formatStudentName,
} from './attendanceService';

function PresentyReport() {
  const [classValue, setClassValue] = useState('');
  const [divisionValue, setDivisionValue] = useState('');
  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState({});
  const [allDivisions, setAllDivisions] = useState([]);

  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'English');
  const [savingData, setSavingData] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);

  const [reportGenerated, setReportGenerated] = useState(false);
  const [students, setStudents] = useState([]);
  const [monthDays, setMonthDays] = useState([]);
  const [warningThreshold, setWarningThreshold] = useState(75);
  const [attendanceMatrix, setAttendanceMatrix] = useState([]);
  const [activeTab, setActiveTab] = useState('student'); // 'student' | 'daily' | 'calendar'

  const printRef = useRef(null);
  const udiseNumber = localStorage.getItem('udiseNumber');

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
    setLanguage(localStorage.getItem('language') || 'English');
    const { classes: clsList, divisions: divMap } = getClassDivData();
    setClasses(clsList);
    setDivisions(divMap);
    setAllDivisions(getDivisionOptions('', divMap));
  }, [udiseNumber]);

  const handleClassChange = (e) => {
    const selected = e.target.value;
    setClassValue(selected);
    setDivisionValue('');
    setAllDivisions(getDivisionOptions(selected, divisions));
    setReportGenerated(false);
  };

  const handleGenerateReport = async () => {
    if (!classValue || !month) {
      setAlertMessage(
        language === 'English' ? 'Please select Class and Month.' : 'कृपया वर्ग आणि महिना निवडा.'
      );
      return;
    }

    setSavingData(true);
    try {
      const [yearNum, monthNum] = month.split('-').map(Number);
      const monthShort = new Date(yearNum, monthNum - 1, 1).toLocaleString('en-US', { month: 'short' });

      const [classStudents, allAtt, workingInfo] = await Promise.all([
        fetchStudentsByClassDivision(classValue, divisionValue),
        fetchAllAttendanceRecords(),
        getMonthWorkingDays(month, udiseNumber),
      ]);

      const attBySrNo = new Map(allAtt.map((r) => [String(r.srNo), r]));
      const workingDaysCount = workingInfo.days.filter((d) => !d.isNonWorking).length;

      const matrix = classStudents.map((student) => {
        const rec = attBySrNo.get(String(student.srNo));
        const monthData = rec?.Presenty?.Presenty?.[yearNum]?.[monthShort] || {};
        const dayMap = {};

        let present = 0;
        let absent = 0;
        let late = 0;
        let halfDay = 0;
        let leave = 0;
        let weightedPresent = 0;
        let markedWorkingDays = 0;

        workingInfo.days.forEach((d) => {
          if (d.isNonWorking) {
            dayMap[d.day] = { status: 'holiday', reason: d.nonWorkingReason };
            return;
          }
          const st = normalizeStatus(monthData[d.day]);
          dayMap[d.day] = { status: st };
          if (st) {
            markedWorkingDays += 1;
            weightedPresent += getAttendanceWeight(st);
            if (st === 'present') present += 1;
            else if (st === 'absent') absent += 1;
            else if (st === 'late') late += 1;
            else if (st === 'half_day') halfDay += 1;
            else if (st === 'leave') leave += 1;
          }
        });

        const denom = markedWorkingDays > 0 ? markedWorkingDays : workingDaysCount;
        const percentage = denom > 0 ? Number(((weightedPresent / denom) * 100).toFixed(1)) : 0;

        return {
          srNo: student.srNo,
          rollNo: student.rollNo || '-',
          name: formatStudentName(student),
          present,
          absent,
          late,
          halfDay,
          leave,
          markedDays: markedWorkingDays,
          workingDays: workingDaysCount,
          percentage,
          dayMap,
        };
      });

      setStudents(classStudents);
      setMonthDays(workingInfo.days);
      setWarningThreshold(workingInfo.settings.warningPercentage || 75);
      setAttendanceMatrix(matrix);
      setReportGenerated(true);
    } catch (err) {
      console.error('Error generating attendance report:', err);
      setAlertMessage('Failed to generate attendance report.');
    } finally {
      setSavingData(false);
    }
  };

  const overallStats = useMemo(() => {
    const workingDays = monthDays.filter((d) => !d.isNonWorking).length;
    const holidays = monthDays.filter((d) => d.isNonWorking).length;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalHalfDay = 0;
    let totalLeave = 0;
    let pctSum = 0;

    attendanceMatrix.forEach((row) => {
      totalPresent += row.present;
      totalAbsent += row.absent;
      totalLate += row.late;
      totalHalfDay += row.halfDay;
      totalLeave += row.leave;
      pctSum += row.percentage;
    });

    const avgPercentage =
      attendanceMatrix.length > 0 ? (pctSum / attendanceMatrix.length).toFixed(1) : '0.0';

    return {
      totalStudents: students.length,
      workingDays,
      holidays,
      totalPresent,
      totalAbsent,
      totalLate,
      totalHalfDay,
      totalLeave,
      avgPercentage,
    };
  }, [attendanceMatrix, monthDays, students.length]);

  const dailySummary = useMemo(() => {
    return monthDays.map((d) => {
      if (d.isNonWorking) {
        return { ...d, present: 0, absent: 0, late: 0, halfDay: 0, leave: 0, percentage: null };
      }
      let present = 0;
      let absent = 0;
      let late = 0;
      let halfDay = 0;
      let leave = 0;

      attendanceMatrix.forEach((row) => {
        const st = row.dayMap[d.day]?.status;
        if (st === 'present') present += 1;
        else if (st === 'absent') absent += 1;
        else if (st === 'late') late += 1;
        else if (st === 'half_day') halfDay += 1;
        else if (st === 'leave') leave += 1;
      });

      const marked = present + absent + late + halfDay + leave;
      const pct =
        marked > 0 ? (((present + late + halfDay * 0.5) / marked) * 100).toFixed(1) : '0.0';

      return { ...d, present, absent, late, halfDay, leave, marked, percentage: pct };
    });
  }, [monthDays, attendanceMatrix]);

  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const schoolName = localStorage.getItem('schoolName') || 'Digital School';

    doc.setFontSize(14);
    doc.text(`${schoolName} - Attendance Report (${month})`, 14, 15);
    doc.setFontSize(10);
    doc.text(
      `Class: ${classValue} | Division: ${divisionValue || 'All'} | Total Students: ${overallStats.totalStudents} | Avg Attendance: ${overallStats.avgPercentage}%`,
      14,
      22
    );

    autoTable(doc, {
      startY: 28,
      head: [['Roll No', 'Student Name', 'Present', 'Absent', 'Late', 'Half Day', 'Leave', 'Attendance %']],
      body: attendanceMatrix.map((r) => [
        r.rollNo,
        r.name,
        r.present,
        r.absent,
        r.late,
        r.halfDay,
        r.leave,
        `${r.percentage}%`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [3, 54, 94] },
    });

    doc.save(`Attendance_Report_${classValue}_${month}.pdf`);
  };

  const handleExportExcel = () => {
    const studentRows = attendanceMatrix.map((r) => {
      const base = {
        'Roll No': r.rollNo,
        'Student Name': r.name,
        Present: r.present,
        Absent: r.absent,
        Late: r.late,
        'Half Day': r.halfDay,
        Leave: r.leave,
        'Working Days': r.workingDays,
        'Attendance %': `${r.percentage}%`,
      };
      monthDays.forEach((d) => {
        const cell = r.dayMap[d.day];
        base[`Day ${d.day}`] = d.isNonWorking
          ? 'H'
          : cell?.status
          ? STATUS_MAP[cell.status]?.short || cell.status
          : '-';
      });
      return base;
    });

    const dailyRows = dailySummary.map((d) => ({
      Date: d.dateStr,
      Status: d.isNonWorking ? `Holiday (${d.nonWorkingReason})` : 'Working Day',
      Present: d.present,
      Absent: d.absent,
      Late: d.late,
      'Half Day': d.halfDay,
      Leave: d.leave,
      'Attendance %': d.percentage !== null ? `${d.percentage}%` : 'Holiday',
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(studentRows), 'Student-wise');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dailyRows), 'Daily Summary');
    XLSX.writeFile(wb, `Attendance_Report_${classValue}_${month}.xlsx`);
  };

  return (
    <div className="container-fluid attendance-page-container">
      <AlertMessage message={alertMessage} show={showAlert} />
      {savingData && (
        <img
          width="80px"
          className="registerLoading"
          src={loadingspinner}
          alt="Loading"
          style={{ top: '50%', left: '50%' }}
        />
      )}

      <div className="card border-0 shadow-sm bg-white rounded-3">
        <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h4 className="mb-0 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
              {language === 'English' ? 'Attendance Report' : 'उपस्थिती अहवाल'}
            </h4>
            <small className="text-muted">
              Monthly statistics, student-wise breakdown, daily summary, and calendar
            </small>
          </div>

          {reportGenerated && attendanceMatrix.length > 0 && (
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleExportPDF}>
                Export PDF
              </button>
              <button type="button" className="btn btn-outline-success btn-sm" onClick={handleExportExcel}>
                Export Excel
              </button>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => window.print()}>
                Print Report
              </button>
            </div>
          )}
        </div>

        <div className="card-body p-3 p-md-4" ref={printRef}>
          {/* Filters */}
          <div className="row g-3 align-items-end mb-4">
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                {language === 'English' ? 'Class' : 'वर्ग'}
              </label>
              <select value={classValue} onChange={handleClassChange} className="form-select">
                <option value="">{language === 'English' ? 'Select Class' : 'वर्ग निवडा'}</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                {language === 'English' ? 'Division' : 'तुकडी'}
              </label>
              <select
                value={divisionValue}
                onChange={(e) => {
                  setDivisionValue(e.target.value);
                  setReportGenerated(false);
                }}
                className="form-select"
                disabled={!classValue || allDivisions.length === 0}
              >
                <option value="">
                  {allDivisions.length === 0 ? 'All / No Division' : 'All Divisions'}
                </option>
                {allDivisions.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                {language === 'English' ? 'Month' : 'महिना'}
              </label>
              <input
                type="month"
                value={month}
                onChange={(e) => {
                  setMonth(e.target.value);
                  setReportGenerated(false);
                }}
                className="form-control"
              />
            </div>

            <div className="col-12 col-md-3">
              <button type="button" className="btn btn-primary w-100" onClick={handleGenerateReport}>
                {language === 'English' ? 'Generate Report' : 'अहवाल तयार करा'}
              </button>
            </div>
          </div>

          {reportGenerated && (
            <>
              {/* Statistics Cards */}
              <div className="row g-2 mb-4">
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border bg-light text-center">
                    <div className="small text-muted">Total Students</div>
                    <div className="fs-4 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
                      {overallStats.totalStudents}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border text-center" style={{ backgroundColor: '#eef5ff' }}>
                    <div className="small text-primary fw-semibold">Attendance %</div>
                    <div className="fs-4 fw-bold text-primary">{overallStats.avgPercentage}%</div>
                  </div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border text-center" style={{ backgroundColor: '#eaf6ee' }}>
                    <div className="small text-success fw-semibold">Total Present</div>
                    <div className="fs-4 fw-bold text-success">{overallStats.totalPresent}</div>
                  </div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border text-center" style={{ backgroundColor: '#fdecec' }}>
                    <div className="small text-danger fw-semibold">Total Absent</div>
                    <div className="fs-4 fw-bold text-danger">{overallStats.totalAbsent}</div>
                  </div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border text-center" style={{ backgroundColor: '#fff8e1' }}>
                    <div className="small text-dark fw-semibold">Late / Half Day</div>
                    <div className="fs-4 fw-bold text-dark">
                      {overallStats.totalLate + overallStats.totalHalfDay}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-2">
                  <div className="p-3 rounded border bg-light text-center">
                    <div className="small text-muted">Working / Holidays</div>
                    <div className="fs-5 fw-bold">
                      {overallStats.workingDays} / {overallStats.holidays}
                    </div>
                  </div>
                </div>
              </div>

              {students.length === 0 ? (
                <div className="alert alert-info">
                  No students found in the database for {classValue}
                  {divisionValue ? ` - ${divisionValue}` : ''}.
                </div>
              ) : (
                <>
                  {/* View Tabs */}
                  <ul className="nav nav-tabs mb-3">
                    <li className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${activeTab === 'student' ? 'active fw-semibold' : ''}`}
                        onClick={() => setActiveTab('student')}
                      >
                        Student-wise Monthly Attendance
                      </button>
                    </li>
                    <li className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${activeTab === 'daily' ? 'active fw-semibold' : ''}`}
                        onClick={() => setActiveTab('daily')}
                      >
                        Daily Attendance Summary
                      </button>
                    </li>
                    <li className="nav-item">
                      <button
                        type="button"
                        className={`nav-link ${activeTab === 'calendar' ? 'active fw-semibold' : ''}`}
                        onClick={() => setActiveTab('calendar')}
                      >
                        Monthly Attendance Calendar
                      </button>
                    </li>
                  </ul>

                  {/* Tab 1: Student-wise Monthly Attendance */}
                  {activeTab === 'student' && (
                    <div className="table-responsive">
                      <table className="table table-bordered table-hover align-middle">
                        <thead className="table-light">
                          <tr>
                            <th>Roll No</th>
                            <th>Student Name</th>
                            <th className="text-center">Present</th>
                            <th className="text-center">Absent</th>
                            <th className="text-center">Late</th>
                            <th className="text-center">Half Day</th>
                            <th className="text-center">Leave</th>
                            <th className="text-center">Working Days</th>
                            <th className="text-center">Attendance %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceMatrix.map((row) => {
                            const isLow = row.markedDays > 0 && row.percentage < warningThreshold;
                            return (
                              <tr key={row.srNo} className={isLow ? 'table-warning' : ''}>
                                <td>{row.rollNo}</td>
                                <td>
                                  {row.name}
                                  {isLow && (
                                    <span className="badge bg-danger ms-2">
                                      Below {warningThreshold}%
                                    </span>
                                  )}
                                </td>
                                <td className="text-center text-success fw-semibold">{row.present}</td>
                                <td className="text-center text-danger fw-semibold">{row.absent}</td>
                                <td className="text-center">{row.late}</td>
                                <td className="text-center">{row.halfDay}</td>
                                <td className="text-center">{row.leave}</td>
                                <td className="text-center">{row.workingDays}</td>
                                <td className="text-center fw-bold">{row.percentage}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Tab 2: Daily Attendance Summary */}
                  {activeTab === 'daily' && (
                    <div className="table-responsive">
                      <table className="table table-bordered table-sm align-middle">
                        <thead className="table-light">
                          <tr>
                            <th>Date</th>
                            <th>Day Type</th>
                            <th className="text-center">Present</th>
                            <th className="text-center">Absent</th>
                            <th className="text-center">Late</th>
                            <th className="text-center">Half Day</th>
                            <th className="text-center">Leave</th>
                            <th className="text-center">Attendance %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dailySummary.map((d) => (
                            <tr key={d.dateStr} className={d.isNonWorking ? 'table-secondary' : ''}>
                              <td>{d.dateStr}</td>
                              <td>
                                {d.isNonWorking ? (
                                  <span className="badge bg-secondary">{d.nonWorkingReason}</span>
                                ) : (
                                  'Working Day'
                                )}
                              </td>
                              <td className="text-center">{d.isNonWorking ? '-' : d.present}</td>
                              <td className="text-center">{d.isNonWorking ? '-' : d.absent}</td>
                              <td className="text-center">{d.isNonWorking ? '-' : d.late}</td>
                              <td className="text-center">{d.isNonWorking ? '-' : d.halfDay}</td>
                              <td className="text-center">{d.isNonWorking ? '-' : d.leave}</td>
                              <td className="text-center fw-semibold">
                                {d.isNonWorking ? 'Excluded' : `${d.percentage}%`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Tab 3: Monthly Attendance Calendar */}
                  {activeTab === 'calendar' && (
                    <div className="row g-2">
                      {dailySummary.map((d) => (
                        <div key={d.dateStr} className="col-6 col-sm-4 col-md-3 col-lg-2">
                          <div
                            className={`p-2 rounded border h-100 ${
                              d.isNonWorking ? 'bg-light text-muted' : 'bg-white'
                            }`}
                          >
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong>Day {d.day}</strong>
                              {d.isNonWorking ? (
                                <span className="badge bg-secondary">Holiday</span>
                              ) : (
                                <span className="badge bg-primary">{d.percentage}%</span>
                              )}
                            </div>
                            {d.isNonWorking ? (
                              <small>{d.nonWorkingReason}</small>
                            ) : (
                              <div className="small">
                                <span className="text-success me-2">P: {d.present}</span>
                                <span className="text-danger me-2">A: {d.absent}</span>
                                <span className="text-dark">L: {d.late}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default PresentyReport;
