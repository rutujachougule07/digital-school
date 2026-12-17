import React, { useState, useEffect, useMemo } from 'react';
import loadingspinner from '../../assets/images/loading2.gif';
import './attendance.css';
import {
  STATUS_MAP,
  getClassDivData,
  getAttendanceHistory,
} from './attendanceService';

function AttendanceHistory() {
  const [history, setHistory] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);

  const udiseNumber = localStorage.getItem('udiseNumber');

  useEffect(() => {
    const { classes: clsList } = getClassDivData();
    setClasses(clsList);
  }, []);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoading(true);
      try {
        const records = await getAttendanceHistory(udiseNumber);
        if (active) setHistory(records);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, [udiseNumber]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (classFilter && item.className !== classFilter) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (q) {
        const hay = `${item.studentName || ''} ${item.rollNo || ''} ${item.changedBy || ''} ${item.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [history, classFilter, dateFilter, searchQuery]);

  const renderStatusBadge = (statusVal) => {
    const info = STATUS_MAP[statusVal];
    if (!info) return <span className="badge bg-light text-dark border">{statusVal || 'None'}</span>;
    return <span className={`badge ${info.badgeClass}`}>{info.label}</span>;
  };

  return (
    <div className="container-fluid attendance-page-container">
      {loading && (
        <img width="80px" className="registerLoading" src={loadingspinner} alt="Loading" style={{ top: '50%', left: '50%' }} />
      )}

      <div className="card border-0 shadow-sm bg-white rounded-3">
        <div className="card-header bg-white border-bottom py-3">
          <h4 className="mb-0 fw-bold" style={{ color: 'rgb(3, 54, 94)' }}>
            Attendance Change History
          </h4>
          <small className="text-muted">
            Audit log of attendance corrections made by authorized staff
          </small>
        </div>

        <div className="card-body p-3 p-md-4">
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Class</label>
              <select className="form-select" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-4 col-md-3">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Attendance Date</label>
              <input type="date" className="form-control" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            </div>
            <div className="col-12 col-sm-4 col-md-4">
              <label className="form-label fw-semibold" style={{ color: 'rgb(3, 54, 94)' }}>Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Student name, roll no, staff, or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-2 d-flex align-items-end">
              <button
                type="button"
                className="btn btn-outline-secondary w-100"
                onClick={() => {
                  setClassFilter('');
                  setDateFilter('');
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </button>
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="alert alert-light border text-muted mb-0">
              No attendance change history recorded yet. Edits made via <strong>Edit Attendance</strong> on the Take Attendance page will appear here.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Attendance Date</th>
                    <th>Class / Div</th>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Previous</th>
                    <th>Updated</th>
                    <th>Reason / Remark</th>
                    <th>Edited By</th>
                    <th>Edited At</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((item) => (
                    <tr key={item.id}>
                      <td>{item.date}</td>
                      <td>{item.className}{item.division ? ` - ${item.division}` : ''}</td>
                      <td>{item.rollNo || '-'}</td>
                      <td className="fw-semibold">{item.studentName}</td>
                      <td>{renderStatusBadge(item.previousStatus)}</td>
                      <td>{renderStatusBadge(item.newStatus)}</td>
                      <td>
                        <div>{item.reason || '-'}</div>
                        {item.newRemark && <small className="text-muted">Remark: {item.newRemark}</small>}
                      </td>
                      <td>
                        {item.changedBy} <small className="text-muted">({item.changedByRole})</small>
                      </td>
                      <td>{item.changedAt ? new Date(item.changedAt).toLocaleString() : '-'}</td>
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

export default AttendanceHistory;
