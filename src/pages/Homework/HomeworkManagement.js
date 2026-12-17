import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FaBookOpen,
  FaCalendarAlt,
  FaCheck,
  FaChevronDown,
  FaClipboardList,
  FaEye,
  FaFilePdf,
  FaPaperclip,
  FaPlus,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUsers,
} from 'react-icons/fa';
import HomeworkPreviewModal from './HomeworkPreviewModal';
import RichTextEditor from './RichTextEditor';
import {
  deleteStudentHomework,
  extractPlainTextFromHtml,
  fetchDefaultAcademicYear,
  fetchSubjectsForClass,
  findDuplicateHomework,
  formatStudentName,
  getClassDivData,
  getCurrentStaffInfo,
  getDivisionOptions,
  getSchoolInfo,
  getStudentAdmissionNo,
  getStudentContacts,
  getTodayIsoDate,
  loadAllStudents,
  loadHomeworks,
  sanitizeRichHtml,
  saveHomeworkRecord,
} from './homeworkService';
import './HomeworkManagement.css';

const ADMIN_STATUS =
  'DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764';
const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function createSubjectEntry(subjectSelection = '__custom__') {
  return {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subjectSelection,
    customSubject: '',
    topic: '',
    description: '',
    instructions: '',
  };
}

function resolveEntrySubject(entry) {
  return entry.subjectSelection === '__custom__'
    ? (entry.customSubject || '').trim()
    : (entry.subjectSelection || '').trim();
}

