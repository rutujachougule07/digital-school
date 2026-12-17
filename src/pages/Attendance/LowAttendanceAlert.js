import React, { useState, useEffect, useMemo, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import AlertMessage from '../../AlertMessage';
import loadingspinner from '../../assets/images/loading2.gif';
import './attendance.css';
import {
  getClassDivData,
  getDivisionOptions,
  fetchStudentsByClassDivision,
  fetchAllAttendanceRecords,
  getMonthWorkingDays,
  getAttendanceSettings,
  saveAttendanceSettings,
  getAcademicYearOptions,
  computeStudentMonthlyStats,
  formatStudentName,
  isAuthorizedStaff,
} from './attendanceService';
import {
  getSchoolInfo,
  getWarningLetters,
  saveWarningLetterRecord,
  createLetterObject,
  getParentContacts,
  getParentDisplayName,
} from './warningLetterService';
import WarningLetterModal, {
  PrintableWarningLetter,
  renderLetterElementToPdf,
  printLetterElement,
} from './WarningLetterModal';
import WarningLetterHistory from './WarningLetterHistory';

function LowAttendanceAlert() {
  const [academicYear, setAcademicYear] = useState('All');
  const [classValue, setClassValue] = useState('');
  const [divisionValue, setDivisionValue] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [letterLanguage, setLetterLanguage] = useState('English');

  const [classes, setClasses] = useState([]);
  const [divisions, setDivisions] = useState({});
  const [allDivisions, setAllDivisions] = useState([]);

  const [warningThreshold, setWarningThreshold] = useState(75);
  const [settings, setSettings] = useState({ warningPercentage: 75, excludeSundays: true, excludeWeekends: false });
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [monthDays, setMonthDays] = useState([]);
  const [schoolInfo, setSchoolInfo] = useState({});
  const [warningLetters, setWarningLetters] = useState([]);

  const [selectedIds, setSelectedIds] = useState([]);
  const [detailStudent, setDetailStudent] = useState(null);
  const [previewLetter, setPreviewLetter] = useState(null);
  const [offscreenLetter, setOffscreenLetter] = useState(null);
  const [bulkLetters, setBulkLetters] = useState([]);

  const [loading, setLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);

  const offscreenRef = useRef(null);
  const bulkContainerRef = useRef(null);
  const udiseNumber = localStorage.getItem('udiseNumber');
  const authorized = isAuthorizedStaff();

  useEffect(() => {
    if (alertMessage) {
      setShowAlert(true);
      const t = setTimeout(() => {
        setShowAlert(false);
        setAlertMessage('');
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [alertMessage]);

  useEffect(() => {
    const { classes: clsList, divisions: divMap } = getClassDivData();
    setClasses(clsList);
    setDivisions(divMap);
    setAllDivisions(getDivisionOptions('', divMap));
  }, [udiseNumber]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cfg, workingInfo, classStudents, allAtt, school, letters] = await Promise.all([
        getAttendanceSettings(udiseNumber),
        getMonthWorkingDays(month, udiseNumber),
        fetchStudentsByClassDivision(classValue, divisionValue),
        fetchAllAttendanceRecords(),
        getSchoolInfo(udiseNumber),
        getWarningLetters(udiseNumber),
      ]);
      setSettings(cfg);
      setWarningThreshold(cfg.warningPercentage || 75);
      setMonthDays(workingInfo.days);
      setStudents(classStudents);
      setAttendanceRecords(allAtt);
      setSchoolInfo(school);
      setWarningLetters(letters);
      setSelectedIds([]);
    } catch (err) {
      console.error(err);
      setAlertMessage('Failed to load low attendance data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [classValue, divisionValue, month, udiseNumber]);

  const academicYearOptions = useMemo(() => getAcademicYearOptions(students), [students]);

  const effectiveThreshold = useMemo(() => {
    const num = Number(warningThreshold);
    return !Number.isNaN(num) && num >= 1 && num <= 100 ? num : 75;
  }, [warningThreshold]);

  const sentWarningLetters = useMemo(
    () =>
      warningLetters.filter(
        (l) => l.deliveryStatus === 'Sent' || l.deliveryStatus === 'Opened in WhatsApp'
      ),
    [warningLetters]
  );

  const handleClassChange = (e) => {
    const selected = e.target.value;
    setClassValue(selected);
    setDivisionValue('');
    setAllDivisions(getDivisionOptions(selected, divisions));
  };

  const handleSaveThreshold = async (e) => {
    e.preventDefault();
    if (!authorized) {
      setAlertMessage('Only authorized staff can change the warning percentage.');
      return;
    }
    setLoading(true);
    try {
      const updated = await saveAttendanceSettings(
        { ...settings, warningPercentage: Number(warningThreshold) },
        udiseNumber
      );
      setSettings(updated);
      setWarningThreshold(updated.warningPercentage);
      setAlertMessage(`Warning threshold saved (${updated.warningPercentage}%).`);
    } catch (err) {
      setAlertMessage(err.message || 'Invalid threshold.');
    } finally {
      setLoading(false);
    }
  };

  const lowAttendanceList = useMemo(() => {
    return students
      .filter((s) => {
        if (academicYear === 'All') return true;
        const yr = s.educationalYear || s.year || '';
        return !yr || yr === academicYear;
      })
      .map((student) => {
        const stats = computeStudentMonthlyStats(student, attendanceRecords, monthDays, month);
        return {
          ...student,
          srNo: student.srNo,
          rollNo: student.rollNo || '-',
          name: formatStudentName(student),
          parentName: getParentDisplayName(student),
          parentContacts: getParentContacts(student),
          className: student.currentClass || '-',
          division: student.division || '',
          workingDays: stats.workingDays,
          marked: stats.markedDays,
          presentDays: stats.presentDays,
          present: stats.present,
          absent: stats.absent,
          late: stats.late,
          halfDay: stats.halfDay,
          leave: stats.leave,
          percentage: stats.percentage,
        };
      })
      .filter((s) => s.percentage !== null && s.percentage < effectiveThreshold)
      .sort((a, b) => a.percentage - b.percentage);
  }, [students, attendanceRecords, monthDays, month, academicYear, effectiveThreshold]);

  const allSelected =
    lowAttendanceList.length > 0 && selectedIds.length === lowAttendanceList.length;

  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(lowAttendanceList.map((s) => s.srNo));
  };

  const toggleSelectOne = (srNo) => {
    setSelectedIds((prev) =>
      prev.includes(srNo) ? prev.filter((id) => id !== srNo) : [...prev, srNo]
    );
  };

  const findExistingLetter = (srNo) => {
    const period = `${academicYear || 'All'}|${month}`;
    return warningLetters.find((l) => String(l.srNo) === String(srNo) && l.reportingPeriod === period);
  };

  const generateOrOpenLetter = async (student, { openModal = true } = {}) => {
    if (!authorized) {
      setAlertMessage('Only authorized staff can generate warning letters.');
      return null;
    }

    const existing = findExistingLetter(student.srNo);
    if (existing) {
      const wantRegenerate = window.confirm(
        `A warning letter (${existing.letterNumber}) already exists for ${student.name} for ${month}.\n\nClick OK to regenerate a new letter in ${letterLanguage}, or Cancel to view the existing letter.`
      );
      if (!wantRegenerate) {
        if (openModal) setPreviewLetter(existing);
        return existing;
      }
    }

    const newLetter = createLetterObject({
      student,
      schoolInfo,
      academicYear,
      month,
      requiredPercentage: effectiveThreshold,
      language: letterLanguage,
      existingCount: warningLetters.length,
    });

    try {
      const saved = await saveWarningLetterRecord(newLetter, udiseNumber, {
        allowRegenerate: Boolean(existing),
      });
      setWarningLetters((prev) => [saved, ...prev]);
      if (openModal) setPreviewLetter(saved);
      setAlertMessage(`Warning letter ${saved.letterNumber} generated.`);
      return saved;
    } catch (err) {
      setAlertMessage(err.message || 'Failed to generate warning letter.');
      return null;
    }
  };

  const handleBulkGenerate = async () => {
    if (selectedIds.length === 0) {
      setAlertMessage('Please select at least one student.');
      return;
    }
    if (!authorized) {
      setAlertMessage('Only authorized staff can generate warning letters.');
      return;
    }

    setLoading(true);
    let createdCount = 0;
    let skippedCount = 0;
    const updatedLetters = [...warningLetters];

    try {
      for (const srNo of selectedIds) {
        const student = lowAttendanceList.find((s) => s.srNo === srNo);
        if (!student) continue;
        const existing = findExistingLetter(srNo);
        if (existing) {
          skippedCount += 1;
          continue;
        }
        const letter = createLetterObject({
          student,
          schoolInfo,
          academicYear,
          month,
          requiredPercentage: effectiveThreshold,
          language: letterLanguage,
          existingCount: updatedLetters.length,
        });
        const saved = await saveWarningLetterRecord(letter, udiseNumber, { allowRegenerate: false });
        updatedLetters.unshift(saved);
        createdCount += 1;
      }
      setWarningLetters(updatedLetters);
      setAlertMessage(
        `Generated ${createdCount} warning letter(s).${skippedCount > 0 ? ` Skipped ${skippedCount} duplicate(s).` : ''}`
      );
    } catch (err) {
      setAlertMessage(err.message || 'Bulk generation encountered an error.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDownloadPDF = async () => {
    if (selectedIds.length === 0) {
      setAlertMessage('Please select at least one student for bulk PDF download.');
      return;
    }

    setLoading(true);
    try {
      const lettersToExport = [];
      const currentLetters = [...warningLetters];

      for (const srNo of selectedIds) {
        const student = lowAttendanceList.find((s) => s.srNo === srNo);
        if (!student) continue;
        let letter = currentLetters.find(
          (l) => String(l.srNo) === String(srNo) && l.reportingPeriod === `${academicYear || 'All'}|${month}`
        );
        if (!letter) {
          const fresh = createLetterObject({
            student,
            schoolInfo,
            academicYear,
            month,
            requiredPercentage: effectiveThreshold,
            language: letterLanguage,
            existingCount: currentLetters.length,
          });
          letter = await saveWarningLetterRecord(fresh, udiseNumber, { allowRegenerate: false });
          currentLetters.unshift(letter);
        }
        lettersToExport.push(letter);
      }

      setWarningLetters(currentLetters);
      setBulkLetters(lettersToExport);

      // Wait for offscreen DOM render then capture each A4 page
      setTimeout(async () => {
        try {
          if (!bulkContainerRef.current) return;
          const nodes = Array.from(bulkContainerRef.current.children);
          const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
          const pdfWidth = pdf.internal.pageSize.getWidth();

          for (let i = 0; i < nodes.length; i++) {
            const canvas = await html2canvas(nodes[i], {
              scale: 2,
              useCORS: true,
              backgroundColor: '#ffffff',
            });
            const imgData = canvas.toDataURL('image/png');
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, Math.min(pdfHeight, 297));
          }

          pdf.save(`Bulk_Warning_Letters_${month}.pdf`);
          setAlertMessage(`Downloaded ${nodes.length} warning letter(s) as PDF.`);
        } catch (err) {
          console.error(err);
          setAlertMessage('Failed to build bulk PDF.');
        } finally {
          setBulkLetters([]);
          setLoading(false);
        }
      }, 350);
    } catch (err) {
      console.error(err);
      setAlertMessage(err.message || 'Bulk PDF failed.');
      setLoading(false);
    }
  };

  const handleHistoryDownload = (letter) => {
    setOffscreenLetter(letter);
    setTimeout(async () => {
      try {
        if (offscreenRef.current) {
          await renderLetterElementToPdf(
            offscreenRef.current,
            `Warning_Letter_${letter.studentName.replace(/\s+/g, '_')}_${letter.month}.pdf`
          );
        }
      } catch (err) {
        console.error(err);
        setAlertMessage('Failed to download PDF.');
      } finally {
        setOffscreenLetter(null);
      }
    }, 250);
  };

  const handleHistoryPrint = (letter) => {
    setOffscreenLetter(letter);
    setTimeout(() => {
      if (offscreenRef.current) {
        printLetterElement(offscreenRef.current, `Warning Letter - ${letter.studentName}`);
      }
      setOffscreenLetter(null);
    }, 250);
  };

  const handleLetterUpdated = (updatedLetter) => {
    setPreviewLetter(updatedLetter);
    setWarningLetters((prev) =>
      prev.map((item) => (item.id === updatedLetter.id ? updatedLetter : item))
    );
  };

  const handleHistoryRegenerate = async (oldLetter) => {
    if (!authorized) {
      setAlertMessage('Only authorized staff can regenerate warning letters.');
      return;
    }
    const confirmed = window.confirm(
      `Regenerate warning letter for ${oldLetter.studentName} (${oldLetter.month}) in ${letterLanguage}?`
    );
    if (!confirmed) return;

    const studentMatch = students.find((s) => String(s.srNo) === String(oldLetter.srNo));
    const stats = studentMatch
      ? computeStudentMonthlyStats(studentMatch, attendanceRecords, monthDays, oldLetter.month || month)
      : null;

    const regenerated = createLetterObject({
      student: {
        srNo: oldLetter.srNo,
        rollNo: oldLetter.rollNo,
        name: oldLetter.studentName,
        stdFather: studentMatch?.stdFather || '',
        stdSurname: studentMatch?.stdSurname || '',
        fMobile: studentMatch?.fMobile || '',
        mMobile: studentMatch?.mMobile || '',
        mobileNo: studentMatch?.mobileNo || '',
        className: oldLetter.className,
        division: oldLetter.division,
        workingDays: stats ? stats.workingDays : oldLetter.workingDays,
        presentDays: stats ? stats.presentDays : oldLetter.presentDays,
        absent: stats ? stats.absent : oldLetter.absentDays,
        late: stats ? stats.late : oldLetter.lateDays || 0,
        halfDay: stats ? stats.halfDay : oldLetter.halfDays || 0,
        leave: stats ? stats.leave : oldLetter.leaveDays || 0,
        percentage: stats && stats.percentage !== null ? stats.percentage : oldLetter.percentage,
      },
      schoolInfo,
      academicYear: oldLetter.academicYear || academicYear,
      month: oldLetter.month || month,
      requiredPercentage: effectiveThreshold,
      language: letterLanguage,
      existingCount: warningLetters.length,
    });

    try {
      const saved = await saveWarningLetterRecord(regenerated, udiseNumber, { allowRegenerate: true });
      setWarningLetters((prev) => [saved, ...prev]);
      setPreviewLetter(saved);
      setAlertMessage(`Regenerated warning letter ${saved.letterNumber} in ${letterLanguage}.`);
    } catch (err) {
      setAlertMessage(err.message || 'Failed to regenerate warning letter.');
    }
  };

  return (
    <div className="container-fluid attendance-page-container">
      <AlertMessage message={alertMessage} show={showAlert} />
      {loading && (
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
              Low Attendance Alert &amp; Warning Letters
            </h4>
            <small className="text-muted">
              Identify students below threshold, generate A4 warning letters (English/Hindi/Marathi), and share via WhatsApp
            </small>
          </div>
        </div>

        <div className="card-body p-3 p-md-4">
              {/* Filters */}
              <div className="row g-3 align-items-end mb-3">
                <div className="col-12 col-sm-6 col-md-2">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    Academic Year
                  </label>
                  <select
                    className="form-select"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                  >
                    <option value="All">All Years</option>
                    {academicYearOptions.map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-sm-6 col-md-2">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    Class
                  </label>
                  <select className="form-select" value={classValue} onChange={handleClassChange}>
                    <option value="">All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-sm-6 col-md-2">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    Division
                  </label>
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

                <div className="col-12 col-sm-6 col-md-2">
                  <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                    Month
                  </label>
                  <input
                    type="month"
                    className="form-control"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  />
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <form className="d-flex gap-2 align-items-end" onSubmit={handleSaveThreshold}>
                    <div className="flex-grow-1">
                      <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>
                        Warning Threshold (%)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        className="form-control"
                        value={warningThreshold}
                        onChange={(e) => setWarningThreshold(e.target.value)}
                        onBlur={() => {
                          if (warningThreshold === '' || Number(warningThreshold) < 1 || Number(warningThreshold) > 100) {
                            setWarningThreshold(75);
                          }
                        }}
                        disabled={!authorized}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={!authorized}>
                      Save
                    </button>
                  </form>
                </div>
              </div>

              {/* Language & Bulk Actions Bar */}
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 mb-3 rounded border bg-light">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <label className="fw-semibold small mb-0" style={{ color: 'rgb(3, 54, 94)' }}>
                    Letter Language:
                  </label>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: '150px' }}
                    value={letterLanguage}
                    onChange={(e) => setLetterLanguage(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Marathi">Marathi</option>
                  </select>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={selectedIds.length === 0}
                    onClick={handleBulkGenerate}
                  >
                    Generate Selected ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={selectedIds.length === 0}
                    onClick={handleBulkDownloadPDF}
                  >
                    Bulk Download PDF ({selectedIds.length})
                  </button>
                </div>
              </div>

              {/* Low Attendance Table */}
              {lowAttendanceList.length === 0 ? (
                <div className="alert alert-success mb-0">
                  No students are currently below {effectiveThreshold}% attendance for {month}.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: '40px' }} className="text-center">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={allSelected}
                            onChange={toggleSelectAll}
                            aria-label="Select all students"
                          />
                        </th>
                        <th>Roll No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Division</th>
                        <th className="text-center">Working Days</th>
                        <th className="text-center">Present</th>
                        <th className="text-center">Absent</th>
                        <th className="text-center">Attendance %</th>
                        <th style={{ minWidth: '310px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowAttendanceList.map((st) => {
                        const existing = findExistingLetter(st.srNo);
                        return (
                          <tr key={st.srNo}>
                            <td className="text-center">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={selectedIds.includes(st.srNo)}
                                onChange={() => toggleSelectOne(st.srNo)}
                                aria-label={`Select ${st.name}`}
                              />
                            </td>
                            <td>{st.rollNo}</td>
                            <td>
                              <div className="fw-semibold">{st.name}</div>
                              {existing && (
                                <small className="text-muted">
                                  Letter: {existing.letterNumber} ({existing.deliveryStatus})
                                </small>
                              )}
                            </td>
                            <td>{st.className}</td>
                            <td>{st.division || '-'}</td>
                            <td className="text-center">{st.workingDays}</td>
                            <td className="text-center text-success fw-semibold">{st.presentDays}</td>
                            <td className="text-center text-danger fw-semibold">{st.absent}</td>
                            <td className="text-center fw-bold text-danger">{st.percentage}%</td>
                            <td>
                              <div className="d-flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary btn-sm"
                                  onClick={() => setDetailStudent(st)}
                                >
                                  View Details
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => generateOrOpenLetter(st, { openModal: true })}
                                >
                                  Generate Warning Letter
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={async () => {
                                    const target = existing || (await generateOrOpenLetter(st, { openModal: false }));
                                    if (target) setPreviewLetter(target);
                                  }}
                                >
                                  WhatsApp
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

          <WarningLetterHistory
            letters={sentWarningLetters}
            onViewLetter={(letter) => setPreviewLetter(letter)}
            onDownloadLetter={handleHistoryDownload}
            onPrintLetter={handleHistoryPrint}
            onRegenerateLetter={handleHistoryRegenerate}
          />
        </div>
      </div>

      {/* View Student Details Modal */}
      {detailStudent && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
                  Student Attendance Details
                </h5>
                <button type="button" className="btn-close" onClick={() => setDetailStudent(null)} />
              </div>
              <div className="modal-body">
                <table className="table table-bordered table-sm mb-0">
                  <tbody>
                    <tr><th>Student Name</th><td>{detailStudent.name}</td></tr>
                    <tr><th>Parent / Guardian</th><td>{detailStudent.parentName}</td></tr>
                    <tr>
                      <th>Parent Contact(s)</th>
                      <td>
                        {detailStudent.parentContacts.length > 0
                          ? detailStudent.parentContacts.map((c) => `${c.label}: ${c.number}`).join(', ')
                          : 'No registered mobile number'}
                      </td>
                    </tr>
                    <tr><th>Class &amp; Division</th><td>{detailStudent.className} {detailStudent.division}</td></tr>
                    <tr><th>Roll Number</th><td>{detailStudent.rollNo}</td></tr>
                    <tr><th>Total Working Days</th><td>{detailStudent.workingDays}</td></tr>
                    <tr><th>Present Days</th><td>{detailStudent.presentDays}</td></tr>
                    <tr><th>Absent Days</th><td>{detailStudent.absent}</td></tr>
                    <tr><th>Late / Half Day / Leave</th><td>{detailStudent.late} / {detailStudent.halfDay} / {detailStudent.leave}</td></tr>
                    <tr>
                      <th>Attendance Percentage</th>
                      <td className="fw-bold text-danger">{detailStudent.percentage}% (Required: {effectiveThreshold}%)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const target = detailStudent;
                    setDetailStudent(null);
                    generateOrOpenLetter(target, { openModal: true });
                  }}
                >
                  Generate Warning Letter
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetailStudent(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Warning Letter Preview + PDF + Print + WhatsApp Modal */}
      <WarningLetterModal
        letter={previewLetter}
        show={Boolean(previewLetter)}
        onClose={() => setPreviewLetter(null)}
        udiseNumber={udiseNumber}
        onUpdated={handleLetterUpdated}
        onNotify={(msg) => setAlertMessage(msg)}
      />

      {/* Hidden offscreen containers for direct Download / Print / Bulk PDF */}
      <div style={{ position: 'fixed', left: '-9999px', top: 0, pointerEvents: 'none' }}>
        {offscreenLetter && <PrintableWarningLetter letter={offscreenLetter} innerRef={offscreenRef} />}
        {bulkLetters.length > 0 && (
          <div ref={bulkContainerRef}>
            {bulkLetters.map((item) => (
              <PrintableWarningLetter key={item.id} letter={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LowAttendanceAlert;
