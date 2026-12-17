import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getDatabaseUrl,
  readLocalStaffMap,
  removeLocalStaffMember,
  resolveUdiseNumber,
  writeLocalStaffMember,
} from './teacherServiceBookService';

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
    <div className="main-content-of-page">
      <div
        style={{
          padding: '30px',
          maxWidth: '800px',
          margin: '0 auto',
          backgroundColor: '#f4f6f9',
          borderRadius: '10px',
          boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.1)',
          marginTop: '40px',
          border: '1px solid #cbd5e1',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '6px' }}>
          <button
            type="button"
            aria-label="Close"
            style={{
              backgroundColor: '#dc3545',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '6px 12px',
              fontWeight: 'bold',
            }}
            onClick={handleClose}
          >
            X
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#34495e', marginBottom: '8px' }}>
            {isEnglish ? 'Add Staff Details' : 'कर्मचारी तपशील भरा'}
          </h2>
        </div>

        {feedback && (
          <div
            role="status"
            style={{
              marginBottom: '18px',
              padding: '12px 16px',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
              color: feedback.type === 'error' ? '#b91c1c' : '#047857',
              border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
              textAlign: 'center',
            }}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleAddEmployee} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', gap: '12px' }}>
            <label htmlFor="staff-name" style={{ fontSize: '17px', color: '#34495e', fontWeight: '600', margin: 0 }}>
              {isEnglish ? 'Name of Staff' : 'कर्मचाऱ्याचे नाव'}
            </label>
            <input
              type="text"
              id="staff-name"
              placeholder="Name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              style={{
                padding: '13px 15px',
                fontSize: '16px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                width: '100%',
                backgroundColor: '#fff',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', gap: '12px' }}>
            <label htmlFor="mobile-number" style={{ fontSize: '17px', color: '#34495e', fontWeight: '600', margin: 0 }}>
              {isEnglish ? 'Mobile Number' : 'मोबाईल नंबर'}
            </label>
            <input
              type="text"
              id="mobile-number"
              placeholder="0000000000"
              maxLength="10"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              style={{
                padding: '13px 15px',
                fontSize: '16px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                width: '100%',
                backgroundColor: '#fff',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', gap: '12px' }}>
            <label htmlFor="email-id" style={{ fontSize: '17px', color: '#34495e', fontWeight: '600', margin: 0 }}>
              {isEnglish ? 'Email ID' : 'ईमेल आयडी'}
            </label>
            <input
              type="text"
              id="email-id"
              placeholder="Enter Staff Email Id"
              value={emailId}
              onChange={(e) => setEmailId(e.target.value)}
              style={{
                padding: '13px 15px',
                fontSize: '16px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                width: '100%',
                backgroundColor: '#fff',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
            <button
              type="submit"
              style={{
                padding: '10px 24px',
                fontSize: '17px',
                fontWeight: '600',
                color: 'white',
                backgroundColor: '#03365e',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                minWidth: '110px',
              }}
            >
              {editingId ? (isEnglish ? 'Update' : 'अद्ययावत करा') : isEnglish ? 'Add' : 'जोडा'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setFeedback(null);
                }}
                style={{
                  padding: '10px 20px',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#334155',
                  backgroundColor: '#e2e8f0',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                {isEnglish ? 'Cancel' : 'रद्द करा'}
              </button>
            )}
          </div>
        </form>
      </div>

      <div style={{ margin: '35px auto', maxWidth: '1000px' }}>
        <h3 style={{ textAlign: 'center', color: '#34495e', fontWeight: 'bold' }}>
          {isEnglish ? 'Staff Data' : 'कर्मचारी'}
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px', backgroundColor: '#fff' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid #ccc', padding: '10px', fontWeight: 'bold', textAlign: 'center' }}>
                {isEnglish ? 'Name of Staff' : 'कर्मचाऱ्याचे नाव'}
              </th>
              <th style={{ border: '1px solid #ccc', padding: '10px', fontWeight: 'bold', textAlign: 'center' }}>
                {isEnglish ? 'Mobile Number' : 'मोबाईल नंबर'}
              </th>
              <th style={{ border: '1px solid #ccc', padding: '10px', fontWeight: 'bold', textAlign: 'center' }}>
                {isEnglish ? 'Email ID' : 'ईमेल आयडी'}
              </th>
              <th style={{ border: '1px solid #ccc', padding: '10px', fontWeight: 'bold', textAlign: 'center' }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ border: '1px solid #ccc', padding: '18px', textAlign: 'center', color: '#64748b' }}>
                  {isEnglish ? 'No staff added yet.' : 'अद्याप कोणताही कर्मचारी जोडलेला नाही.'}
                </td>
              </tr>
            ) : (
              teachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td style={{ border: '1px solid #ccc', padding: '10px', textAlign: 'center' }}>{teacher.Name}</td>
                  <td style={{ border: '1px solid #ccc', padding: '10px', textAlign: 'center' }}>{teacher.Mobno}</td>
                  <td style={{ border: '1px solid #ccc', padding: '10px', textAlign: 'center' }}>{teacher.Email || '—'}</td>
                  <td style={{ border: '1px solid #ccc', padding: '10px', textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleEdit(teacher)}
                      style={{
                        marginRight: '10px',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        padding: '5px 10px',
                        cursor: 'pointer',
                      }}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(teacher.id)}
                      style={{
                        marginRight: '10px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        padding: '5px 10px',
                        cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/Profile?empmobile=${encodeURIComponent(teacher.Mobno)}&employeeName=${encodeURIComponent(teacher.Name)}`
                        )
                      }
                      style={{
                        backgroundColor: '#198754c2',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        padding: '5px 10px',
                        cursor: 'pointer',
                      }}
                    >
                      More
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Addstaff;
