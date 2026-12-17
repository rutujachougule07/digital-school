import React, { useMemo } from 'react';

function WarningLetterHistory({
  letters,
  onViewLetter,
  onDownloadLetter,
  onPrintLetter,
  onRegenerateLetter,
}) {
  const sentRecords = useMemo(
    () =>
      letters.filter(
        (item) => item.deliveryStatus === 'Sent' || item.deliveryStatus === 'Opened in WhatsApp'
      ),
    [letters]
  );

  const badgeForStatus = (status) => {
    if (status === 'Sent') return 'bg-success';
    if (status === 'Opened in WhatsApp') return 'bg-info text-dark';
    return 'bg-secondary';
  };

  return (
    <div className="mt-4 pt-3 border-top">
      <h5 className="fw-bold mb-3" style={{ color: 'rgb(3, 54, 94)' }}>
        Sent Warning Letter History ({sentRecords.length})
      </h5>

      {sentRecords.length === 0 ? (
        <div className="alert alert-light border text-muted mb-0">
          No warning letters have been sent yet. Only letters sent via <strong>WhatsApp</strong> appear here.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Letter No</th>
                <th>Student Name</th>
                <th>Class &amp; Division</th>
                <th>Sent To (WhatsApp)</th>
                <th>Sent Date</th>
                <th className="text-center">Attendance %</th>
                <th>Language</th>
                <th>Sent By</th>
                <th>Delivery Status</th>
                <th style={{ minWidth: '210px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sentRecords.map((item) => (
                <tr key={item.id}>
                  <td className="small fw-semibold">{item.letterNumber}</td>
                  <td className="fw-semibold">{item.studentName}</td>
                  <td>{item.className}{item.division ? ` - ${item.division}` : ''}</td>
                  <td>{item.lastSentPhone ? `+${item.lastSentPhone}` : '-'}</td>
                  <td>{item.lastAttemptAt ? new Date(item.lastAttemptAt).toLocaleString() : item.letterDate}</td>
                  <td className="text-center fw-bold text-danger">{item.percentage}%</td>
                  <td>{item.language}</td>
                  <td>{item.generatedBy}</td>
                  <td>
                    <span className={`badge ${badgeForStatus(item.deliveryStatus)}`}>
                      {item.deliveryStatus}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => onViewLetter(item)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => onDownloadLetter(item)}
                      >
                        Download
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() => onPrintLetter(item)}
                      >
                        Print
                      </button>
                      {onRegenerateLetter && (
                        <button
                          type="button"
                          className="btn btn-outline-warning btn-sm"
                          onClick={() => onRegenerateLetter(item)}
                        >
                          Regenerate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default WarningLetterHistory;
