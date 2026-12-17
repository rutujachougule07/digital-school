import React, { useState, useEffect, useMemo } from 'react';
import {
  getBaseFeetypeName,
  getInstallmentBreakdown,
  formatStudentFullName,
  getFeeTypesForYear,
  copyFeeTypesFromPreviousYear,
  bulkAssignFeeToStudents,
  fetchAllActiveStudents,
} from './feeService';

const FIN_YEARS = [
  '2019-2020', '2020-2021', '2021-2022', '2022-2023', '2023-2024',
  '2024-2025', '2025-2026', '2026-2027', '2027-2028', '2028-2029',
];

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0,0,0,0.55)',
  zIndex: 1060,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '16px',
};

const modalBoxStyle = {
  backgroundColor: '#fff',
  borderRadius: '8px',
  border: '1px solid #4a235a',
  width: '100%',
  maxWidth: '920px',
  maxHeight: '88vh',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
};

const headerStyle = {
  backgroundColor: '#03365e',
  color: '#fff',
  padding: '12px 18px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const purpleBtnStyle = {
  backgroundColor: '#4a235a',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  padding: '8px 16px',
  fontWeight: 'bold',
  fontSize: '13px',
  cursor: 'pointer',
};

export function BulkFeeAssignModal({
  show,
  onClose,
  finYear,
  feeTypes,
  classes,
  udiseNumber,
  onNotify,
  onAssigned,
}) {
  const [selectedFeeKey, setSelectedFeeKey] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterDivision, setFilterDivision] = useState('');
  const [students, setStudents] = useState([]);
  const [selectedSerials, setSelectedSerials] = useState([]);
  const [loading, setLoading] = useState(false);

  const activeFees = useMemo(
    () => feeTypes.filter((f) => f.active !== false && !f.schoolBus && Number(f.amount) > 0),
    [feeTypes]
  );

  useEffect(() => {
    if (!show) return;
    setSelectedSerials([]);
    setSelectedFeeKey(activeFees[0]?.feetype || '');
    const load = async () => {
      setLoading(true);
      try {
        const list = await fetchAllActiveStudents(udiseNumber);
        setStudents(list);
      } catch (error) {
        onNotify(error.message || 'Unable to load students for fee assignment.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [show, udiseNumber]);

  const selectedFeeObj = useMemo(
    () => activeFees.find((f) => f.feetype === selectedFeeKey) || null,
    [activeFees, selectedFeeKey]
  );

  useEffect(() => {
    if (selectedFeeObj && selectedFeeObj.classType && selectedFeeObj.classType !== 'All') {
      setFilterClass(selectedFeeObj.classType);
    }
  }, [selectedFeeObj]);

  const divisionOptions = useMemo(() => {
    const set = new Set();
    students.forEach((s) => {
      if ((!filterClass || s.currentClass === filterClass) && s.division) {
        set.add(s.division);
      }
    });
    return Array.from(set).sort();
  }, [students, filterClass]);

  const visibleStudents = useMemo(
    () =>
      students
        .filter((s) => !filterClass || filterClass === 'All' || s.currentClass === filterClass)
        .filter((s) => !filterDivision || s.division === filterDivision),
    [students, filterClass, filterDivision]
  );

  if (!show) return null;

  const allChecked =
    visibleStudents.length > 0 &&
    visibleStudents.every((s) => selectedSerials.includes(String(s.serialNo)));

  const toggleAll = () => {
    if (allChecked) {
      setSelectedSerials([]);
    } else {
      setSelectedSerials(visibleStudents.map((s) => String(s.serialNo)));
    }
  };

  const toggleOne = (serial) => {
    const id = String(serial);
    setSelectedSerials((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAssign = async () => {
    if (!selectedFeeObj) {
      onNotify('Please select an active fee type.');
      return;
    }
    const targetStudents = visibleStudents.filter((s) =>
      selectedSerials.includes(String(s.serialNo))
    );
    if (targetStudents.length === 0) {
      onNotify('Please select at least one student.');
      return;
    }

    setLoading(true);
    try {
      const { assignedCount, duplicateCount } = await bulkAssignFeeToStudents({
        finYear,
        feeTypeObj: selectedFeeObj,
        students: targetStudents,
        udiseNumber,
      });
      onNotify(
        `Assigned "${getBaseFeetypeName(selectedFeeObj.feetype)}" to ${assignedCount} student(s).` +
          (duplicateCount > 0 ? ` Skipped ${duplicateCount} duplicate(s).` : '')
      );
      if (onAssigned) onAssigned();
      onClose();
    } catch (err) {
      onNotify(err.message || 'Bulk fee assignment failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={modalOverlayStyle}>
      <div style={modalBoxStyle}>
        <div style={headerStyle}>
          <h5 className="mb-0 fw-bold">Bulk Fee Assign ({finYear})</h5>
          <button type="button" className="btn-close btn-close-white" onClick={onClose} />
        </div>

        <div className="p-3 overflow-auto">
          <div className="row g-2 mb-3">
            <div className="col-12 col-md-5">
              <label className="form-label small fw-bold" style={{ color: '#4a235a' }}>
                Select Active Fee Type
              </label>
              <select
                className="form-select form-select-sm"
                value={selectedFeeKey}
                onChange={(e) => setSelectedFeeKey(e.target.value)}
              >
                <option value="">-- Select Fee Type --</option>
                {activeFees.map((f) => (
                  <option key={f.feetype} value={f.feetype}>
                    {getBaseFeetypeName(f.feetype)} ({f.classType}) — ₹{f.amount}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-3">
              <label className="form-label small fw-bold" style={{ color: '#4a235a' }}>
                Class
              </label>
              <select
                className="form-select form-select-sm"
                value={filterClass}
                disabled={Boolean(selectedFeeObj && selectedFeeObj.classType && selectedFeeObj.classType !== 'All')}
                onChange={(e) => {
                  setFilterClass(e.target.value);
                  setFilterDivision('');
                  setSelectedSerials([]);
                }}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-2">
              <label className="form-label small fw-bold" style={{ color: '#4a235a' }}>
                Division
              </label>
              <select
                className="form-select form-select-sm"
                value={filterDivision}
                onChange={(e) => setFilterDivision(e.target.value)}
              >
                <option value="">All</option>
                {divisionOptions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-2 d-flex align-items-end">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm w-100"
                onClick={toggleAll}
                disabled={visibleStudents.length === 0}
              >
                {allChecked ? 'Unselect All' : 'Select Entire Class'}
              </button>
            </div>
          </div>

          {selectedFeeObj && (
            <div className="alert alert-info py-2 small mb-3">
              <strong>Fee:</strong> {getBaseFeetypeName(selectedFeeObj.feetype)} |{' '}
              <strong>Amount:</strong> ₹{selectedFeeObj.amount} |{' '}
              <strong>Installments:</strong> {selectedFeeObj.installments || 1} |{' '}
              <strong>Due Date:</strong> {selectedFeeObj.dueDate || 'Not Set'} |{' '}
              <strong>Late Fine:</strong> ₹{selectedFeeObj.lateFine || 0}
            </div>
          )}

          <div className="table-responsive" style={{ maxHeight: '320px' }}>
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-light sticky-top">
                <tr>
                  <th style={{ width: '40px' }} className="text-center">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                  </th>
                  <th>Reg. No</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Division</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="5" className="text-center py-3">Loading students...</td></tr>
                ) : visibleStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-3">
                      No students found in the database for the selected class/division.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((st) => (
                    <tr key={st.serialNo}>
                      <td className="text-center">
                        <input
                          type="checkbox"
                          checked={selectedSerials.includes(String(st.serialNo))}
                          onChange={() => toggleOne(st.serialNo)}
                        />
                      </td>
                      <td>{st.registerNo}</td>
                      <td>{formatStudentFullName(st)}</td>
                      <td>{st.currentClass}</td>
                      <td>{st.division || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-3 border-top d-flex justify-content-between align-items-center">
          <span className="small text-muted">Selected: {selectedSerials.length} student(s)</span>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              style={purpleBtnStyle}
              onClick={handleAssign}
              disabled={loading || selectedSerials.length === 0 || !selectedFeeObj}
            >
              Assign Fee to Selected
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CopyPreviousYearFeeModal({
  show,
  onClose,
  targetYear,
  udiseNumber,
  onNotify,
  onCopied,
}) {
  const defaultSource = useMemo(() => {
    const parts = (targetYear || '').split('-').map(Number);
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return `${parts[0] - 1}-${parts[1] - 1}`;
    }
    return '2024-2025';
  }, [targetYear]);

  const [sourceYear, setSourceYear] = useState(defaultSource);
  const [sourceFees, setSourceFees] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!show) return;
    setSourceYear(defaultSource);
  }, [show, defaultSource]);

  useEffect(() => {
    if (!show || !sourceYear) return;
    const loadSource = async () => {
      setLoading(true);
      try {
        const list = await getFeeTypesForYear(sourceYear, udiseNumber);
        setSourceFees(list);
      } catch (error) {
        onNotify(error.message || `Unable to load fee structure for ${sourceYear}.`);
      } finally {
        setLoading(false);
      }
    };
    loadSource();
  }, [show, sourceYear, udiseNumber]);

  if (!show) return null;

  const handleCopy = async () => {
    setLoading(true);
    try {
      const { copied, skipped } = await copyFeeTypesFromPreviousYear(sourceYear, targetYear, udiseNumber);
      onNotify(
        `Copied ${copied} fee type(s) from ${sourceYear} to ${targetYear}.` +
          (skipped > 0 ? ` Skipped ${skipped} duplicate(s).` : '')
      );
      if (onCopied) onCopied();
      onClose();
    } catch (err) {
      onNotify(err.message || 'Failed to copy fee structure.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalBoxStyle, maxWidth: '680px' }}>
        <div style={headerStyle}>
          <h5 className="mb-0 fw-bold">Copy Previous Year Fee Structure</h5>
          <button type="button" className="btn-close btn-close-white" onClick={onClose} />
        </div>

        <div className="p-3 overflow-auto">
          <div className="row g-3 mb-3">
            <div className="col-6">
              <label className="form-label small fw-bold" style={{ color: '#4a235a' }}>
                Copy From (Previous Year)
              </label>
              <select
                className="form-select form-select-sm"
                value={sourceYear}
                onChange={(e) => setSourceYear(e.target.value)}
              >
                {FIN_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label small fw-bold" style={{ color: '#4a235a' }}>
                Copy To (Target Year)
              </label>
              <input type="text" className="form-control form-control-sm" value={targetYear} readOnly />
            </div>
          </div>

          <div className="table-responsive" style={{ maxHeight: '260px' }}>
            <table className="table table-bordered table-sm mb-0">
              <thead className="table-light">
                <tr>
                  <th>Fee Type</th>
                  <th>Class</th>
                  <th>Amount</th>
                  <th>Installments</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="5" className="text-center py-2">Loading...</td></tr>
                ) : sourceFees.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-3">
                      No fee structures found in {sourceYear}.
                    </td>
                  </tr>
                ) : (
                  sourceFees.map((f) => (
                    <tr key={f.feetype}>
                      <td>{getBaseFeetypeName(f.feetype)}</td>
                      <td>{f.classType}</td>
                      <td>{f.schoolBus ? 'Route Based' : `₹${f.amount}`}</td>
                      <td>{f.installments || 1}</td>
                      <td>{f.active !== false ? 'Active' : 'Inactive'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-3 border-top d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            style={purpleBtnStyle}
            onClick={handleCopy}
            disabled={loading || sourceFees.length === 0}
          >
            Copy to {targetYear}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FeeStructurePreviewModal({ show, onClose, finYear, feeTypes, classes = [] }) {
  const groupedByClass = useMemo(() => {
    const groups = {};
    const classNames = classes.length
      ? classes
      : Array.from(new Set(feeTypes.map((fee) => fee.classType || 'All')));
    classNames.forEach((className) => {
      groups[className] = feeTypes.filter(
        (fee) => fee.classType === className || fee.classType === 'All' || !fee.classType
      );
    });
    return groups;
  }, [feeTypes, classes]);

  if (!show) return null;

  const classKeys = Object.keys(groupedByClass);

  return (
    <div style={modalOverlayStyle}>
      <div style={modalBoxStyle}>
        <div style={headerStyle}>
          <h5 className="mb-0 fw-bold">Fee Structure Preview ({finYear})</h5>
          <button type="button" className="btn-close btn-close-white" onClick={onClose} />
        </div>

        <div className="p-3 overflow-auto">
          {classKeys.length === 0 ? (
            <div className="alert alert-light border text-muted mb-0">
              No fee types configured for {finYear} yet.
            </div>
          ) : (
            classKeys.map((cls) => {
              const items = groupedByClass[cls];
              const classTotal = items
                .filter((i) => i.active !== false && !i.schoolBus)
                .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
              return (
                <div key={cls} className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h6 className="fw-bold mb-0" style={{ color: '#03365e' }}>
                      Class: {cls}
                    </h6>
                    <span className="badge bg-primary">Active Class Total: ₹{classTotal}</span>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-bordered table-sm mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Fee Type</th>
                          <th>Amount</th>
                          <th>Due Date</th>
                          <th>Installments</th>
                          <th>Late Fine</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => {
                          const splits = getInstallmentBreakdown(item.amount, item.installments || 1);
                          return (
                            <tr key={item.feetype}>
                              <td>{getBaseFeetypeName(item.feetype)}</td>
                              <td>{item.schoolBus ? 'Route Based' : `₹${item.amount}`}</td>
                              <td>{item.dueDate || '-'}</td>
                              <td>
                                {item.installments || 1}
                                {splits.length > 1 && !item.schoolBus && (
                                  <small className="text-muted ms-1">
                                    ({splits.map((s) => `₹${s}`).join(' + ')})
                                  </small>
                                )}
                              </td>
                              <td>
                                ₹{item.lateFine || 0}
                                {Number(item.lateFinePerDay) > 0 ? ` + ₹${item.lateFinePerDay}/day` : ''}
                              </td>
                              <td>
                                <span className={`badge ${item.active !== false ? 'bg-success' : 'bg-secondary'}`}>
                                  {item.active !== false ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 border-top d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => window.print()}>
            Print Structure
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
