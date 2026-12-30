import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getDatabaseUrl,
  readLocalStaffMap,
  removeLocalStaffMember,
  resolveUdiseNumber,
  writeLocalStaffMember,
} from './teacherServiceBookService';
import './AddTeacher.css';

function toTeachersArray(staffMap) {
  return Object.keys(staffMap || {})
    .filter((key) => staffMap[key] && typeof staffMap[key] === 'object')
    .map((key) => ({
      id: key,
      ...staffMap[key],
      Name: staffMap[key].Name || staffMap[key].name || '',
      Mobno: staffMap[key].Mobno || staffMap[key].mobile || key,
      Email: staffMap[key].Email || staffMap[key].email || '',
    }));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function Addstaff() {
  const navigate = useNavigate();

  const [staffName, setStaffName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [emailId, setEmailId] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const storedUdise = localStorage.getItem('udiseNumber');
  const effectiveUdise = resolveUdiseNumber(storedUdise);
  const hasExplicitUdise = effectiveUdise !== 'default';
  const language = localStorage.getItem('language') || 'English';
  const isEnglish = language !== 'Marathi';

  const fetchTeachers = useCallback(async () => {
    const initialLocal = readLocalStaffMap(effectiveUdise);
    setTeachers(toTeachersArray(initialLocal));

    if (!hasExplicitUdise) return;

    const databaseUrl = `${getDatabaseUrl()}/AttendanceData/${encodeURIComponent(effectiveUdise)}/AttData.json`;
    try {
      const response = await fetchWithTimeout(databaseUrl);
      if (response.ok) {
        const data = await response.json();
        if (data && typeof data === 'object') {
          const latestLocal = readLocalStaffMap(effectiveUdise);
          const mergedMap = { ...data, ...latestLocal };
          setTeachers(toTeachersArray(mergedMap));
        }
      }
    } catch (error) {
      console.error('Error fetching teachers:', error);
    }
  }, [effectiveUdise, hasExplicitUdise]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const handleClose = () => {
    navigate(-1);
  };

  const resetForm = () => {
    setStaffName('');
    setMobileNumber('');
    setEmailId('');
    setEditingId(null);
  };

  const syncRemoteEmployee = async (targetId, payload, previousId = null) => {
    if (!hasExplicitUdise) return;
    const baseUrl = `${getDatabaseUrl()}/AttendanceData/${encodeURIComponent(effectiveUdise)}/AttData`;
    try {
      if (previousId && previousId !== targetId) {
        await fetchWithTimeout(`${baseUrl}/${encodeURIComponent(previousId)}.json`, {
          method: 'DELETE',
        });
      }
      await fetchWithTimeout(`${baseUrl}/${encodeURIComponent(targetId)}.json`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      console.error('Error syncing employee remotely:', error);
    }
  };

  const handleAddEmployee = async (event) => {
    if (event) event.preventDefault();

    const cleanName = staffName.trim();
    const cleanMobile = mobileNumber.trim();
    const cleanEmail = emailId.trim();

    if (!cleanName || !cleanMobile) {
      setFeedback({
        type: 'error',
        text: isEnglish
          ? 'Please enter Staff Name and Mobile Number before submitting.'
          : 'कृपया सबमिट करण्यापूर्वी कर्मचाऱ्याचे नाव आणि मोबाईल नंबर भरा.',
      });
      return;
    }

    const existingTeacher = teachers.find(
      (t) => String(t.id) === String(editingId || cleanMobile)
    );

    const employeeData = {
      ...(existingTeacher && typeof existingTeacher === 'object' ? existingTeacher : {}),
      Name: cleanName,
      Mobno: cleanMobile,
      Email: cleanEmail,
    };
    delete employeeData.id;

    if (editingId && String(editingId) !== cleanMobile) {
      removeLocalStaffMember(effectiveUdise, editingId);
    }
    writeLocalStaffMember(effectiveUdise, cleanMobile, employeeData);

    const updatedRecord = { id: cleanMobile, ...employeeData };
    setTeachers((prev) => {
      const filtered = prev.filter(
        (t) => String(t.id) !== cleanMobile && (!editingId || String(t.id) !== String(editingId))
      );
      return [...filtered, updatedRecord];
    });

    const wasEditing = Boolean(editingId);
    const previousId = editingId;
    resetForm();
    setFeedback({
      type: 'success',
      text: wasEditing
        ? isEnglish
          ? 'Staff member updated successfully!'
          : 'कर्मचाऱ्याची माहिती यशस्वीरित्या अद्ययावत झाली!'
        : isEnglish
          ? 'Staff member added successfully!'
          : 'कर्मचारी यशस्वीरित्या जोडला गेला!',
    });

    await syncRemoteEmployee(cleanMobile, employeeData, previousId);
  };

  const handleEdit = (teacher) => {
    setStaffName(teacher.Name || '');
    setMobileNumber(teacher.Mobno || teacher.id || '');
    setEmailId(teacher.Email || '');
    setEditingId(teacher.id || teacher.Mobno);
    setFeedback(null);
  };

  const handleDelete = async (id) => {
    removeLocalStaffMember(effectiveUdise, id);
    setTeachers((prev) => prev.filter((t) => String(t.id) !== String(id)));

    if (editingId && String(editingId) === String(id)) {
      resetForm();
    }

    setFeedback({
      type: 'success',
      text: isEnglish ? 'Staff member deleted successfully!' : 'कर्मचारी यशस्वीरित्या हटवला गेला!',
    });

    if (!hasExplicitUdise) return;

    const firebaseUrl = `${getDatabaseUrl()}/AttendanceData/${encodeURIComponent(effectiveUdise)}/AttData/${encodeURIComponent(id)}.json`;
    try {
      await fetchWithTimeout(firebaseUrl, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Error deleting employee remotely:', error);
    }
  };

  return (
    <div className="main-content-of-page add-staff-page">
      <section className="add-staff-card">
        <div className="add-staff-close-row">
          <button
            type="button"
            aria-label="Close"
            className="add-staff-close"
            onClick={handleClose}
          >
            X
          </button>
        </div>

        <h2 className="add-staff-heading">
          {isEnglish ? 'Add Staff Details' : 'कर्मचारी तपशील भरा'}
        </h2>

        {feedback && (
          <div
            role="status"
            className={`add-staff-feedback add-staff-feedback--${feedback.type}`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleAddEmployee} className="add-staff-form">
          <div className="add-staff-field">
            <label htmlFor="staff-name">
              {isEnglish ? 'Name of Staff' : 'कर्मचाऱ्याचे नाव'}
            </label>
            <input
              type="text"
              id="staff-name"
              placeholder="Name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="add-staff-input"
            />
          </div>

          <div className="add-staff-field">
            <label htmlFor="mobile-number">
              {isEnglish ? 'Mobile Number' : 'मोबाईल नंबर'}
            </label>
            <input
              type="text"
              id="mobile-number"
              placeholder="0000000000"
              maxLength="10"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="add-staff-input"
            />
          </div>

          <div className="add-staff-field">
            <label htmlFor="email-id">
              {isEnglish ? 'Email ID' : 'ईमेल आयडी'}
            </label>
            <input
              type="text"
              id="email-id"
              placeholder="Enter Staff Email Id"
              value={emailId}
              onChange={(e) => setEmailId(e.target.value)}
              className="add-staff-input"
            />
          </div>

          <div className="add-staff-form-actions">
            <button
              type="submit"
              className="add-staff-submit"
            >
              {editingId ? (isEnglish ? 'Update' : 'अद्ययावत करा') : isEnglish ? 'Add' : 'जोडा'}
            </button>
            {editingId && (
              <button
                type="button"
                className="add-staff-cancel"
                onClick={() => {
                  resetForm();
                  setFeedback(null);
                }}
              >
                {isEnglish ? 'Cancel' : 'रद्द करा'}
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="add-staff-table-section">
        <h3 className="add-staff-table-heading">
          {isEnglish ? 'Staff Data' : 'कर्मचारी'}
        </h3>
        <div className="add-staff-table-wrap">
          <table className="add-staff-table">
            <thead>
              <tr>
                <th>{isEnglish ? 'Name of Staff' : 'कर्मचाऱ्याचे नाव'}</th>
                <th>{isEnglish ? 'Mobile Number' : 'मोबाईल नंबर'}</th>
                <th>{isEnglish ? 'Email ID' : 'ईमेल आयडी'}</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="add-staff-empty">
                    {isEnglish ? 'No staff added yet.' : 'अद्याप कोणताही कर्मचारी जोडलेला नाही.'}
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td>{teacher.Name}</td>
                    <td>{teacher.Mobno}</td>
                    <td>{teacher.Email || '—'}</td>
                    <td>
                      <div className="add-staff-row-actions">
                        <button
                          type="button"
                          className="add-staff-row-action add-staff-row-action--edit"
                          onClick={() => handleEdit(teacher)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="add-staff-row-action add-staff-row-action--delete"
                          onClick={() => handleDelete(teacher.id)}
                        >
                          Delete
                        </button>

                        <button
                          type="button"
                          className="add-staff-row-action add-staff-row-action--more"
                          onClick={() =>
                            navigate(
                              `/Profile?empmobile=${encodeURIComponent(teacher.Mobno)}&employeeName=${encodeURIComponent(teacher.Name)}`
                            )
                          }
                        >
                          More
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Addstaff;