function HomeworkManagement() {
  const udiseNumber = localStorage.getItem('udiseNumber');
  const status = localStorage.getItem('userStatus') || '';
  const role = (localStorage.getItem('role') || '').toLowerCase();
  const isAdmin = status === ADMIN_STATUS || role === 'admin';
  const isHeadmaster = role === 'headmaster' || role === 'principal' || role === 'hm';
  const hasPagePermission = (() => {
    try {
      const pages = JSON.parse(localStorage.getItem('selectedPages') || '[]');
      return Array.isArray(pages) && pages.includes('/homework');
    } catch {
      return false;
    }
  })();
  const canAccess = isAdmin || isHeadmaster || hasPagePermission || role === 'teacher';
  const staff = useMemo(() => getCurrentStaffInfo(), []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState({ text: '', type: 'success' });

  const [academicYear, setAcademicYear] = useState('');
  const [schoolInfo, setSchoolInfo] = useState({ schoolName: 'Digital School' });
  const [students, setStudents] = useState([]);
  const [homeworks, setHomeworks] = useState([]);

  // Step 2: Class & Division selection
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  // Subjects for selected class & division
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  // Student Details Modal
  const [detailStudent, setDetailStudent] = useState(null);

  // Homework Create/Edit Form Modal
  const [formOpen, setFormOpen] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingHomeworkId, setEditingHomeworkId] = useState(null);
  const [editingCreatedAt, setEditingCreatedAt] = useState('');
  const [formStudents, setFormStudents] = useState([]);
  const [formState, setFormState] = useState({
    title: '',
    assignedDate: getTodayIsoDate(),
    submissionDeadline: getTodayIsoDate(),
    subjectEntries: [createSubjectEntry()],
    attachments: [],
    pdfAttachment: null,
  });

  // Preview & Post-Assign Modal
  const [previewState, setPreviewState] = useState({
    open: false,
    homework: null,
    isDraftPreview: false,
  });
  const [deletingHomeworkId, setDeletingHomeworkId] = useState('');

  const showNotice = useCallback((text, type = 'success') => {
    setNotice({ text, type });
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!canAccess) {
        setLoading(false);
        return;
      }
      if (!udiseNumber) {
        setLoadError('School UDISE account is missing. Please sign in again.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError('');
      try {
        const [year, school, allStudents, savedHomeworks] = await Promise.all([
          fetchDefaultAcademicYear(udiseNumber),
          getSchoolInfo(udiseNumber),
          loadAllStudents(udiseNumber),
          loadHomeworks(udiseNumber),
        ]);
        if (!active) return;
        setAcademicYear(year);
        setSchoolInfo(school);
        setStudents(allStudents);
        setHomeworks(savedHomeworks);
      } catch (err) {
        if (active) {
          setLoadError(`Unable to load homework data: ${err.message}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [udiseNumber, canAccess]);

  const classDivConfig = useMemo(() => getClassDivData(), []);

  const classOptions = useMemo(() => {
    const set = new Set(classDivConfig.classes || []);
    students.forEach((student) => {
      if (student.currentClass) set.add(student.currentClass);
    });
    return [...set];
  }, [classDivConfig, students]);

  const divisionOptions = useMemo(() => {
    if (!selectedClass) return [];
    const studentDivs = students
      .filter((s) => s.currentClass === selectedClass && s.division)
      .map((s) => s.division);
    return getDivisionOptions(selectedClass, classDivConfig.divisions || {}, studentDivs);
  }, [selectedClass, classDivConfig, students]);

  const studentsBySrNo = useMemo(() => {
    const map = new Map();
    students.forEach((student) => map.set(String(student.srNo), student));
    return map;
  }, [students]);

  const divisionStudents = useMemo(() => {
    if (!selectedClass || !selectedDivision) return [];
    return students.filter(
      (student) =>
        student.currentClass === selectedClass &&
        String(student.division || '').trim().toLowerCase() ===
          String(selectedDivision).trim().toLowerCase()
    );
  }, [students, selectedClass, selectedDivision]);

  const filteredStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) return divisionStudents;
    return divisionStudents.filter((student) => {
      const name = formatStudentName(student).toLowerCase();
      const roll = String(student.rollNo || '').toLowerCase();
      const admission = String(getStudentAdmissionNo(student)).toLowerCase();
      return name.includes(query) || roll.includes(query) || admission.includes(query);
    });
  }, [divisionStudents, studentSearch]);

  // Clear search when class/division changes
  useEffect(() => {
    setStudentSearch('');
  }, [selectedClass, selectedDivision]);

  // Fetch subjects whenever class, division, or academicYear changes
  useEffect(() => {
    let active = true;
    const loadSubjects = async () => {
      if (!selectedClass || !udiseNumber) {
        setSubjects([]);
        return;
      }
      setSubjectsLoading(true);
      try {
        const list = await fetchSubjectsForClass({
          udiseNumber,
          academicYear,
          className: selectedClass,
          division: selectedDivision,
        });
        if (active) setSubjects(list);
      } finally {
        if (active) setSubjectsLoading(false);
      }
    };
    loadSubjects();
    return () => {
      active = false;
    };
  }, [udiseNumber, academicYear, selectedClass, selectedDivision]);

  // If subjects finish loading after modal opened on '__custom__', pre-select first subject
  useEffect(() => {
    if (!editingHomeworkId && formOpen && subjects.length > 0) {
      setFormState((prev) => {
        const first = prev.subjectEntries[0];
        if (!first || first.subjectSelection !== '__custom__' || first.customSubject.trim()) {
          return prev;
        }
        return {
          ...prev,
          subjectEntries: prev.subjectEntries.map((entry, idx) =>
            idx === 0 ? { ...entry, subjectSelection: subjects[0] } : entry
          ),
        };
      });
    }
  }, [subjects, editingHomeworkId, formOpen]);

  const studentHomeworkMap = useMemo(() => {
    const map = new Map();
    homeworks.forEach((hw) => {
      (hw.assignedStudentIds || []).forEach((id) => {
        const key = String(id);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(hw);
      });
    });
    return map;
  }, [homeworks]);

  const getStudentHwStatus = (srNo) => {
    const list = studentHomeworkMap.get(String(srNo)) || [];
    if (!list.length) return { label: 'Not Assigned', tone: 'none', count: 0 };
    const assignedCount = list.filter((h) => h.status !== 'draft').length;
    const draftCount = list.filter((h) => h.status === 'draft').length;
    if (assignedCount > 0) {
      return {
        label: `Assigned (${assignedCount})`,
        tone: 'assigned',
        count: assignedCount,
      };
    }
    return {
      label: `Draft (${draftCount})`,
      tone: 'draft',
      count: draftCount,
    };
  };

  const toggleModalStudent = (student) => {
    const id = String(student.srNo);
    setFormStudents((prev) => {
      const exists = prev.some((s) => String(s.srNo) === id);
      if (exists) {
        return prev.filter((s) => String(s.srNo) !== id);
      }
      return [...prev, student];
    });
  };

  const openCreateHomeworkModal = (targetStudents) => {
    const chosen = Array.isArray(targetStudents) ? targetStudents : [];
    if (!chosen.length) {
      showNotice('Select at least one student to create homework.', 'error');
      return;
    }
    const defaultSubject = subjects[0] || '__custom__';
    setEditingHomeworkId(null);
    setEditingCreatedAt('');
    setFormStudents(chosen);
    setFormError('');
    setFormState({
      title: '',
      assignedDate: getTodayIsoDate(),
      submissionDeadline: getTodayIsoDate(),
      subjectEntries: [createSubjectEntry(defaultSubject)],
      attachments: [],
      pdfAttachment: null,
    });
    setFormOpen(true);
  };

  const updateSubjectEntry = (entryId, patch) => {
    setFormState((prev) => ({
      ...prev,
      subjectEntries: prev.subjectEntries.map((entry) =>
        entry.id === entryId ? { ...entry, ...patch } : entry
      ),
    }));
  };

  const addSubjectEntry = (presetSubject) => {
    setFormState((prev) => {
      const used = new Set(prev.subjectEntries.map((e) => resolveEntrySubject(e).toLowerCase()));
      const nextDefault =
        presetSubject ||
        subjects.find((s) => !used.has(s.toLowerCase())) ||
        '__custom__';
      return {
        ...prev,
        subjectEntries: [...prev.subjectEntries, createSubjectEntry(nextDefault)],
      };
    });
  };

  const removeSubjectEntry = (entryId) => {
    setFormState((prev) => {
      if (prev.subjectEntries.length <= 1) return prev;
      return {
        ...prev,
        subjectEntries: prev.subjectEntries.filter((entry) => entry.id !== entryId),
      };
    });
  };

  const toggleQuickSubject = (subjectName) => {
    setFormState((prev) => {
      const existing = prev.subjectEntries.find(
        (entry) => resolveEntrySubject(entry).toLowerCase() === subjectName.toLowerCase()
      );
      if (existing) {
        if (prev.subjectEntries.length === 1) return prev;
        return {
          ...prev,
          subjectEntries: prev.subjectEntries.filter((entry) => entry.id !== existing.id),
        };
      }
      const first = prev.subjectEntries[0];
      const isFirstUnused =
        prev.subjectEntries.length === 1 &&
        first &&
        first.subjectSelection === '__custom__' &&
        !first.customSubject.trim() &&
        !first.topic.trim() &&
        !extractPlainTextFromHtml(first.description) &&
        !first.instructions.trim();
      if (isFirstUnused) {
        return {
          ...prev,
          subjectEntries: [{ ...first, subjectSelection: subjectName, customSubject: '' }],
        };
      }
      return {
        ...prev,
        subjectEntries: [...prev.subjectEntries, createSubjectEntry(subjectName)],
      };
    });
  };

  const validateHomeworkForm = (targetStatus) => {
    if (!formStudents.length) return 'At least one student must be selected.';
    if (!formState.title.trim()) return 'Homework Title is required.';
    if (!formState.assignedDate) return 'Homework Date is required.';
    if (!formState.submissionDeadline) return 'Submission Deadline is required.';
    if (formState.submissionDeadline < formState.assignedDate) {
      return 'Submission Deadline cannot be earlier than the Homework Date.';
    }
    if (!formState.subjectEntries.length) return 'Add at least one Subject.';

    const seenSubjects = new Set();
    for (let i = 0; i < formState.subjectEntries.length; i += 1) {
      const entry = formState.subjectEntries[i];
      const subj = resolveEntrySubject(entry);
      if (!subj) {
        return `Please select or enter a Subject for Subject #${i + 1}.`;
      }
      const key = subj.toLowerCase();
      if (seenSubjects.has(key)) {
        return `Duplicate subject "${subj}". Please select different subjects for each section.`;
      }
      seenSubjects.add(key);
      const plainDescription = extractPlainTextFromHtml(entry.description);
      if (targetStatus === 'assigned' && !plainDescription && !entry.instructions.trim()) {
        return `Please enter Homework Description or Instructions for ${subj}.`;
      }
    }
    return '';
  };

  const buildHomeworkPayloads = (targetStatus) => {
    const classNameVal =
      formStudents[0]?.currentClass || selectedClass || '';
    const divisionVal =
      formStudents[0]?.division || selectedDivision || '';
    const allAttachments = [
      ...(formState.attachments || []),
      ...(formState.pdfAttachment ? [formState.pdfAttachment] : []),
    ];
    const baseStudents = formStudents.map((s) => ({
      srNo: String(s.srNo),
      studentName: s.studentName || formatStudentName(s),
      rollNo: s.rollNo || '',
      admissionNo: getStudentAdmissionNo(s),
      parentContacts: getStudentContacts(s),
    }));
    const baseStudentIds = formStudents.map((s) => String(s.srNo));

    return formState.subjectEntries.map((entry, idx) => {
      const subjectNameVal = resolveEntrySubject(entry);
      const cleanHtml = sanitizeRichHtml(entry.description);
      return {
        homeworkId: idx === 0 && editingHomeworkId ? editingHomeworkId : undefined,
        createdAt: idx === 0 && editingCreatedAt ? editingCreatedAt : undefined,
        title: formState.title.trim(),
        description: cleanHtml,
        descriptionText: extractPlainTextFromHtml(entry.description),
        instructions: entry.instructions.trim(),
        topic: entry.topic.trim(),
        subjectId: subjectNameVal,
        subjectName: subjectNameVal,
        classId: classNameVal,
        className: classNameVal,
        divisionId: divisionVal,
        divisionName: divisionVal,
        academicYear: academicYear || undefined,
        assignedStudentIds: baseStudentIds,
        assignedStudents: baseStudents,
        assignedBy: staff.name,
        assignedByRole: staff.role,
        assignedDate: formState.assignedDate,
        submissionDeadline: formState.submissionDeadline,
        attachments: allAttachments,
        status: targetStatus,
      };
    });
  };

  const buildCombinedPreviewHomework = (records) => {
    if (!records || records.length === 0) return null;
    if (records.length === 1) return records[0];
    return {
      ...records[0],
      subjectId: records.map((r) => r.subjectName).join(', '),
      subjectName: records.map((r) => r.subjectName).join(', '),
      subjectEntries: records,
    };
  };

  const handleSaveHomework = async (targetStatus) => {
    if (formBusy) return;
    const validationError = validateHomeworkForm(targetStatus);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payloads = buildHomeworkPayloads(targetStatus);
    if (targetStatus === 'assigned') {
      for (let i = 0; i < payloads.length; i += 1) {
        const duplicate = findDuplicateHomework(homeworks, payloads[i]);
        if (duplicate) {
          setFormError(
            `A homework titled "${duplicate.title}" for ${duplicate.subjectName} on ${duplicate.assignedDate} is already assigned to one or more of these students.`
          );
          return;
        }
      }
    }

    setFormBusy(true);
    setFormError('');
    try {
      const savedRecords = [];
      for (let i = 0; i < payloads.length; i += 1) {
        // Save sequentially so generated IDs and IndexedDB writes never collide
        const saved = await saveHomeworkRecord(udiseNumber, payloads[i]);
        savedRecords.push(saved);
      }
      setHomeworks((prev) => {
        const savedIds = new Set(savedRecords.map((r) => r.homeworkId));
        const remaining = prev.filter((item) => !savedIds.has(item.homeworkId));
        return [...savedRecords, ...remaining];
      });
      setFormOpen(false);
      const previewDoc = buildCombinedPreviewHomework(savedRecords);
      if (targetStatus === 'assigned') {
        setPreviewState({ open: true, homework: previewDoc, isDraftPreview: false });
        showNotice(
          savedRecords.length > 1
            ? `Homework "${savedRecords[0].title}" assigned for ${savedRecords.length} subjects (${savedRecords.map((r) => r.subjectName).join(', ')}) to ${savedRecords[0].assignedStudentIds.length} student(s).`
            : `Homework "${savedRecords[0].title}" assigned to ${savedRecords[0].assignedStudentIds.length} student(s).`,
          'success'
        );
      } else {
        showNotice(`Homework "${savedRecords[0].title}" saved as draft.`, 'success');
      }
    } catch (err) {
      console.error('Failed to save homework:', err);
      setFormError(`Unable to save homework: ${err.message}`);
    } finally {
      setFormBusy(false);
    }
  };

  const handlePreviewFromForm = () => {
    const validationError = validateHomeworkForm('draft');
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError('');
    const draftPayloads = buildHomeworkPayloads('draft');
    setPreviewState({
      open: true,
      homework: buildCombinedPreviewHomework(draftPayloads),
      isDraftPreview: true,
    });
  };

  const handleDeleteStudentHomework = async (student, hw) => {
    const id = String(student.srNo);
    const fullName = formatStudentName(student);
    if (!hw?.homeworkId || deletingHomeworkId) return;

    const confirmed = window.confirm(
      `Delete homework "${hw.title}" (${hw.subjectName || hw.subjectId || 'Homework'}) for ${fullName}?`
    );
    if (!confirmed) return;

    setDeletingHomeworkId(hw.homeworkId);
    try {
      const { deletedIds, updatedRecords } = await deleteStudentHomework(
        udiseNumber,
        id,
        homeworks,
        hw.homeworkId
      );
      const deletedSet = new Set(deletedIds);
      const updatedMap = new Map(updatedRecords.map((r) => [r.homeworkId, r]));
      setHomeworks((prev) =>
        prev
          .filter((item) => !deletedSet.has(item.homeworkId))
          .map((item) => updatedMap.get(item.homeworkId) || item)
      );
      showNotice(`Deleted homework "${hw.title}" for ${fullName}.`, 'success');
    } catch (err) {
      console.error('Failed to delete student homework:', err);
      showNotice(`Unable to delete homework: ${err.message}`, 'error');
    } finally {
      setDeletingHomeworkId('');
    }
  };

  const handleReferenceFilesChange = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setFormError('');
    try {
      const oversized = files.find((f) => f.size > MAX_ATTACHMENT_BYTES);
      if (oversized) {
        setFormError(`"${oversized.name}" exceeds the 2 MB file size limit.`);
        event.target.value = '';
        return;
      }
      const encoded = await Promise.all(
        files.map(async (file) => ({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          kind: 'reference',
          dataUrl: await readFileAsDataUrl(file),
        }))
      );
      setFormState((prev) => ({
        ...prev,
        attachments: [...prev.attachments, ...encoded],
      }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      event.target.value = '';
    }
  };

  const handlePdfAttachmentChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFormError('');
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setFormError(`"${file.name}" exceeds the 2 MB PDF limit.`);
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setFormState((prev) => ({
        ...prev,
        pdfAttachment: {
          id: `pdf_${Date.now()}`,
          name: file.name,
          type: 'application/pdf',
          size: file.size,
          kind: 'pdf',
          dataUrl,
        },
      }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      event.target.value = '';
    }
  };

  if (!canAccess) {
    return (
      <main className="hw-page main-content-of-page">
        <div className="hw-access-denied">
          <FaBookOpen aria-hidden="true" />
          <h2>Access not granted</h2>
          <p>Ask your school administrator to grant access to Homework Management.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="hw-page main-content-of-page">
      <header className="hw-page-header">
        <div className="hw-header-main">
          <div className="hw-heading-icon" aria-hidden="true">
            <FaBookOpen />
          </div>
          <div className="hw-page-heading">
            <div className="hw-eyebrow">ACADEMIC WORKFLOW</div>
            <h1>Homework Management</h1>
            <p>Manage and assign homework to students.</p>
          </div>
        </div>
        <div className="hw-header-actions">
          <span className="hw-year-pill">
            <FaCalendarAlt aria-hidden="true" /> Academic Year:{' '}
            <strong>{academicYear || '—'}</strong>
          </span>
          <button
            type="button"
            className="hw-btn hw-btn-primary"
            disabled={!filteredStudents.length}
            onClick={() => openCreateHomeworkModal(filteredStudents)}
          >
            <FaPlus aria-hidden="true" /> Create Homework
          </button>
        </div>
      </header>

      {loadError && (
        <div className="hw-alert hw-alert-error" role="alert">
          {loadError}
        </div>
      )}

      {notice.text && (
        <div
          className={`hw-alert ${notice.type === 'error' ? 'hw-alert-error' : 'hw-alert-success'}`}
          role="status"
        >
          <span>{notice.text}</span>
        </div>
      )}

      {/* Section 2 & 3: Class & Division Selection + Student List */}
      <section className="hw-card" aria-labelledby="hw-students-heading">
        <div className="hw-card-top">
          <div>
            <h2 id="hw-students-heading">Class &amp; Division Student List</h2>
            <p>
              Select a Class and Division to load students, then select one or multiple students to
              assign homework.
            </p>
          </div>
          <span className="hw-count-pill">
            {loading
              ? 'Loading students…'
              : selectedClass && selectedDivision
                ? `Total students: ${divisionStudents.length}`
                : 'Select class & division'}
          </span>
        </div>

        <div role="search" className="hw-controls-panel" aria-label="Filter students by class and division">
          <div className="hw-filter-grid">
            <label className="hw-filter-field">
              <span>Class</span>
              <div className="hw-select-wrap">
                <select
                  aria-label="Class"
                  value={selectedClass}
                  onChange={(event) => {
                    setSelectedClass(event.target.value);
                    setSelectedDivision('');
                  }}
                >
                  <option value="">Select Class</option>
                  {classOptions.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                <FaChevronDown aria-hidden="true" />
              </div>
            </label>

            <label className="hw-filter-field">
              <span>Division</span>
              <div className="hw-select-wrap">
                <select
                  aria-label="Division"
                  value={selectedDivision}
                  disabled={!selectedClass}
                  onChange={(event) => setSelectedDivision(event.target.value)}
                >
                  <option value="">Select Division</option>
                  {divisionOptions.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
                <FaChevronDown aria-hidden="true" />
              </div>
            </label>

            <label className="hw-filter-field hw-filter-search-col">
              <span>Search Student</span>
              <div className="hw-input-wrap">
                <FaSearch aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search Student by Name or Roll Number"
                  disabled={!selectedClass || !selectedDivision}
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  placeholder="Search by student name, roll number, or admission no."
                />
              </div>
            </label>
          </div>

          {selectedClass && selectedDivision && divisionStudents.length > 0 && (
            <div className="hw-selection-bar">
              <div className="hw-selection-meta">
                <span>
                  Showing <strong>{filteredStudents.length}</strong> of{' '}
                  <strong>{divisionStudents.length}</strong> students in {selectedClass} -{' '}
                  {selectedDivision}
                </span>
              </div>
              <div className="hw-selection-actions">
                <button
                  type="button"
                  className="hw-btn hw-btn-primary hw-btn-sm"
                  disabled={!filteredStudents.length}
                  onClick={() => openCreateHomeworkModal(filteredStudents)}
                >
                  <FaPlus aria-hidden="true" /> Assign to All ({filteredStudents.length})
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className="hw-table-wrap"
          tabIndex={0}
          role="region"
          aria-labelledby="hw-students-heading"
        >
          <table className="hw-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Student ID / Admission No.</th>
                <th>Roll Number</th>
                <th>Class</th>
                <th>Division</th>
                <th>Homework Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">
                    <div className="hw-empty">
                      <strong>Loading students…</strong>
                      <span>Fetching class and student data from the database.</span>
                    </div>
                  </td>
                </tr>
              ) : !selectedClass || !selectedDivision ? (
                <tr>
                  <td colSpan="7">
                    <div className="hw-empty">
                      <FaClipboardList aria-hidden="true" />
                      <strong>Select a Class and Division</strong>
                      <span>
                        Choose both Class and Division above to view students and assign homework.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="hw-empty">
                      <FaUsers aria-hidden="true" />
                      <strong>No students found</strong>
                      <span>
                        No students matched in {selectedClass} - {selectedDivision}.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const id = String(student.srNo);
                  const fullName = formatStudentName(student);
                  const hwStatus = getStudentHwStatus(id);

                  return (
                    <tr key={id}>
                      <th scope="row" data-label="Student Name">
                        <span className="hw-student-name">{fullName}</span>
                      </th>
                      <td data-label="Student ID / Admission No.">
                        {getStudentAdmissionNo(student)}
                      </td>
                      <td data-label="Roll Number">{student.rollNo || '—'}</td>
                      <td data-label="Class">{student.currentClass || '—'}</td>
                      <td data-label="Division">{student.division || '—'}</td>
                      <td data-label="Homework Status">
                        <span className={`hw-status-badge hw-status-${hwStatus.tone}`}>
                          {hwStatus.label}
                        </span>
                      </td>
                      <td data-label="Action">
                        <div className="hw-row-actions">
                          <button
                            type="button"
                            className="hw-btn hw-btn-light hw-btn-sm"
                            aria-label={`View details for ${fullName}`}
                            onClick={() => setDetailStudent(student)}
                          >
                            <FaEye aria-hidden="true" /> View
                          </button>
                          <button
                            type="button"
                            className="hw-btn hw-btn-primary hw-btn-sm"
                            aria-label={`Create homework for ${fullName}`}
                            onClick={() => openCreateHomeworkModal([student])}
                          >
                            <FaPlus aria-hidden="true" /> Create
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Student Details Modal */}
      {detailStudent && (
        <div
          className="hw-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailStudent(null);
          }}
        >
          <div
            className="hw-modal hw-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hw-student-detail-title"
          >
            <button
              type="button"
              className="hw-modal-close"
              aria-label="Close student details"
              onClick={() => setDetailStudent(null)}
            >
              <FaTimes aria-hidden="true" />
            </button>
            <div className="hw-detail-header">
              {detailStudent.stdPhoto || detailStudent.photoUrl ? (
                <img
                  src={detailStudent.stdPhoto || detailStudent.photoUrl}
                  alt={formatStudentName(detailStudent)}
                  className="hw-detail-avatar"
                />
              ) : (
                <span className="hw-avatar-fallback hw-detail-avatar">
                  {formatStudentName(detailStudent)
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
              )}
              <div>
                <h2 id="hw-student-detail-title">{formatStudentName(detailStudent)}</h2>
                <p>
                  {detailStudent.currentClass || '—'} · Division {detailStudent.division || '—'} ·
                  Roll No. {detailStudent.rollNo || '—'}
                </p>
              </div>
            </div>
            <div className="hw-detail-grid">
              <div>
                <span>Admission No. / ID</span>
                <strong>{getStudentAdmissionNo(detailStudent)}</strong>
              </div>
              <div>
                <span>Father&apos;s Name</span>
                <strong>{detailStudent.stdFather || '—'}</strong>
              </div>
              <div>
                <span>Mother&apos;s Name</span>
                <strong>{detailStudent.stdMother || '—'}</strong>
              </div>
              <div>
                <span>Parent Contact(s)</span>
                <strong>
                  {getStudentContacts(detailStudent).length
                    ? getStudentContacts(detailStudent)
                        .map((c) => `${c.label}: ${c.number}`)
                        .join(' · ')
                    : 'Not available'}
                </strong>
              </div>
            </div>

            <div className="hw-detail-history">
              <h3>Assigned Homeworks ({(studentHomeworkMap.get(String(detailStudent.srNo)) || []).length})</h3>
              {(studentHomeworkMap.get(String(detailStudent.srNo)) || []).length === 0 ? (
                <p className="hw-muted">No homework assigned to this student yet.</p>
              ) : (
                <ul className="hw-detail-hw-list">
                  {(studentHomeworkMap.get(String(detailStudent.srNo)) || []).map((hw) => (
                    <li key={hw.homeworkId}>
                      <div>
                        <strong>{hw.title}</strong>
                        <span>
                          {hw.subjectName} · Due: {hw.submissionDeadline || '—'}
                        </span>
                      </div>
                      <div className="hw-detail-item-actions">
                        <button
                          type="button"
                          className="hw-btn hw-btn-light hw-btn-sm"
                          onClick={() => {
                            setDetailStudent(null);
                            setPreviewState({
                              open: true,
                              homework: hw,
                              isDraftPreview: false,
                            });
                          }}
                        >
                          <FaEye aria-hidden="true" /> View
                        </button>
                        <button
                          type="button"
                          className="hw-btn hw-btn-danger hw-btn-sm"
                          aria-label={`Delete ${hw.title}`}
                          disabled={deletingHomeworkId === hw.homeworkId}
                          onClick={() => handleDeleteStudentHomework(detailStudent, hw)}
                        >
                          <FaTrash aria-hidden="true" />{' '}
                          {deletingHomeworkId === hw.homeworkId ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="hw-modal-actions">
              <button
                type="button"
                className="hw-btn hw-btn-light"
                onClick={() => setDetailStudent(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="hw-btn hw-btn-primary"
                onClick={() => {
                  const target = detailStudent;
                  setDetailStudent(null);
                  openCreateHomeworkModal([target]);
                }}
              >
                <FaPlus aria-hidden="true" /> Create Homework
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 4: Create / Edit Homework Modal */}
      {formOpen && (
        <div
          className="hw-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !formBusy) setFormOpen(false);
          }}
        >
          <div
            className="hw-modal hw-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hw-form-modal-title"
          >
            <button
              type="button"
              className="hw-modal-close"
              aria-label="Close homework form"
              disabled={formBusy}
              onClick={() => setFormOpen(false)}
            >
              <FaTimes aria-hidden="true" />
            </button>

            <div className="hw-form-header">
              <h2 id="hw-form-modal-title">
                {editingHomeworkId ? 'Edit Homework' : 'Create Homework'}
              </h2>
              <p>Fill in the assignment details below and preview or assign to selected students.</p>
            </div>

            <div className="hw-selected-students-box">
              <div className="hw-selected-box-header">
                <span className="hw-selected-box-title">
                  Selected Student(s) ({formStudents.length})
                </span>
                {divisionStudents.length > 1 && (
                  <div className="hw-selected-box-actions">
                    <button
                      type="button"
                      className="hw-btn hw-btn-light hw-btn-sm"
                      onClick={() => setFormStudents(divisionStudents)}
                    >
                      Select All ({divisionStudents.length})
                    </button>
                  </div>
                )}
              </div>
              <div className="hw-student-chips">
                {(divisionStudents.length > 1 ? divisionStudents : formStudents).map((s) => {
                  const id = String(s.srNo);
                  const isIncluded = formStudents.some((item) => String(item.srNo) === id);
                  const label = s.studentName || formatStudentName(s);
                  if (divisionStudents.length > 1) {
                    return (
                      <label
                        key={id}
                        className={`hw-student-chip hw-student-toggle-chip ${
                          isIncluded ? 'is-selected' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isIncluded}
                          onChange={() => toggleModalStudent(s)}
                        />
                        <span>
                          {label}
                          {s.rollNo ? ` · Roll ${s.rollNo}` : ''}
                        </span>
                      </label>
                    );
                  }
                  return (
                    <span key={id} className="hw-student-chip">
                      {label}
                      {s.rollNo ? ` · Roll ${s.rollNo}` : ''}
                    </span>
                  );
                })}
              </div>
            </div>

            {formError && (
              <div className="hw-alert hw-alert-error" role="alert">
                {formError}
              </div>
            )}

            <form
              className="hw-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveHomework('assigned');
              }}
            >
              <div className="hw-form-grid">
                <label className="hw-field hw-field-wide">
                  <span>
                    Homework Title <strong aria-hidden="true">*</strong>
                  </span>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Chapter 4 Practice Worksheet"
                  />
                </label>

                <label className="hw-field">
                  <span>Class</span>
                  <input
                    type="text"
                    readOnly
                    value={formStudents[0]?.currentClass || selectedClass || ''}
                  />
                </label>

                <label className="hw-field">
                  <span>Division</span>
                  <input
                    type="text"
                    readOnly
                    value={formStudents[0]?.division || selectedDivision || ''}
                  />
                </label>

                <label className="hw-field">
                  <span>
                    Homework Date <strong aria-hidden="true">*</strong>
                  </span>
                  <input
                    type="date"
                    required
                    value={formState.assignedDate}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, assignedDate: e.target.value }))
                    }
                  />
                </label>

                <label className="hw-field">
                  <span>
                    Submission Deadline <strong aria-hidden="true">*</strong>
                  </span>
                  <input
                    type="date"
                    required
                    min={formState.assignedDate || undefined}
                    value={formState.submissionDeadline}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, submissionDeadline: e.target.value }))
                    }
                  />
                </label>

                <div className="hw-field hw-field-wide hw-subjects-section">
                  <div className="hw-subject-toolbar">
                    <div>
                      <span className="hw-field-label-text">
                        Subject-Wise Homework ({formState.subjectEntries.length})
                      </span>
                      <small className="hw-subject-hint">
                        Assign homework for one subject or add multiple subjects below.
                      </small>
                    </div>
                    <button
                      type="button"
                      className="hw-btn hw-btn-light hw-btn-sm"
                      onClick={() => addSubjectEntry()}
                    >
                      <FaPlus aria-hidden="true" /> Add Another Subject
                    </button>
                  </div>

                  {subjects.length > 0 && (
                    <div className="hw-subject-quick-pills" aria-label="Quick select subjects">
                      {subjects.map((subj) => {
                        const isAdded = formState.subjectEntries.some(
                          (entry) =>
                            resolveEntrySubject(entry).toLowerCase() === subj.toLowerCase()
                        );
                        return (
                          <button
                            key={subj}
                            type="button"
                            className={`hw-subject-pill ${isAdded ? 'is-active' : ''}`}
                            aria-pressed={isAdded}
                            onClick={() => toggleQuickSubject(subj)}
                          >
                            {isAdded ? <FaCheck aria-hidden="true" /> : <FaPlus aria-hidden="true" />}{' '}
                            {subj}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="hw-subject-cards">
                    {formState.subjectEntries.map((entry, idx) => (
                      <div className="hw-subject-card" key={entry.id}>
                        <div className="hw-subject-card-head">
                          <span className="hw-subject-badge">Subject #{idx + 1}</span>
                          {formState.subjectEntries.length > 1 && (
                            <button
                              type="button"
                              className="hw-btn hw-btn-light hw-btn-sm"
                              aria-label={`Remove Subject ${idx + 1}`}
                              onClick={() => removeSubjectEntry(entry.id)}
                            >
                              <FaTrash aria-hidden="true" /> Remove
                            </button>
                          )}
                        </div>

                        <div className="hw-form-grid">
                          <label className="hw-field">
                            <span>
                              Subject <strong aria-hidden="true">*</strong>
                            </span>
                            <div className="hw-select-wrap">
                              <select
                                aria-label={
                                  idx === 0 ? 'Subject Selection' : `Subject Selection ${idx + 1}`
                                }
                                value={entry.subjectSelection}
                                onChange={(e) =>
                                  updateSubjectEntry(entry.id, {
                                    subjectSelection: e.target.value,
                                  })
                                }
                              >
                                {subjectsLoading && <option value="">Loading subjects…</option>}
                                {subjects.map((subj) => (
                                  <option key={subj} value={subj}>
                                    {subj}
                                  </option>
                                ))}
                                <option value="__custom__">Other (Enter subject name)</option>
                              </select>
                              <FaChevronDown aria-hidden="true" />
                            </div>
                          </label>

                          {entry.subjectSelection === '__custom__' ? (
                            <label className="hw-field">
                              <span>
                                Subject Name <strong aria-hidden="true">*</strong>
                              </span>
                              <input
                                type="text"
                                required
                                value={entry.customSubject}
                                onChange={(e) =>
                                  updateSubjectEntry(entry.id, {
                                    customSubject: e.target.value,
                                  })
                                }
                                placeholder="Enter subject name (e.g. Mathematics)"
                              />
                            </label>
                          ) : (
                            <label className="hw-field">
                              <span>Topic / Chapter Name</span>
                              <input
                                type="text"
                                value={entry.topic}
                                onChange={(e) =>
                                  updateSubjectEntry(entry.id, { topic: e.target.value })
                                }
                                placeholder="e.g. Fractions & Decimals"
                              />
                            </label>
                          )}

                          {entry.subjectSelection === '__custom__' && (
                            <label className="hw-field hw-field-wide">
                              <span>Topic / Chapter Name</span>
                              <input
                                type="text"
                                value={entry.topic}
                                onChange={(e) =>
                                  updateSubjectEntry(entry.id, { topic: e.target.value })
                                }
                                placeholder="e.g. Fractions & Decimals"
                              />
                            </label>
                          )}

                          <div className="hw-field hw-field-wide">
                            <span className="hw-field-label-text">Homework Description</span>
                            <RichTextEditor
                              id={`hw-description-editor-${idx}`}
                              ariaLabel={
                                idx === 0
                                  ? 'Homework Description'
                                  : `Homework Description ${idx + 1}`
                              }
                              value={entry.description}
                              onChange={(html) =>
                                updateSubjectEntry(entry.id, { description: html })
                              }
                            />
                          </div>

                          <label className="hw-field hw-field-wide">
                            <span>Instructions</span>
                            <textarea
                              rows={2}
                              value={entry.instructions}
                              onChange={(e) =>
                                updateSubjectEntry(entry.id, { instructions: e.target.value })
                              }
                              placeholder="Additional notes, notebook requirements, or submission guidelines..."
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="hw-field">
                  <span>Attach Reference Files / Images (max 2 MB each)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.doc,.docx,.txt,.ppt,.pptx,.xls,.xlsx"
                    onChange={handleReferenceFilesChange}
                  />
                  {formState.attachments.length > 0 && (
                    <ul className="hw-attachment-list">
                      {formState.attachments.map((file) => (
                        <li key={file.id}>
                          <span>
                            <FaPaperclip aria-hidden="true" /> {file.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() =>
                              setFormState((prev) => ({
                                ...prev,
                                attachments: prev.attachments.filter((a) => a.id !== file.id),
                              }))
                            }
                          >
                            <FaTrash aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="hw-field">
                  <span>Optional PDF Attachment (max 2 MB)</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfAttachmentChange}
                  />
                  {formState.pdfAttachment && (
                    <ul className="hw-attachment-list">
                      <li>
                        <span>
                          <FaFilePdf aria-hidden="true" /> {formState.pdfAttachment.name}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${formState.pdfAttachment.name}`}
                          onClick={() =>
                            setFormState((prev) => ({ ...prev, pdfAttachment: null }))
                          }
                        >
                          <FaTrash aria-hidden="true" />
                        </button>
                      </li>
                    </ul>
                  )}
                </div>
              </div>

              <div className="hw-form-actions">
                <button
                  type="button"
                  className="hw-btn hw-btn-light"
                  disabled={formBusy}
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <div className="hw-form-actions-right">
                  <button
                    type="button"
                    className="hw-btn hw-btn-light"
                    disabled={formBusy}
                    onClick={() => handleSaveHomework('draft')}
                  >
                    <FaSave aria-hidden="true" /> Save
                  </button>
                  <button
                    type="button"
                    className="hw-btn hw-btn-light"
                    disabled={formBusy}
                    onClick={handlePreviewFromForm}
                  >
                    <FaEye aria-hidden="true" /> Preview Homework
                  </button>
                  <button type="submit" className="hw-btn hw-btn-primary" disabled={formBusy}>
                    <FaCheck aria-hidden="true" /> {formBusy ? 'Assigning…' : 'Assign Homework'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section 5 & 6: Homework Preview + PDF + Print + WhatsApp Share */}
      <HomeworkPreviewModal
        open={previewState.open}
        homework={previewState.homework}
        schoolInfo={schoolInfo}
        studentsBySrNo={studentsBySrNo}
        isDraftPreview={previewState.isDraftPreview}
        busy={formBusy}
        onAssignFromPreview={() => handleSaveHomework('assigned')}
        onClose={() =>
          setPreviewState({ open: false, homework: null, isDraftPreview: false })
        }
        onNotify={showNotice}
      />
    </main>
  );
}

export default HomeworkManagement;
