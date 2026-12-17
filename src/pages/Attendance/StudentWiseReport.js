import React, { useState, useEffect, useMemo } from 'react';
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
  getAcademicYearOptions,
  computeStudentMonthlyStats,
  formatStudentName,
} from './attendanceService';

function StudentWiseReport() {
  const [academicYear, setAcademicYear] = useState('All');
  const [classValue, setClassValue] = useState('');
  const [divisionValue, setDivisionValue] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedSrNo, setSelectedSrNo] = useState('');

  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState({});
  const [allDivisions, setAllDivisions] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [monthDays, setMonthDays] = useState([]);
  const [warningThreshold, setWarningThreshold] = useState(75);

  const [loading, setLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);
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
    const { classes: clsList, divisions: divMap } = getClassDivData();
    setClasses(clsList);
    setDivisions(divMap);
    setAllDivisions(getDivisionOptions('', divMap));
  }, [udiseNumber]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      if (!classValue) {
        setStudents([]);
        setSelectedSrNo('');
        return;
      }
      setLoading(true);
      try {
        const [classStudents, allAtt, workingInfo] = await Promise.all([
          fetchStudentsByClassDivision(classValue, divisionValue),
          fetchAllAttendanceRecords(),
          getMonthWorkingDays(month, udiseNumber),
        ]);
        if (!active) return;
        setStudents(classStudents);
        setAttendanceRecords(allAtt);
        setMonthDays(workingInfo.days);
        setWarningThreshold(workingInfo.settings.warningPercentage || 75);
        if (classStudents.length > 0 && !classStudents.some((s) => s.srNo === selectedSrNo)) {
          setSelectedSrNo(classStudents[0].srNo);
        } else if (classStudents.length === 0) {
          setSelectedSrNo('');
        }
      } catch (err) {
        console.error(err);
        if (active) setAlertMessage('Failed to load student-wise attendance.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [classValue, divisionValue, month, udiseNumber]);

  const academicYearOptions = useMemo(() => getAcademicYearOptions(students), [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (academicYear === 'All') return true;
      const yr = s.educationalYear || s.year || '';
      return !yr || yr === academicYear;
    });
  }, [students, academicYear]);

  const studentSummaryList = useMemo(() => {
    return filteredStudents.map((student) => {
      const stats = computeStudentMonthlyStats(student, attendanceRecords, monthDays, month);
      return {
        ...student,
        name: formatStudentName(student),
        ...stats,
      };
    });
  }, [filteredStudents, attendanceRecords, monthDays, month]);

  const handleClassChange = (e) => {
    const selected = e.target.value;
    setClassValue(selected);
    setDivisionValue('');
    setSelectedSrNo('');
    setAllDivisions(getDivisionOptions(selected, divisions));
  };

  const selectedStudent = useMemo(
    () => studentSummaryList.find((s) => String(s.srNo) === String(selectedSrNo)) || null,
    [studentSummaryList, selectedSrNo]
  );

  const handleExportPDF = () => {
    if (!selectedStudent) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`Student Attendance Report - ${selectedStudent.name}`, 14, 15);
    doc.setFontSize(10);
    doc.text(
      `Academic Year: ${academicYear} | Class: ${classValue} ${divisionValue || ''} | Roll No: ${selectedStudent.rollNo || '-'} | Month: ${month} | Attendance: ${selectedStudent.percentage ?? 0}%`,
      14,
      22
    );

    autoTable(doc, {
      startY: 28,
      head: [['Date', 'Status', 'Remarks']],
      body: selectedStudent.rows.map((r) => [
        r.dateStr,
        r.isNonWorking ? `Holiday (${r.nonWorkingReason})` : r.status ? STATUS_MAP[r.status]?.label : 'Not Marked',
        r.remark || '-',
      ]),
      headStyles: { fillColor: [3, 54, 94] },
    });

    doc.save(`Student_Attendance_${selectedStudent.srNo}_${month}.pdf`);
  };

  const handleExportExcel = () => {
    if (!selectedStudent) return;
    const data = selectedStudent.rows.map((r) => ({
      Date: r.dateStr,
      Status: r.isNonWorking
        ? `Holiday (${r.nonWorkingReason})`
        : r.status
        ? STATUS_MAP[r.status]?.label
        : 'Not Marked',
      Remarks: r.remark || '',
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Student Attendance');
    XLSX.writeFile(wb, `Student_Attendance_${selectedStudent.srNo}_${month}.xlsx`);
  };

  return (
    <div className="container-fluid attendance-page-container">
      <AlertMessage message={alertMessage} show={showAlert} />
      {loading && (
        <img width="80px" className="registerLoading" src={loadingspinner} alt="Loading" style={{ top: '50%', left: '50%' }} />
      )}

      <div className="card border-0 shadow-sm bg-white rounded-3">
        <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h4 className="mb-0 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
              Student-wise Attendance Report
            </h4>
            <small className="text-muted">
              Class summary with low attendance highlighting (&lt; {warningThreshold}%) and per-student daily log
            </small>
          </div>
          {selectedStudent && (
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleExportPDF}>
                Export PDF
              </button>
              <button type="button" className="btn btn-outline-success btn-sm" onClick={handleExportExcel}>
                Export Excel
              </button>
            </div>
          )}
        </div>

        <div className="card-body p-3 p-md-4">
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-6 col-md-2">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Academic Year</label>
              <select className="form-select" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
                <option value="All">All Years</option>
                {academicYearOptions.map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Class</label>
              <select className="form-select" value={classValue} onChange={handleClassChange}>
                <option value="">Select Class</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6 col-md-2">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Division</label>
              <select
                className="form-select"
                value={divisionValue}
                onChange={(e) => setDivisionValue(e.target.value)}
                disabled={!classValue || allDivisions.length === 0}
              >
                <option value="">All Divisions</option>
                {allDivisions.map((div) => (
                  <option key={div} value={div}>{div}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6 col-md-2">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Month</label>
              <input type="month" className="form-control" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Student Detail View</label>
              <select
                className="form-select"
                value={selectedSrNo}
                onChange={(e) => setSelectedSrNo(e.target.value)}
                disabled={filteredStudents.length === 0}
              >
                {filteredStudents.length === 0 ? (
                  <option value="">No Students</option>
                ) : (
                  filteredStudents.map((st) => (
                    <option key={st.srNo} value={st.srNo}>
                      {st.rollNo ? `${st.rollNo} - ` : ''}{formatStudentName(st)}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {!classValue ? (
            <div className="alert alert-light border text-muted">Select a class to view student-wise attendance.</div>
          ) : studentSummaryList.length === 0 ? (
            <div className="alert alert-info">No students found in the database for the selected filters.</div>
          ) : (
            <>
              {/* Class Student-wise Summary Table */}
              <h6 className="fw-bold mb-2" style={{ color: 'rgb(3, 54, 94)' }}>
                Students Attendance Overview ({month})
              </h6>
              <div className="table-responsive mb-4">
                <table className="table table-bordered table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Roll No</th>
                      <th>Student Name</th>
                      <th className="text-center">Total Working Days</th>
                      <th className="text-center">Present Days</th>
                      <th className="text-center">Absent Days</th>
                      <th className="text-center">Attendance %</th>
                      <th style={{ width: '130px' }}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentSummaryList.map((st) => {
                      const isLow = st.percentage !== null && st.percentage < warningThreshold;
                      return (
                        <tr
                          key={st.srNo}
                          style={isLow ? { backgroundColor: '#fdecec', color: '#842029' } : undefined}
                        >
                          <td className="fw-semibold">{st.rollNo || '-'}</td>
                          <td className="fw-semibold">
                            {st.name}
                            {isLow && (
                              <span className="badge bg-danger ms-2">
                                Below {warningThreshold}%
                              </span>
                            )}
                          </td>
                          <td className="text-center">{st.workingDays}</td>
                          <td className="text-center fw-semibold">{st.presentDays}</td>
                          <td className="text-center fw-semibold">{st.absent}</td>
                          <td className={`text-center fw-bold ${isLow ? 'text-danger' : 'text-success'}`}>
                            {st.percentage !== null ? `${st.percentage}%` : 'No Attendance'}
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                String(selectedSrNo) === String(st.srNo)
                                  ? 'btn-primary'
                                  : 'btn-outline-primary'
                              }`}
                              onClick={() => setSelectedSrNo(st.srNo)}
                            >
                              {String(selectedSrNo) === String(st.srNo) ? 'Viewing' : 'View Log'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Selected Student Detailed Breakdown */}
              {selectedStudent && (
                <>
                  <h6 className="fw-bold mb-2" style={{ color: 'rgb(3, 54, 94)' }}>
                    Daily Attendance Log — {selectedStudent.name} (Roll No: {selectedStudent.rollNo || '-'})
                  </h6>

                  <div className="row g-2 mb-3">
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#eef5ff' }}>
                        <div className="small text-primary fw-semibold">Attendance %</div>
                        <div className="fs-4 fw-bold text-primary">{selectedStudent.percentage ?? 0}%</div>
                      </div>
                    </div>
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#eaf6ee' }}>
                        <div className="small text-success fw-semibold">Present</div>
                        <div className="fs-4 fw-bold text-success">{selectedStudent.presentDays}</div>
                      </div>
                    </div>
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#fdecec' }}>
                        <div className="small text-danger fw-semibold">Absent</div>
                        <div className="fs-4 fw-bold text-danger">{selectedStudent.absent}</div>
                      </div>
                    </div>
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#fff8e1' }}>
                        <div className="small text-dark fw-semibold">Late</div>
                        <div className="fs-4 fw-bold text-dark">{selectedStudent.late}</div>
                      </div>
                    </div>
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#e7f8fc' }}>
                        <div className="small text-info fw-semibold">Half Day</div>
                        <div className="fs-4 fw-bold text-info">{selectedStudent.halfDay}</div>
                      </div>
                    </div>
                    <div className="col-6 col-md-2">
                      <div className="p-2 rounded border text-center" style={{ backgroundColor: '#f1f3f5' }}>
                        <div className="small text-secondary fw-semibold">Leave</div>
                        <div className="fs-4 fw-bold text-secondary">{selectedStudent.leave}</div>
                      </div>
                    </div>
                  </div>

                  {selectedStudent.percentage !== null && selectedStudent.percentage < warningThreshold && (
                    <div className="alert alert-danger py-2">
                      <strong>Low Attendance Warning:</strong> {selectedStudent.name} is at{' '}
                      {selectedStudent.percentage}% (below the {warningThreshold}% threshold).
                    </div>
                  )}

                  <div className="table-responsive" style={{ maxHeight: '380px' }}>
                    <table className="table table-bordered table-sm align-middle">
                      <thead className="table-light sticky-top">
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedStudent.rows.map((r) => {
                          const stInfo = r.status ? STATUS_MAP[r.status] : null;
                          return (
                            <tr key={r.dateStr} className={r.isNonWorking ? 'table-secondary' : ''}>
                              <td>{r.dateStr}</td>
                              <td>
                                {r.isNonWorking ? (
                                  <span className="badge bg-secondary">Holiday ({r.nonWorkingReason})</span>
                                ) : stInfo ? (
                                  <span className={`badge ${stInfo.badgeClass}`}>{stInfo.label}</span>
                                ) : (
                                  <span className="text-muted">Not Marked</span>
                                )}
                              </td>
                              <td>{r.remark || '-'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentWiseReport;
