import React, { useState, useEffect, useMemo } from 'react';
import { Pie } from 'react-chartjs-2';
import 'chart.js/auto';
import AlertMessage from '../../AlertMessage';
import loadingspinner from '../../assets/images/loading2.gif';
import './attendance.css';
import {
  ATTENDANCE_STATUSES,
  STATUS_MAP,
  getClassDivData,
  getDivisionOptions,
  fetchStudentsByClassDivision,
  fetchAttendanceForDate,
  saveAttendanceBatch,
  deleteAttendanceForDate,
  isHolidayDate,
  isAuthorizedStaff,
  formatStudentName,
  getFirebaseBaseUrl,
} from './attendanceService';

function PresentySheet() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [classValue, setClassValue] = useState('');
  const [divisionValue, setDivisionValue] = useState('');
  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState({});
  const [allDivisions, setAllDivisions] = useState([]);

  const [studentData, setStudentData] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [hasExistingRecord, setHasExistingRecord] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editReason, setEditReason] = useState('');
  const [holidayStatus, setHolidayStatus] = useState({ isHoliday: false, reason: '' });

  const [language, setLanguage] = useState(localStorage.getItem('language') || 'English');
  const [alertMessage, setAlertMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [savingData, setSavingData] = useState(false);

  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppSent, setWhatsAppSent] = useState(false);
  const [lastSubmittedAttendance, setLastSubmittedAttendance] = useState([]);

  const udiseNumber = localStorage.getItem('udiseNumber');
  const authorized = isAuthorizedStaff();

  useEffect(() => {
    if (alertMessage) {
      setShowAlert(true);
      const timeoutId = setTimeout(() => {
        setShowAlert(false);
        setAlertMessage('');
      }, 3500);
      return () => clearTimeout(timeoutId);
    }
  }, [alertMessage]);

  useEffect(() => {
    setLanguage(localStorage.getItem('language') || 'English');
    const { classes: clsList, divisions: divMap } = getClassDivData();
    setClasses(clsList);
    setDivisions(divMap);
    setAllDivisions(getDivisionOptions('', divMap));
  }, [udiseNumber]);

  useEffect(() => {
    let active = true;
    const checkHoliday = async () => {
      if (!selectedDate) return;
      const info = await isHolidayDate(selectedDate, udiseNumber);
      if (active) setHolidayStatus(info);
    };
    checkHoliday();
    return () => {
      active = false;
    };
  }, [selectedDate, udiseNumber]);

  useEffect(() => {
    let active = true;
    const loadStudentsAndAttendance = async () => {
      if (!classValue) {
        setStudentData([]);
        setAttendance([]);
        setHasExistingRecord(false);
        setIsEditMode(false);
        return;
      }

      setSavingData(true);
      try {
        const classStudents = await fetchStudentsByClassDivision(classValue);
        if (!active) return;
        const studentDivisions = classStudents
          .map((student) => String(student.division || '').trim())
          .filter(Boolean);
        const availableDivisions = getDivisionOptions(classValue, divisions, studentDivisions);
        setAllDivisions(availableDivisions);

        const students = divisionValue
          ? classStudents.filter(
              (student) => String(student.division || '').trim() === divisionValue
            )
          : classStudents;
        setStudentData(students);

        if (students.length === 0) {
          setAttendance([]);
          setHasExistingRecord(false);
          setIsEditMode(false);
          return;
        }

        const fetched = await fetchAttendanceForDate(students, selectedDate);
        if (!active) return;
        const alreadySaved = fetched.some((item) => item.exists);
        setAttendance(fetched);
        setHasExistingRecord(alreadySaved);
        setIsEditMode(false);
        setEditReason('');
      } catch (err) {
        console.error('Error loading attendance:', err);
        if (active) setAlertMessage('Failed to load students or attendance records.');
      } finally {
        if (active) setSavingData(false);
      }
    };

    loadStudentsAndAttendance();
    return () => {
      active = false;
    };
  }, [classValue, divisionValue, selectedDate, divisions]);

  const handleClassChange = (e) => {
    const selected = e.target.value;
    setClassValue(selected);
    setDivisionValue('');
    setLastSubmittedAttendance([]);
    setWhatsAppSent(false);
    setAllDivisions(getDivisionOptions(selected, divisions));
  };

  const handleDivisionChange = (e) => {
    setDivisionValue(e.target.value);
    setLastSubmittedAttendance([]);
    setWhatsAppSent(false);
  };

  const handleStatusChange = (srNo, newStatus) => {
    if (hasExistingRecord && !isEditMode) return;
    setAttendance((prev) =>
      prev.map((item) => (item.srNo === srNo ? { ...item, status: newStatus } : item))
    );
  };

  const handleRemarkChange = (srNo, remark) => {
    if (hasExistingRecord && !isEditMode) return;
    setAttendance((prev) =>
      prev.map((item) => (item.srNo === srNo ? { ...item, remark } : item))
    );
  };

  const markAllStatus = (status) => {
    if (hasExistingRecord && !isEditMode) return;
    setAttendance((prev) => prev.map((item) => ({ ...item, status })));
  };

  const counts = useMemo(() => {
    const summary = {
      total: studentData.length,
      present: 0,
      absent: 0,
      late: 0,
      half_day: 0,
      leave: 0,
    };
    attendance.forEach((item) => {
      if (summary[item.status] !== undefined) {
        summary[item.status] += 1;
      }
    });
    return summary;
  }, [attendance, studentData.length]);

  const chartData = useMemo(
    () => ({
      labels: ['Present', 'Absent', 'Late', 'Half Day', 'Leave'],
      datasets: [
        {
          data: [counts.present, counts.absent, counts.late, counts.half_day, counts.leave],
          backgroundColor: ['#198754', '#dc3545', '#ffc107', '#0dcaf0', '#6c757d'],
        },
      ],
    }),
    [counts]
  );

  const handleSaveAttendance = async () => {
    if (!classValue) {
      setAlertMessage(language === 'English' ? 'Please select a class.' : 'कृपया वर्ग निवडा.');
      return;
    }
    if (!selectedDate) {
      setAlertMessage(language === 'English' ? 'Please select a date.' : 'कृपया तारीख निवडा.');
      return;
    }
    if (studentData.length === 0) {
      setAlertMessage(language === 'English' ? 'No students to mark attendance.' : 'विद्यार्थी उपलब्ध नाहीत.');
      return;
    }
    if (hasExistingRecord && !isEditMode) {
      setAlertMessage(
        language === 'English'
          ? 'Attendance already saved for this date. Click Edit Attendance to modify.'
          : 'या तारखेची हजेरी आधीच जतन आहे. बदलण्यासाठी Edit Attendance वापरा.'
      );
      return;
    }
    if (isEditMode && !authorized) {
      setAlertMessage('Only authorized staff can edit saved attendance.');
      return;
    }

    setSavingData(true);
    try {
      await saveAttendanceBatch({
        udiseNumber,
        classValue,
        divisionValue,
        dateStr: selectedDate,
        entries: attendance,
        students: studentData,
        isEditMode,
        editReason,
      });

      setLastSubmittedAttendance([...attendance]);
      setWhatsAppSent(false);
      setHasExistingRecord(true);
      setIsEditMode(false);
      setEditReason('');
      setAlertMessage(
        isEditMode
          ? language === 'English'
            ? 'Attendance updated and change history recorded!'
            : 'हजेरी अद्यतनित केली आणि बदल इतिहास जतन केला!'
          : language === 'English'
          ? 'Attendance saved successfully!'
          : 'हजेरी यशस्वीरित्या जतन केली!'
      );
    } catch (err) {
      setAlertMessage(err.message || 'Failed to save attendance.');
    } finally {
      setSavingData(false);
    }
  };

  const handleEnableEdit = () => {
    if (!authorized) {
      setAlertMessage('You are not authorized to edit saved attendance.');
      return;
    }
    setIsEditMode(true);
  };

  const markAsHoliday = async () => {
    if (
      !window.confirm(
        language === 'English'
          ? 'Are you sure you want to mark this day as a holiday? This will remove attendance data for this date.'
          : 'तुम्हाला हा दिवस सुट्टी म्हणून चिन्हांकित करायचा आहे का? या दिवसाचा हजेरी डेटा हटवला जाईल.'
      )
    ) {
      return;
    }

    setSavingData(true);
    try {
      await deleteAttendanceForDate({ udiseNumber, students: studentData, dateStr: selectedDate });
      const refreshed = await fetchAttendanceForDate(studentData, selectedDate);
      setAttendance(refreshed);
      setHasExistingRecord(false);
      setIsEditMode(false);
      setLastSubmittedAttendance([]);
      setAlertMessage(
        language === 'English' ? 'Attendance cleared for holiday.' : 'सुट्टीसाठी हजेरी साफ केली.'
      );
    } catch (err) {
      console.error(err);
      setAlertMessage('Failed to clear attendance for holiday.');
    } finally {
      setSavingData(false);
    }
  };

  const sendAttendanceOnWhatsApp = async () => {
    const firebaseUrl = getFirebaseBaseUrl();
    if (!firebaseUrl || !udiseNumber) {
      setAlertMessage('Parent SMS/WhatsApp service is not configured in this environment.');
      return;
    }

    setSendingWhatsApp(true);
    try {
      const configRes = await fetch(`${firebaseUrl}/schoolRegister/${udiseNumber}/whatsappConfig.json`);
      const whatsappConfig = await configRes.json();

      if (!whatsappConfig || !whatsappConfig.enabled || !whatsappConfig.attendanceWebhook) {
        setAlertMessage('Parent SMS/WhatsApp notification is not configured or disabled for this school.');
        return;
      }

      const webhookTemplate = whatsappConfig.attendanceWebhook;
      const schoolName = localStorage.getItem('schoolName') || 'School';
      const formattedDate = new Date(selectedDate).toLocaleDateString('en-GB');

      await Promise.all(
        studentData.map(async (student) => {
          const attRecord = lastSubmittedAttendance.find((a) => a.srNo === student.srNo);
          const statusObj = STATUS_MAP[attRecord?.status] || STATUS_MAP.absent;
          let phone = (student.fMobile || '').toString().trim().replace(/\D/g, '');
          if (!phone) return;
          if (!phone.startsWith('91')) phone = `91${phone}`;

          const studentName = formatStudentName(student);
          const remark = attRecord?.remark || (attRecord?.status === 'present' ? 'On Time' : 'Attendance Update');

          const url = webhookTemplate
            .replace(/number=[^&]+/, `number=${phone}`)
            .replace(/studentname/gi, encodeURIComponent(studentName))
            .replace(/attendancestatus/gi, encodeURIComponent(statusObj.label))
            .replace(/date/gi, encodeURIComponent(formattedDate))
            .replace(/class/gi, encodeURIComponent(classValue))
            .replace(/division/gi, encodeURIComponent(divisionValue))
            .replace(/schoolname/gi, encodeURIComponent(schoolName))
            .replace(/remark/gi, encodeURIComponent(remark))
            .replace(/contactnumber/gi, encodeURIComponent(phone));

          await fetch(url, { method: 'GET', mode: 'no-cors' });
        })
      );

      setWhatsAppSent(true);
      setAlertMessage('Parent notifications sent successfully!');
    } catch (err) {
      console.error('Error sending parent notifications:', err);
      setAlertMessage('Failed to send parent notifications.');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const inputsDisabled = hasExistingRecord && !isEditMode;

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
              {language === 'English' ? 'Take Attendance' : 'उपस्थिती पत्रक'}
            </h4>
            <small className="text-muted">
              {language === 'English'
                ? 'Mark daily student attendance, remarks, and corrections'
                : 'दैनिक विद्यार्थी हजेरी, शेरा आणि दुरुस्ती नोंदवा'}
            </small>
          </div>
          {hasExistingRecord && (
            <span className={`badge ${isEditMode ? 'bg-warning text-dark' : 'bg-primary'} px-3 py-2`}>
              {isEditMode ? 'Editing Saved Attendance' : 'Attendance Recorded'}
            </span>
          )}
        </div>

        <div className="card-body p-3 p-md-4">
          {/* Filters & Chart */}
          <div className="row g-3 align-items-center mb-4">
            <div className="col-12 col-lg-8">
              <div className="row g-3">
                <div className="col-12 col-sm-4">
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

                <div className="col-12 col-sm-4">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    {language === 'English' ? 'Division' : 'तुकडी'}
                  </label>
                  <select
                    value={divisionValue}
                    onChange={handleDivisionChange}
                    className="form-select"
                    disabled={!classValue || allDivisions.length === 0}
                  >
                    <option value="">
                      {allDivisions.length === 0
                        ? language === 'English'
                          ? 'All / No Division'
                          : 'सर्व / तुकडी नाही'
                        : language === 'English'
                        ? 'Select Division'
                        : 'तुकडी निवडा'}
                    </option>
                    {allDivisions.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-sm-4">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    {language === 'English' ? 'Date' : 'तारीख'}
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="form-control"
                  />
                </div>
              </div>

              {holidayStatus.isHoliday && (
                <div className="alert alert-warning mt-3 mb-0 py-2">
                  <strong>Non-working Day / Holiday:</strong> {holidayStatus.reason}. Attendance cannot be saved on this date.
                </div>
              )}
            </div>

            <div className="col-12 col-lg-4 d-flex justify-content-center">
              <div style={{ width: '170px', height: '170px' }}>
                <Pie data={chartData} options={{ plugins: { legend: { display: false } } }} />
              </div>
            </div>
          </div>

          {/* Bulk Action Bar */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={() => markAllStatus('present')}
                disabled={!classValue || studentData.length === 0 || inputsDisabled}
              >
                Mark All Present
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => markAllStatus('absent')}
                disabled={!classValue || studentData.length === 0 || inputsDisabled}
              >
                Mark All Absent
              </button>
            </div>

            {isEditMode && (
              <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ maxWidth: '380px' }}>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Reason for attendance correction (optional)"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Student Attendance Table */}
          <div className="table-responsive" style={{ maxHeight: '440px' }}>
            <table className="table table-bordered table-hover align-middle mb-0">
              <thead className="table-light sticky-top">
                <tr>
                  <th style={{ width: '90px' }}>{language === 'English' ? 'Roll No' : 'हजेरी क्र.'}</th>
                  <th>{language === 'English' ? 'Student Name' : 'विद्यार्थ्याचे नाव'}</th>
                  <th style={{ minWidth: '340px' }}>{language === 'English' ? 'Status' : 'स्थिती'}</th>
                  <th style={{ minWidth: '180px' }}>{language === 'English' ? 'Remarks' : 'शेरा'}</th>
                </tr>
              </thead>
              <tbody>
                {!classValue ? (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-4">
                      {language === 'English'
                        ? 'Please select a class to view students.'
                        : 'विद्यार्थ्यांना पाहण्यासाठी वर्ग निवडा.'}
                    </td>
                  </tr>
                ) : studentData.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-4">
                      {language === 'English'
                        ? 'No students found in the database for the selected class/division.'
                        : 'निवडलेल्या वर्गासाठी कोणतेही विद्यार्थी सापडले नाहीत.'}
                    </td>
                  </tr>
                ) : (
                  studentData.map((student) => {
                    const entry = attendance.find((a) => a.srNo === student.srNo) || {
                      status: 'present',
                      remark: '',
                    };
                    return (
                      <tr key={student.srNo}>
                        <td className="fw-semibold">{student.rollNo || '-'}</td>
                        <td>{formatStudentName(student)}</td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {ATTENDANCE_STATUSES.map((st) => {
                              const selected = entry.status === st.value;
                              return (
                                <button
                                  key={st.value}
                                  type="button"
                                  disabled={inputsDisabled}
                                  onClick={() => handleStatusChange(student.srNo, st.value)}
                                  className={`btn btn-sm ${
                                    selected ? st.badgeClass : 'btn-outline-secondary'
                                  }`}
                                >
                                  {language === 'English' ? st.label : st.marathi}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Add remark..."
                            disabled={inputsDisabled}
                            value={entry.remark || ''}
                            onChange={(e) => handleRemarkChange(student.srNo, e.target.value)}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="d-flex flex-wrap gap-2 align-items-center mt-3">
            {(!hasExistingRecord || isEditMode) && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveAttendance}
                disabled={!classValue || studentData.length === 0 || holidayStatus.isHoliday}
              >
                {isEditMode
                  ? language === 'English'
                    ? 'Save Changes'
                    : 'बदल जतन करा'
                  : language === 'English'
                  ? 'Save Attendance'
                  : 'हजेरी जतन करा'}
              </button>
            )}

            {hasExistingRecord && !isEditMode && (
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={handleEnableEdit}
                disabled={!authorized}
                title={authorized ? 'Edit attendance for this date' : 'Authorized staff only'}
              >
                {language === 'English' ? 'Edit Attendance' : 'हजेरी बदला'}
              </button>
            )}

            {isEditMode && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setIsEditMode(false)}
              >
                Cancel Edit
              </button>
            )}

            {lastSubmittedAttendance.length > 0 && (
              <button
                type="button"
                className="btn text-white"
                style={{ backgroundColor: whatsAppSent ? '#25D366' : '#128C7E' }}
                onClick={sendAttendanceOnWhatsApp}
                disabled={sendingWhatsApp}
              >
                {sendingWhatsApp
                  ? 'Sending...'
                  : whatsAppSent
                  ? 'Notifications Sent'
                  : 'Send Parent Notification'}
              </button>
            )}

            {hasExistingRecord && (
              <button
                type="button"
                className="btn btn-warning"
                onClick={markAsHoliday}
                disabled={!classValue || !selectedDate}
              >
                {language === 'English' ? 'Mark as Holiday' : 'सुट्टी म्हणून चिन्हांकित करा'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PresentySheet;
