import React, { useMemo, useState } from 'react';
import { FaFileExcel, FaFilePdf, FaSearch } from 'react-icons/fa';
import {
  ACADEMIC_YEARS,
  CLASS_OPTIONS,
  EVENT_CATEGORIES,
  EVENT_REPORT_TYPES,
  buildEventReportData,
  exportEventReportExcel,
  exportEventReportPdf,
} from './academicEventData';

export default function EventReportsTab({
  events,
  students,
  participations,
  results,
  certificates,
  onNotify,
}) {
  const [reportType, setReportType] = useState(EVENT_REPORT_TYPES[0].key);
  const [filters, setFilters] = useState({
    academicYear: '',
    eventId: '',
    category: '',
    className: '',
    search: '',
  });
  const [exportBusy, setExportBusy] = useState(false);

  const report = useMemo(
    () =>
      buildEventReportData({
        reportType,
        events,
        students,
        participations,
        results,
        certificates,
        filters,
      }),
    [reportType, events, students, participations, results, certificates, filters]
  );

  const handleDownloadPdf = async () => {
    if (report.rows.length === 0 || exportBusy) return;
    setExportBusy(true);
    try {
      await exportEventReportPdf(report);
      onNotify(`${report.title} PDF downloaded.`);
    } catch (err) {
      onNotify(`PDF export failed: ${err.message}`, 'error');
    } finally {
      setExportBusy(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (report.rows.length === 0 || exportBusy) return;
    setExportBusy(true);
    try {
      await exportEventReportExcel(report);
      onNotify(`${report.title} Excel downloaded.`);
    } catch (err) {
      onNotify(`Excel export failed: ${err.message}`, 'error');
    } finally {
      setExportBusy(false);
    }
  };

  return (
    <div className="aem-section-stack">
      <section className="td-panel">
        <div className="td-panel-head">
          <div>
            <h2>{report.title}</h2>
            <p>
              Filter and export event participation, winner lists, certificate logs, and student
              achievement summaries.
            </p>
          </div>
          <div className="aem-row-actions">
            <button
              type="button"
              className="td-btn td-btn-primary td-btn-sm"
              disabled={report.rows.length === 0 || exportBusy}
              onClick={handleDownloadPdf}
            >
              <FaFilePdf aria-hidden="true" /> Download PDF
            </button>
            <button
              type="button"
              className="td-btn td-btn-success td-btn-sm"
              disabled={report.rows.length === 0 || exportBusy}
              onClick={handleDownloadExcel}
            >
              <FaFileExcel aria-hidden="true" /> Download Excel
            </button>
          </div>
        </div>

        <div className="aem-report-tabs" role="tablist" aria-label="Event Report Types">
          {EVENT_REPORT_TYPES.map((rt) => (
            <button
              key={rt.key}
              type="button"
              role="tab"
              aria-selected={reportType === rt.key}
              className={`td-btn td-btn-sm ${
                reportType === rt.key ? 'td-btn-primary' : 'td-btn-light'
              }`}
              onClick={() => setReportType(rt.key)}
            >
              {rt.label}
            </button>
          ))}
        </div>

        <div className="td-form-grid">
          <label className="td-field">
            <span>Academic Year</span>
            <select
              aria-label="Report Academic Year"
              value={filters.academicYear}
              onChange={(e) => setFilters((f) => ({ ...f, academicYear: e.target.value }))}
            >
              <option value="">All Academic Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Event</span>
            <select
              aria-label="Report Event Filter"
              value={filters.eventId}
              onChange={(e) => setFilters((f) => ({ ...f, eventId: e.target.value }))}
            >
              <option value="">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Category</span>
            <select
              aria-label="Report Category Filter"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field">
            <span>Class</span>
            <select
              aria-label="Report Class Filter"
              value={filters.className}
              onChange={(e) => setFilters((f) => ({ ...f, className: e.target.value }))}
            >
              <option value="">All Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>

          <label className="td-field td-field-span-2">
            <span>Search Records</span>
            <div className="aem-input-icon">
              <FaSearch aria-hidden="true" />
              <input
                type="text"
                aria-label="Search Report Records"
                placeholder="Search student, event, roll no, certificate ID..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              />
            </div>
          </label>
        </div>

        {report.rows.length === 0 ? (
          <div className="td-empty">
            <strong>No records found for this report</strong>
            <span>Adjust your search or filters to view matching entries.</span>
          </div>
        ) : (
          <div className="aem-table-wrap">
            <table className="aem-table">
              <thead>
                <tr>
                  {report.columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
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
