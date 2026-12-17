import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FaArrowLeft,
  FaAward,
  FaBookOpen,
  FaBriefcase,
  FaBuilding,
  FaCalendarAlt,
  FaChartBar,
  FaCheck,
  FaChevronDown,
  FaClock,
  FaDownload,
  FaEnvelope,
  FaEye,
  FaFileAlt,
  FaGraduationCap,
  FaHeart,
  FaIdBadge,
  FaIdCard,
  FaMapMarkerAlt,
  FaPaperclip,
  FaPhone,
  FaPlus,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUniversity,
  FaUser,
  FaUserTie,
  FaUsers,
} from 'react-icons/fa';
import {
  TEACHER_BOOK_SECTIONS,
  createInitialServiceBook,
  createStaffProfileIfMissing,
  formatSchoolAddress,
  getCurrentAcademicYear,
  getSchoolInfo,
  hydrateServiceBookWithTeacher,
  isTeacherBookSectionComplete,
  loadTeacherServiceBooks,
  loadTeachers,
  resolveUdiseNumber,
  saveTeacherServiceBook,
} from './teacherServiceBookService';
import './TeacherServiceBook.css';

const ADMIN_STATUS =
  'DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764';
const MAX_DOC_BYTES = 2 * 1024 * 1024;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function getInitials(name = '') {
  return String(name || 'TR')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function addPdfPageBreaks(documentRoot, ownerDocument, preview = false) {
  if (!documentRoot || !ownerDocument) return;
  const rootRect = documentRoot.getBoundingClientRect();
  if (!rootRect || !rootRect.width) return;

  const contentPageWidth = 210 - 8 - 8;
  const pageHeight = rootRect.width * ((297 - 8 - 10) / contentPageWidth);
  const topInset = rootRect.width * (14 / contentPageWidth);
  if (!pageHeight) return;

  const pageElements = documentRoot.querySelectorAll(
    '.tsb-print-section-block, .tsb-doc-row, .tsb-doc-subheading, .tsb-doc-stats, .tsb-doc-table-wrap, .tsb-doc-check-row, .tsb-doc-empty, .tsb-doc-signatures'
  );
  pageElements.forEach((element) => {
    const isSectionBlock = element.classList.contains('tsb-print-section-block');
    const sectionBlock = isSectionBlock
      ? element
      : element.closest('.tsb-print-section-block');
    const sectionNumber = Number(
      sectionBlock?.querySelector('.tsb-print-heading')?.getAttribute('data-section')
    );
    if (!Number.isFinite(sectionNumber) || sectionNumber < 2) {
      return;
    }

    const elementRect = element.getBoundingClientRect();
    const elementTop = elementRect.top - rootRect.top;
    const pageOffset = elementTop % pageHeight;
    const crossesPage =
      elementRect.height <= pageHeight &&
      Math.floor(elementTop / pageHeight) !==
        Math.floor((elementTop + elementRect.height - 0.5) / pageHeight);
    if (!isSectionBlock && !crossesPage) {
      return;
    }

    const pageRemainder = pageHeight - pageOffset;
    const spacerHeight = isSectionBlock
      ? pageOffset <= topInset
        ? topInset - pageOffset
        : pageRemainder + topInset
      : pageRemainder + topInset;
    if (spacerHeight <= 0.5) {
      return;
    }

    const spacer = ownerDocument.createElement('div');
    spacer.style.height = `${spacerHeight}px`;
    spacer.style.display = 'block';
    if (preview) {
      spacer.className = 'tsb-preview-page-break';
    }
    element.parentNode.insertBefore(spacer, element);
  });
}

function DocRow({ icon: IconComp = FaFileAlt, label, value, wide = false }) {
  const display =
    value === undefined || value === null || String(value).trim() === '' ? '' : String(value);
  return (
    <div className={`tsb-doc-row${wide ? ' is-wide' : ''}`}>
      <span className="tsb-doc-row-icon" aria-hidden="true">
        <IconComp />
      </span>
      <span className="tsb-doc-row-label">{label}</span>
      <span className="tsb-doc-row-value">{display}</span>
    </div>
  );
}

function TeacherServiceBook() {
  const udiseNumber = resolveUdiseNumber(localStorage.getItem('udiseNumber'));
  const status = localStorage.getItem('userStatus') || '';
  const role = (localStorage.getItem('role') || '').toLowerCase();
  const isAdmin = status === ADMIN_STATUS || role === 'admin';
  const isHeadmaster = role === 'headmaster' || role === 'principal' || role === 'hm';
  const isTeacher = role === 'teacher';
  const isMarathi = (localStorage.getItem('language') || '').toLowerCase() === 'marathi';
  const hasPagePermission = (() => {
    try {
      const pages = JSON.parse(localStorage.getItem('selectedPages') || '[]');
      return Array.isArray(pages) && pages.includes('/teacher-service-book');
    } catch {
      return false;
    }
  })();
  const canAccess = isAdmin || isHeadmaster || isTeacher || hasPagePermission;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');

  const [schoolInfo, setSchoolInfo] = useState({ schoolName: 'Digital School' });
  const [teachers, setTeachers] = useState([]);
  const [serviceBooks, setServiceBooks] = useState({});
  const academicYear = useMemo(() => getCurrentAcademicYear(), []);

  // Dashboard filters
  const [designationFilter, setDesignationFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');

  // Create Service Book Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState('existing');
  const [createSearch, setCreateSearch] = useState('');
  const [selectedCreateTeacher, setSelectedCreateTeacher] = useState(null);
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    mobile: '',
    email: '',
    designation: 'Assistant Teacher',
    employeeCode: '',
  });
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState('');

  // Editor state
  const [activeTeacher, setActiveTeacher] = useState(null);
  const [bookDraft, setBookDraft] = useState(null);
  const [activeSection, setActiveSection] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);

  // PDF Preview Modal
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [generateOnPreview, setGenerateOnPreview] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMessage, setPdfMessage] = useState('');
  const pdfDocRef = useRef(null);
  const sectionContainerRef = useRef(null);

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
        const [school, loadedTeachers, loadedBooks] = await Promise.all([
          getSchoolInfo(udiseNumber),
          loadTeachers(udiseNumber),
          loadTeacherServiceBooks(udiseNumber),
        ]);
        if (!active) return;
        setSchoolInfo(school || { schoolName: 'Digital School' });
        setTeachers(loadedTeachers);
        setServiceBooks(loadedBooks);
      } catch (err) {
        console.error('Failed loading teacher service books:', err);
        if (active) setLoadError('Unable to load teacher records right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [udiseNumber, canAccess]);

  const designationOptions = useMemo(() => {
    const set = new Set();
    teachers.forEach((t) => {
      if (t.designation) set.add(t.designation);
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [teachers]);

  const filteredTeachers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = teachers.filter((teacher) => {
      if (designationFilter && teacher.designation !== designationFilter) return false;
      if (!query) return true;
      return (
        teacher.name.toLowerCase().includes(query) ||
        teacher.mobile.toLowerCase().includes(query) ||
        teacher.email.toLowerCase().includes(query) ||
        teacher.schoolCode.toLowerCase().includes(query) ||
        teacher.teacherId.toLowerCase().includes(query)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'id') {
        return String(a.schoolCode || a.teacherId).localeCompare(
          String(b.schoolCode || b.teacherId),
          undefined,
          { numeric: true }
        );
      }
      if (sortBy === 'designation') {
        return String(a.designation).localeCompare(String(b.designation));
      }
      return a.name.localeCompare(b.name);
    });
  }, [teachers, designationFilter, searchQuery, sortBy]);

  const createModalMatches = useMemo(() => {
    const query = createSearch.trim().toLowerCase();
    if (!query) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        t.mobile.toLowerCase().includes(query) ||
        t.schoolCode.toLowerCase().includes(query)
    );
  }, [teachers, createSearch]);

  const openTeacherBook = useCallback(
    (teacher) => {
      const existing = serviceBooks[String(teacher.teacherId)] || null;
      const hydrated = hydrateServiceBookWithTeacher(existing, teacher);
      setActiveTeacher(teacher);
      setBookDraft(hydrated);
      setActiveSection(0);
      setHasUnsavedChanges(false);
      setNotice(
        existing
          ? `Opened existing Service Book for ${teacher.name}.`
          : `Initialized Service Book for ${teacher.name} with profile data.`
      );
    },
    [serviceBooks]
  );

  const closeTeacherBook = () => {
    setActiveTeacher(null);
    setBookDraft(null);
    setHasUnsavedChanges(false);
    setNotice('');
  };

  const updateSectionField = (sectionKey, field, value) => {
    setBookDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [sectionKey]: {
          ...(prev[sectionKey] || {}),
          [field]: value,
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const addTableRow = (sectionKey, emptyRow) => {
    setBookDraft((prev) => {
      if (!prev) return prev;
      const existingEntries = Array.isArray(prev[sectionKey]?.entries)
        ? prev[sectionKey].entries
        : [];
      return {
        ...prev,
        [sectionKey]: {
          ...(prev[sectionKey] || {}),
          entries: [
            ...existingEntries,
            { id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...emptyRow },
          ],
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const updateTableRow = (sectionKey, rowId, field, value) => {
    setBookDraft((prev) => {
      if (!prev) return prev;
      const entries = (prev[sectionKey]?.entries || []).map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row
      );
      return {
        ...prev,
        [sectionKey]: {
          ...(prev[sectionKey] || {}),
          entries,
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const removeTableRow = (sectionKey, rowId) => {
    setBookDraft((prev) => {
      if (!prev) return prev;
      const entries = (prev[sectionKey]?.entries || []).filter((row) => row.id !== rowId);
      return {
        ...prev,
        [sectionKey]: {
          ...(prev[sectionKey] || {}),
          entries,
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleDocumentFileUpload = async (rowId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      setNotice(`"${file.name}" exceeds the 2 MB file size limit.`);
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateTableRow('documents', rowId, 'attachmentName', file.name);
      updateTableRow('documents', rowId, 'attachmentType', file.type || 'application/octet-stream');
      updateTableRow('documents', rowId, 'attachmentUrl', dataUrl);
    } catch (err) {
      setNotice(err.message);
    } finally {
      event.target.value = '';
    }
  };

  const sectionCompletionStates = useMemo(() => {
    if (!bookDraft) return TEACHER_BOOK_SECTIONS.map(() => false);
    return TEACHER_BOOK_SECTIONS.map((_, idx) => isTeacherBookSectionComplete(idx, bookDraft));
  }, [bookDraft]);

  const completedCount = useMemo(
    () => sectionCompletionStates.filter(Boolean).length,
    [sectionCompletionStates]
  );

  const completionPercent = Math.round((completedCount / TEACHER_BOOK_SECTIONS.length) * 100);

  const persistBook = async (statusOverride) => {
    if (!bookDraft || saveBusy) return null;
    setSaveBusy(true);
    setNotice('');
    try {
      const completedSet = new Set(bookDraft.completedSections || []);
      if (isTeacherBookSectionComplete(activeSection, bookDraft) || statusOverride === 'submitted') {
        completedSet.add(activeSection);
      }
      const nextStatus = statusOverride || bookDraft.status || 'draft';
      const payload = {
        ...bookDraft,
        status: nextStatus,
        completedSections: [...completedSet],
      };
      const saved = await saveTeacherServiceBook(udiseNumber, payload);
      setBookDraft(saved);
      setServiceBooks((prev) => ({
        ...prev,
        [String(saved.teacherId)]: saved,
      }));
      setHasUnsavedChanges(false);
      setNotice(
        nextStatus === 'submitted'
          ? `Service Book for ${saved.teacherName} submitted and saved.`
          : `Saved "${TEACHER_BOOK_SECTIONS[activeSection].title}" changes.`
      );
      return saved;
    } catch (err) {
      console.error('Failed saving Teacher Service Book:', err);
      setNotice(`Save failed: ${err.message}`);
      return null;
    } finally {
      setSaveBusy(false);
    }
  };

  const handleSaveAndNext = async () => {
    const saved = await persistBook();
    if (saved && activeSection < TEACHER_BOOK_SECTIONS.length - 1) {
      setActiveSection((prev) => prev + 1);
      sectionContainerRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCreateFromModal = async () => {
    if (createBusy) return;
    setCreateError('');
    if (createMode === 'existing') {
      if (!selectedCreateTeacher) {
        setCreateError('Please select a teacher from the list.');
        return;
      }
      setCreateOpen(false);
      openTeacherBook(selectedCreateTeacher);
      return;
    }
    if (!newStaffForm.name.trim() || !newStaffForm.mobile.trim()) {
      setCreateError('Teacher Name and Mobile Number are required.');
      return;
    }
    setCreateBusy(true);
    try {
      const createdTeacher = await createStaffProfileIfMissing(udiseNumber, newStaffForm);
      const initialBook = createInitialServiceBook(createdTeacher);
      const savedBook = await saveTeacherServiceBook(udiseNumber, initialBook);
      setTeachers((prev) => {
        const filtered = prev.filter((t) => t.teacherId !== createdTeacher.teacherId);
        return [createdTeacher, ...filtered].sort((a, b) => a.name.localeCompare(b.name));
      });
      setServiceBooks((prev) => ({
        ...prev,
        [String(savedBook.teacherId)]: savedBook,
      }));
      setCreateOpen(false);
      setNewStaffForm({
        name: '',
        mobile: '',
        email: '',
        designation: 'Assistant Teacher',
        employeeCode: '',
      });
      openTeacherBook(createdTeacher);
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreateBusy(false);
    }
  };

  useLayoutEffect(() => {
    if (!pdfPreviewOpen || !pdfDocRef.current) return undefined;
    const documentRoot = pdfDocRef.current;
    documentRoot.classList.add('tsb-preview-paginated');
    documentRoot.querySelectorAll('.tsb-preview-page-break').forEach((spacer) => spacer.remove());
    try {
      addPdfPageBreaks(documentRoot, documentRoot.ownerDocument, true);
    } catch (error) {
      console.error('PDF preview pagination failed:', error);
    }
    return () => {
      documentRoot.querySelectorAll('.tsb-preview-page-break').forEach((spacer) => spacer.remove());
      documentRoot.classList.remove('tsb-preview-paginated');
    };
  }, [pdfPreviewOpen, bookDraft]);

  useEffect(() => {
    if (!pdfPreviewOpen || !generateOnPreview || !pdfDocRef.current || !bookDraft) return undefined;
    let cancelled = false;
    const generate = async () => {
      setPdfBusy(true);
      setPdfMessage('Preparing PDF…');
      try {
        const module = await import('html2pdf.js');
        if (cancelled || !pdfDocRef.current) return;
        const html2pdf = module.default || module;
        const safeName = String(bookDraft.basicInfo?.fullName || 'teacher-service-book')
          .replace(/[\\/:*?"<>|]/g, '-')
          .slice(0, 50);
        await html2pdf()
          .set({
            margin: [8, 8, 10, 8],
            filename: `${safeName}-${academicYear}-service-book.pdf`,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              logging: false,
              onclone: (clonedDocument) => {
                const documentRoot = clonedDocument.querySelector(
                  '.html2pdf__container .tsb-document'
                );
                if (!documentRoot) {
                  throw new Error('The PDF document could not be found while preparing page breaks.');
                }
                documentRoot.classList.remove('tsb-preview-paginated');
                documentRoot
                  .querySelectorAll('.tsb-preview-page-break')
                  .forEach((spacer) => spacer.remove());
                addPdfPageBreaks(documentRoot, clonedDocument);
              },
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: [] },
          })
          .from(pdfDocRef.current)
          .toPdf()
          .save();
        if (!cancelled) {
          setGenerateOnPreview(false);
          setPdfBusy(false);
          setPdfMessage('PDF generated successfully.');
          setNotice('Teacher Service Book PDF downloaded.');
        }
      } catch (err) {
        console.error('PDF generation failed:', err);
        if (!cancelled) {
          setGenerateOnPreview(false);
          setPdfBusy(false);
          setPdfMessage(`PDF generation failed: ${err.message}`);
          setNotice(`PDF download failed: ${err.message}`);
        }
      }
    };
    const timer = window.setTimeout(generate, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pdfPreviewOpen, generateOnPreview, bookDraft, academicYear]);

  const openPdfAction = async (generate = false) => {
    if (hasUnsavedChanges && !saveBusy) {
      await persistBook();
    }
    setPdfMessage('');
    setGenerateOnPreview(generate);
    setPdfPreviewOpen(true);
  };

  if (!canAccess) {
    return (
      <main className="tsb-page main-content-of-page">
        <div className="tsb-access-denied">
          <FaUserTie aria-hidden="true" />
          <h2>Access not granted</h2>
          <p>Ask your school administrator to grant access to Teacher Service Book.</p>
        </div>
      </main>
    );
  }

  const schoolName = schoolInfo?.schoolName || 'Digital School';
  const schoolAddress = formatSchoolAddress(schoolInfo || {});
  const remainingCl = Math.max(
    0,
    (Number(bookDraft?.leaveRecord?.casualLeaveTotal) || 0) -
      (Number(bookDraft?.leaveRecord?.casualLeaveUsed) || 0)
  );

  const renderSectionContent = (index) => {
    if (!bookDraft) return null;

    switch (index) {
      case 0:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-0">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">01</span>
              <div>
                <h3 id="tsb-sec-heading-0">Teacher Basic Information</h3>
                <p>Personal, identity, contact, and salary bank details synced from staff profile.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Full Name *</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.fullName}
                  onChange={(e) => updateSectionField('basicInfo', 'fullName', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Employee Code / ID</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.employeeCode}
                  onChange={(e) => updateSectionField('basicInfo', 'employeeCode', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Mobile Number *</span>
                <input
                  type="tel"
                  value={bookDraft.basicInfo.mobile}
                  onChange={(e) => updateSectionField('basicInfo', 'mobile', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Email Address</span>
                <input
                  type="email"
                  value={bookDraft.basicInfo.email}
                  onChange={(e) => updateSectionField('basicInfo', 'email', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Date of Birth</span>
                <input
                  type="date"
                  value={bookDraft.basicInfo.dob}
                  onChange={(e) => updateSectionField('basicInfo', 'dob', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Gender</span>
                <select
                  value={bookDraft.basicInfo.gender}
                  onChange={(e) => updateSectionField('basicInfo', 'gender', e.target.value)}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="tsb-field">
                <span>Blood Group</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.bloodGroup}
                  onChange={(e) => updateSectionField('basicInfo', 'bloodGroup', e.target.value)}
                  placeholder="e.g. O+"
                />
              </label>
              <label className="tsb-field">
                <span>Marital Status</span>
                <select
                  value={bookDraft.basicInfo.maritalStatus}
                  onChange={(e) => updateSectionField('basicInfo', 'maritalStatus', e.target.value)}
                >
                  <option value="">Select</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="tsb-field">
                <span>Father / Spouse Name</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.guardianName}
                  onChange={(e) => updateSectionField('basicInfo', 'guardianName', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Category / Caste</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.category}
                  onChange={(e) => updateSectionField('basicInfo', 'category', e.target.value)}
                  placeholder="e.g. Open / OBC / SC / ST"
                />
              </label>
              <label className="tsb-field">
                <span>Aadhaar Number</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.aadharNumber}
                  onChange={(e) => updateSectionField('basicInfo', 'aadharNumber', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>PAN Number</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.panNumber}
                  onChange={(e) => updateSectionField('basicInfo', 'panNumber', e.target.value)}
                />
              </label>
              <label className="tsb-field tsb-field-wide">
                <span>Residential Address</span>
                <textarea
                  rows={2}
                  value={bookDraft.basicInfo.address}
                  onChange={(e) => updateSectionField('basicInfo', 'address', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Emergency Contact Name</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.emergencyContactName}
                  onChange={(e) =>
                    updateSectionField('basicInfo', 'emergencyContactName', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Emergency Contact Mobile</span>
                <input
                  type="tel"
                  value={bookDraft.basicInfo.emergencyContactMobile}
                  onChange={(e) =>
                    updateSectionField('basicInfo', 'emergencyContactMobile', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Bank Name</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.bankName}
                  onChange={(e) => updateSectionField('basicInfo', 'bankName', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Bank Account No.</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.accountNumber}
                  onChange={(e) => updateSectionField('basicInfo', 'accountNumber', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>IFSC Code</span>
                <input
                  type="text"
                  value={bookDraft.basicInfo.ifscCode}
                  onChange={(e) => updateSectionField('basicInfo', 'ifscCode', e.target.value)}
                />
              </label>
            </div>
          </section>
        );

      case 1:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-1">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">02</span>
              <div>
                <h3 id="tsb-sec-heading-1">Educational Qualification</h3>
                <p>Academic degrees, professional teacher training, and eligibility tests.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Highest Qualification</span>
                <input
                  type="text"
                  value={bookDraft.qualification.highestQualification}
                  onChange={(e) =>
                    updateSectionField('qualification', 'highestQualification', e.target.value)
                  }
                  placeholder="e.g. M.Sc., B.Ed."
                />
              </label>
              <label className="tsb-field">
                <span>Professional Eligibility (TET / CTET / NET)</span>
                <input
                  type="text"
                  value={bookDraft.qualification.professionalEligibility}
                  onChange={(e) =>
                    updateSectionField('qualification', 'professionalEligibility', e.target.value)
                  }
                  placeholder="e.g. MahaTET Paper I & II Qualified"
                />
              </label>
              <label className="tsb-field">
                <span>Main Teaching Subjects</span>
                <input
                  type="text"
                  value={bookDraft.qualification.teachingSubjects}
                  onChange={(e) =>
                    updateSectionField('qualification', 'teachingSubjects', e.target.value)
                  }
                  placeholder="e.g. Mathematics, Science"
                />
              </label>
              <label className="tsb-field">
                <span>Medium of Instruction</span>
                <input
                  type="text"
                  value={bookDraft.qualification.mediumOfInstruction}
                  onChange={(e) =>
                    updateSectionField('qualification', 'mediumOfInstruction', e.target.value)
                  }
                  placeholder="e.g. Marathi / Semi-English / English"
                />
              </label>
            </div>

            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Academic &amp; Professional Degrees</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('qualification', {
                      degree: '',
                      boardOrUniversity: '',
                      passingYear: '',
                      percentage: '',
                      subject: '',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Qualification
                </button>
              </div>
              {(bookDraft.qualification.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No degree rows added yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.qualification.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <input
                        aria-label="Degree or Exam"
                        placeholder="Degree / Exam (e.g. B.Ed.)"
                        value={row.degree}
                        onChange={(e) =>
                          updateTableRow('qualification', row.id, 'degree', e.target.value)
                        }
                      />
                      <input
                        aria-label="Board or University"
                        placeholder="University / Board"
                        value={row.boardOrUniversity}
                        onChange={(e) =>
                          updateTableRow('qualification', row.id, 'boardOrUniversity', e.target.value)
                        }
                      />
                      <input
                        aria-label="Passing Year"
                        placeholder="Year"
                        value={row.passingYear}
                        onChange={(e) =>
                          updateTableRow('qualification', row.id, 'passingYear', e.target.value)
                        }
                      />
                      <input
                        aria-label="Percentage or Grade"
                        placeholder="% / Grade"
                        value={row.percentage}
                        onChange={(e) =>
                          updateTableRow('qualification', row.id, 'percentage', e.target.value)
                        }
                      />
                      <input
                        aria-label="Specialization Subject"
                        placeholder="Main Subject"
                        value={row.subject}
                        onChange={(e) =>
                          updateTableRow('qualification', row.id, 'subject', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove qualification row"
                        onClick={() => removeTableRow('qualification', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 2:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-2">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">03</span>
              <div>
                <h3 id="tsb-sec-heading-2">Appointment Details</h3>
                <p>Official appointment type, approval (Manyata), joining date, and tenure details.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Designation / Post</span>
                <input
                  type="text"
                  value={bookDraft.appointment.designation}
                  onChange={(e) => updateSectionField('appointment', 'designation', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Appointment Type</span>
                <select
                  value={bookDraft.appointment.appointmentType}
                  onChange={(e) =>
                    updateSectionField('appointment', 'appointmentType', e.target.value)
                  }
                >
                  <option value="">Select Type</option>
                  <option value="Permanent">Permanent / Regular</option>
                  <option value="Shikshan Sevak">Shikshan Sevak</option>
                  <option value="Contractual">Contractual</option>
                  <option value="Part-Time">Part-Time / CHB</option>
                </select>
              </label>
              <label className="tsb-field">
                <span>Date of Joining</span>
                <input
                  type="date"
                  value={bookDraft.appointment.joiningDate}
                  onChange={(e) => updateSectionField('appointment', 'joiningDate', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Appointment Order No.</span>
                <input
                  type="text"
                  value={bookDraft.appointment.appointmentOrderNo}
                  onChange={(e) =>
                    updateSectionField('appointment', 'appointmentOrderNo', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Education Dept. Approval (Manyata) No.</span>
                <input
                  type="text"
                  value={bookDraft.appointment.approvalNumber}
                  onChange={(e) =>
                    updateSectionField('appointment', 'approvalNumber', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Approval Date</span>
                <input
                  type="date"
                  value={bookDraft.appointment.approvalDate}
                  onChange={(e) =>
                    updateSectionField('appointment', 'approvalDate', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Department / Section</span>
                <input
                  type="text"
                  value={bookDraft.appointment.departmentOrSection}
                  onChange={(e) =>
                    updateSectionField('appointment', 'departmentOrSection', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Date of Retirement</span>
                <input
                  type="date"
                  value={bookDraft.appointment.retirementDate}
                  onChange={(e) =>
                    updateSectionField('appointment', 'retirementDate', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Reporting Authority</span>
                <input
                  type="text"
                  value={bookDraft.appointment.reportingOfficer}
                  onChange={(e) =>
                    updateSectionField('appointment', 'reportingOfficer', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field tsb-field-wide">
                <span>Probation / Appointment Remarks</span>
                <textarea
                  rows={2}
                  value={bookDraft.appointment.probationRemarks}
                  onChange={(e) =>
                    updateSectionField('appointment', 'probationRemarks', e.target.value)
                  }
                />
              </label>
            </div>
          </section>
        );

      case 3:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-3">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">04</span>
              <div>
                <h3 id="tsb-sec-heading-3">Service Record</h3>
                <p>Pay matrix, salary scale, increment schedule, and chronological service entries.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Pay Scale / Pay Matrix</span>
                <input
                  type="text"
                  value={bookDraft.serviceRecord.payScale}
                  onChange={(e) => updateSectionField('serviceRecord', 'payScale', e.target.value)}
                  placeholder="e.g. Level S-13 (35400-112400)"
                />
              </label>
              <label className="tsb-field">
                <span>Basic Pay (₹)</span>
                <input
                  type="text"
                  value={bookDraft.serviceRecord.basicPay}
                  onChange={(e) => updateSectionField('serviceRecord', 'basicPay', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Annual Increment Month</span>
                <select
                  value={bookDraft.serviceRecord.incrementMonth}
                  onChange={(e) =>
                    updateSectionField('serviceRecord', 'incrementMonth', e.target.value)
                  }
                >
                  <option value="January">January</option>
                  <option value="July">July</option>
                </select>
              </label>
              <label className="tsb-field">
                <span>GPF / DCPS / NPS Number</span>
                <input
                  type="text"
                  value={bookDraft.serviceRecord.gpfOrDcpsNo}
                  onChange={(e) =>
                    updateSectionField('serviceRecord', 'gpfOrDcpsNo', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Service Book Register No.</span>
                <input
                  type="text"
                  value={bookDraft.serviceRecord.serviceBookNo}
                  onChange={(e) =>
                    updateSectionField('serviceRecord', 'serviceBookNo', e.target.value)
                  }
                />
              </label>
            </div>

            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Service Timeline Entries</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('serviceRecord', {
                      fromDate: '',
                      toDate: '',
                      institution: schoolName,
                      designation: bookDraft.appointment.designation || '',
                      payScale: bookDraft.serviceRecord.payScale || '',
                      remarks: '',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Service Entry
                </button>
              </div>
              {(bookDraft.serviceRecord.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No service history entries added yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.serviceRecord.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <input
                        type="date"
                        aria-label="Service From Date"
                        value={row.fromDate}
                        onChange={(e) =>
                          updateTableRow('serviceRecord', row.id, 'fromDate', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        aria-label="Service To Date"
                        value={row.toDate}
                        onChange={(e) =>
                          updateTableRow('serviceRecord', row.id, 'toDate', e.target.value)
                        }
                      />
                      <input
                        aria-label="School or Institution"
                        placeholder="School / Institution"
                        value={row.institution}
                        onChange={(e) =>
                          updateTableRow('serviceRecord', row.id, 'institution', e.target.value)
                        }
                      />
                      <input
                        aria-label="Service Designation"
                        placeholder="Designation"
                        value={row.designation}
                        onChange={(e) =>
                          updateTableRow('serviceRecord', row.id, 'designation', e.target.value)
                        }
                      />
                      <input
                        aria-label="Service Pay Scale"
                        placeholder="Pay Scale"
                        value={row.payScale}
                        onChange={(e) =>
                          updateTableRow('serviceRecord', row.id, 'payScale', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove service entry"
                        onClick={() => removeTableRow('serviceRecord', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 4:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-4">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">05</span>
              <div>
                <h3 id="tsb-sec-heading-4">Leave Record</h3>
                <p>Casual, medical, and earned leave balances with sanctioned leave log.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Total Casual Leave (CL)</span>
                <input
                  type="number"
                  min="0"
                  value={bookDraft.leaveRecord.casualLeaveTotal}
                  onChange={(e) =>
                    updateSectionField('leaveRecord', 'casualLeaveTotal', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Used Casual Leave (CL)</span>
                <input
                  type="number"
                  min="0"
                  value={bookDraft.leaveRecord.casualLeaveUsed}
                  onChange={(e) =>
                    updateSectionField('leaveRecord', 'casualLeaveUsed', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Remaining CL Balance</span>
                <input type="text" readOnly value={remainingCl} />
              </label>
              <label className="tsb-field">
                <span>Medical Leave Balance</span>
                <input
                  type="number"
                  min="0"
                  value={bookDraft.leaveRecord.medicalLeaveBalance}
                  onChange={(e) =>
                    updateSectionField('leaveRecord', 'medicalLeaveBalance', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field">
                <span>Earned Leave Balance</span>
                <input
                  type="number"
                  min="0"
                  value={bookDraft.leaveRecord.earnedLeaveBalance}
                  onChange={(e) =>
                    updateSectionField('leaveRecord', 'earnedLeaveBalance', e.target.value)
                  }
                />
              </label>
            </div>

            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Leave Register</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('leaveRecord', {
                      leaveType: 'Casual Leave (CL)',
                      fromDate: '',
                      toDate: '',
                      days: '1',
                      reason: '',
                      status: 'Approved',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Leave Entry
                </button>
              </div>
              {(bookDraft.leaveRecord.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No leave entries recorded yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.leaveRecord.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <select
                        aria-label="Leave Type"
                        value={row.leaveType}
                        onChange={(e) =>
                          updateTableRow('leaveRecord', row.id, 'leaveType', e.target.value)
                        }
                      >
                        <option value="Casual Leave (CL)">Casual Leave (CL)</option>
                        <option value="Medical Leave (ML)">Medical Leave (ML)</option>
                        <option value="Earned Leave (EL)">Earned Leave (EL)</option>
                        <option value="Duty Leave">Duty Leave</option>
                      </select>
                      <input
                        type="date"
                        aria-label="Leave From Date"
                        value={row.fromDate}
                        onChange={(e) =>
                          updateTableRow('leaveRecord', row.id, 'fromDate', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        aria-label="Leave To Date"
                        value={row.toDate}
                        onChange={(e) =>
                          updateTableRow('leaveRecord', row.id, 'toDate', e.target.value)
                        }
                      />
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        aria-label="Leave Days"
                        placeholder="Days"
                        value={row.days}
                        onChange={(e) =>
                          updateTableRow('leaveRecord', row.id, 'days', e.target.value)
                        }
                      />
                      <input
                        aria-label="Leave Reason"
                        placeholder="Reason / Note"
                        value={row.reason}
                        onChange={(e) =>
                          updateTableRow('leaveRecord', row.id, 'reason', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove leave row"
                        onClick={() => removeTableRow('leaveRecord', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 5:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-5">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">06</span>
              <div>
                <h3 id="tsb-sec-heading-5">Training &amp; Certificates</h3>
                <p>In-service teacher trainings, workshops, NISHTHA / DIET programs, and certificates.</p>
              </div>
            </div>
            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Total Training Hours Completed</span>
                <input
                  type="text"
                  value={bookDraft.training.totalHours}
                  onChange={(e) => updateSectionField('training', 'totalHours', e.target.value)}
                  placeholder="e.g. 50 Hours"
                />
              </label>
            </div>
            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Trainings &amp; Workshop Log</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('training', {
                      title: '',
                      agency: '',
                      fromDate: '',
                      toDate: '',
                      certificateNo: '',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Training
                </button>
              </div>
              {(bookDraft.training.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No training certificates added yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.training.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <input
                        aria-label="Training Title"
                        placeholder="Training / Workshop Name"
                        value={row.title}
                        onChange={(e) => updateTableRow('training', row.id, 'title', e.target.value)}
                      />
                      <input
                        aria-label="Organizing Agency"
                        placeholder="Agency (SCERT / DIET / NISHTHA)"
                        value={row.agency}
                        onChange={(e) =>
                          updateTableRow('training', row.id, 'agency', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        aria-label="Training From Date"
                        value={row.fromDate}
                        onChange={(e) =>
                          updateTableRow('training', row.id, 'fromDate', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        aria-label="Training To Date"
                        value={row.toDate}
                        onChange={(e) =>
                          updateTableRow('training', row.id, 'toDate', e.target.value)
                        }
                      />
                      <input
                        aria-label="Certificate Number"
                        placeholder="Certificate No."
                        value={row.certificateNo}
                        onChange={(e) =>
                          updateTableRow('training', row.id, 'certificateNo', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove training row"
                        onClick={() => removeTableRow('training', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 6:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-6">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">07</span>
              <div>
                <h3 id="tsb-sec-heading-6">Document Management</h3>
                <p>Verify service book checklist items and attach scanned documents (PDF/Images up to 2 MB).</p>
              </div>
            </div>
            <div className="tsb-checklist-grid">
              <label className="tsb-check-pill">
                <input
                  type="checkbox"
                  checked={Boolean(bookDraft.documents.appointmentOrderVerified)}
                  onChange={(e) =>
                    updateSectionField('documents', 'appointmentOrderVerified', e.target.checked)
                  }
                />
                <span>Appointment &amp; Approval Order Verified</span>
              </label>
              <label className="tsb-check-pill">
                <input
                  type="checkbox"
                  checked={Boolean(bookDraft.documents.qualificationCertificatesVerified)}
                  onChange={(e) =>
                    updateSectionField(
                      'documents',
                      'qualificationCertificatesVerified',
                      e.target.checked
                    )
                  }
                />
                <span>Academic &amp; Professional Marksheets Verified</span>
              </label>
              <label className="tsb-check-pill">
                <input
                  type="checkbox"
                  checked={Boolean(bookDraft.documents.identityProofVerified)}
                  onChange={(e) =>
                    updateSectionField('documents', 'identityProofVerified', e.target.checked)
                  }
                />
                <span>Aadhaar, PAN &amp; Bank Passbook Verified</span>
              </label>
              <label className="tsb-check-pill">
                <input
                  type="checkbox"
                  checked={Boolean(bookDraft.documents.medicalFitnessVerified)}
                  onChange={(e) =>
                    updateSectionField('documents', 'medicalFitnessVerified', e.target.checked)
                  }
                />
                <span>Medical Fitness &amp; Character Verification</span>
              </label>
            </div>

            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Uploaded / Registered Documents</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('documents', {
                      docName: '',
                      docNumber: '',
                      issueDate: '',
                      attachmentName: '',
                      attachmentUrl: '',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Document
                </button>
              </div>
              {(bookDraft.documents.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No documents attached yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.documents.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <input
                        aria-label="Document Name"
                        placeholder="Document Name (e.g. Appointment Order)"
                        value={row.docName}
                        onChange={(e) =>
                          updateTableRow('documents', row.id, 'docName', e.target.value)
                        }
                      />
                      <input
                        aria-label="Document Reference Number"
                        placeholder="Reference No."
                        value={row.docNumber}
                        onChange={(e) =>
                          updateTableRow('documents', row.id, 'docNumber', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        aria-label="Document Issue Date"
                        value={row.issueDate}
                        onChange={(e) =>
                          updateTableRow('documents', row.id, 'issueDate', e.target.value)
                        }
                      />
                      <label className="tsb-upload-pill">
                        <FaPaperclip aria-hidden="true" />
                        <span>{row.attachmentName || 'Attach File'}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => handleDocumentFileUpload(row.id, e)}
                        />
                      </label>
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove document row"
                        onClick={() => removeTableRow('documents', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 7:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-7">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">08</span>
              <div>
                <h3 id="tsb-sec-heading-7">Promotion &amp; Transfer Record</h3>
                <p>Chronological record of cadre promotions, grade pay revisions, and school transfers.</p>
              </div>
            </div>
            <div className="tsb-subtable-block">
              <div className="tsb-subtable-top">
                <h4>Promotions &amp; Transfers</h4>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light tsb-btn-sm"
                  onClick={() =>
                    addTableRow('promotionTransfer', {
                      recordType: 'Promotion',
                      effectiveDate: '',
                      orderNo: '',
                      fromDetails: '',
                      toDetails: '',
                      remarks: '',
                    })
                  }
                >
                  <FaPlus aria-hidden="true" /> Add Record
                </button>
              </div>
              {(bookDraft.promotionTransfer.entries || []).length === 0 ? (
                <p className="tsb-empty-note">No promotion or transfer records added yet.</p>
              ) : (
                <div className="tsb-dynamic-list">
                  {bookDraft.promotionTransfer.entries.map((row) => (
                    <div className="tsb-dynamic-row" key={row.id}>
                      <select
                        aria-label="Record Type"
                        value={row.recordType}
                        onChange={(e) =>
                          updateTableRow('promotionTransfer', row.id, 'recordType', e.target.value)
                        }
                      >
                        <option value="Promotion">Promotion</option>
                        <option value="Transfer">Transfer</option>
                        <option value="Deputation">Deputation</option>
                        <option value="Selection Grade">Selection Grade</option>
                      </select>
                      <input
                        type="date"
                        aria-label="Effective Date"
                        value={row.effectiveDate}
                        onChange={(e) =>
                          updateTableRow('promotionTransfer', row.id, 'effectiveDate', e.target.value)
                        }
                      />
                      <input
                        aria-label="Order Number"
                        placeholder="Order No."
                        value={row.orderNo}
                        onChange={(e) =>
                          updateTableRow('promotionTransfer', row.id, 'orderNo', e.target.value)
                        }
                      />
                      <input
                        aria-label="From Post or School"
                        placeholder="From Post / School"
                        value={row.fromDetails}
                        onChange={(e) =>
                          updateTableRow('promotionTransfer', row.id, 'fromDetails', e.target.value)
                        }
                      />
                      <input
                        aria-label="To Post or School"
                        placeholder="To Post / School"
                        value={row.toDetails}
                        onChange={(e) =>
                          updateTableRow('promotionTransfer', row.id, 'toDetails', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="tsb-icon-danger"
                        aria-label="Remove promotion record"
                        onClick={() => removeTableRow('promotionTransfer', row.id)}
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 8:
        return (
          <section className="tsb-section-card" aria-labelledby="tsb-sec-heading-8">
            <div className="tsb-sec-head">
              <span className="tsb-sec-num">09</span>
              <div>
                <h3 id="tsb-sec-heading-8">Teacher Reports</h3>
                <p>Consolidated annual service summary, remarks, verification note, and PDF export.</p>
              </div>
            </div>

            <div className="tsb-report-summary-grid">
              <div className="tsb-report-box">
                <span>Qualifications</span>
                <strong>{(bookDraft.qualification.entries || []).length}</strong>
              </div>
              <div className="tsb-report-box">
                <span>Service Entries</span>
                <strong>{(bookDraft.serviceRecord.entries || []).length}</strong>
              </div>
              <div className="tsb-report-box">
                <span>Leave Balance (CL)</span>
                <strong>{remainingCl}</strong>
              </div>
              <div className="tsb-report-box">
                <span>Trainings</span>
                <strong>{(bookDraft.training.entries || []).length}</strong>
              </div>
              <div className="tsb-report-box">
                <span>Documents</span>
                <strong>{(bookDraft.documents.entries || []).length}</strong>
              </div>
              <div className="tsb-report-box">
                <span>Promotions / Transfers</span>
                <strong>{(bookDraft.promotionTransfer.entries || []).length}</strong>
              </div>
            </div>

            <div className="tsb-form-grid">
              <label className="tsb-field">
                <span>Assessment Year</span>
                <input
                  type="text"
                  value={bookDraft.reports.academicYear}
                  onChange={(e) => updateSectionField('reports', 'academicYear', e.target.value)}
                />
              </label>
              <label className="tsb-field">
                <span>Annual Performance Rating</span>
                <select
                  value={bookDraft.reports.annualRating}
                  onChange={(e) => updateSectionField('reports', 'annualRating', e.target.value)}
                >
                  <option value="Outstanding">Outstanding</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Good">Good</option>
                  <option value="Satisfactory">Satisfactory</option>
                </select>
              </label>
              <label className="tsb-field">
                <span>Attendance &amp; Punctuality Summary</span>
                <input
                  type="text"
                  value={bookDraft.reports.attendanceSummary}
                  onChange={(e) =>
                    updateSectionField('reports', 'attendanceSummary', e.target.value)
                  }
                  placeholder="e.g. 98% attendance throughout academic year"
                />
              </label>
              <label className="tsb-field">
                <span>Verified / Prepared By</span>
                <input
                  type="text"
                  value={bookDraft.reports.preparedBy}
                  onChange={(e) => updateSectionField('reports', 'preparedBy', e.target.value)}
                />
              </label>
              <label className="tsb-field tsb-field-wide">
                <span>Co-curricular &amp; Academic Contributions</span>
                <textarea
                  rows={2}
                  value={bookDraft.reports.coCurricularContribution}
                  onChange={(e) =>
                    updateSectionField('reports', 'coCurricularContribution', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field tsb-field-wide">
                <span>Service Verification Note</span>
                <textarea
                  rows={2}
                  value={bookDraft.reports.serviceVerificationNote}
                  onChange={(e) =>
                    updateSectionField('reports', 'serviceVerificationNote', e.target.value)
                  }
                />
              </label>
              <label className="tsb-field tsb-field-wide">
                <span>Principal / Headmaster Remarks</span>
                <textarea
                  rows={3}
                  value={bookDraft.reports.headmasterRemarks}
                  onChange={(e) =>
                    updateSectionField('reports', 'headmasterRemarks', e.target.value)
                  }
                />
              </label>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <main className="tsb-page main-content-of-page">
      {!activeTeacher ? (
        <>
          <header className="tsb-page-header">
            <div className="tsb-header-main">
              <div className="tsb-heading-icon" aria-hidden="true">
                <FaUserTie />
              </div>
              <div className="tsb-page-heading">
                <div className="tsb-eyebrow">STAFF DEVELOPMENT</div>
                <h1>
                  {isMarathi
                    ? 'शिक्षक सेवापुस्तिका | Teacher Service Book'
                    : 'Teacher Service Book'}
                </h1>
                <p>
                  Complete teacher service records covering qualifications, appointment, leave,
                  training, documents, and promotions.
                </p>
              </div>
            </div>
            <div className="tsb-header-actions">
              <span className="tsb-year-pill">
                <FaCalendarAlt aria-hidden="true" /> Academic Year:{' '}
                <strong>{academicYear}</strong>
              </span>
              <button
                type="button"
                className="tsb-btn tsb-btn-primary"
                onClick={() => {
                  setCreateError('');
                  setSelectedCreateTeacher(null);
                  setCreateSearch('');
                  setCreateOpen(true);
                }}
              >
                <FaPlus aria-hidden="true" /> Create Service Book
              </button>
            </div>
          </header>

          {loadError && (
            <div className="tsb-alert tsb-alert-error" role="alert">
              {loadError}
            </div>
          )}
          {notice && (
            <div className="tsb-alert tsb-alert-success" role="status">
              {notice}
            </div>
          )}

          <section className="tsb-list-card" aria-labelledby="tsb-records-heading">
            <div className="tsb-list-top">
              <div>
                <h2 id="tsb-records-heading">Teacher records</h2>
                <p>Select a teacher to create or update their Service Book across all 9 pages.</p>
              </div>
              <span className="tsb-count-pill">
                {loading
                  ? 'Loading teachers…'
                  : `${filteredTeachers.length} ${filteredTeachers.length === 1 ? 'teacher' : 'teachers'}`}
              </span>
            </div>

            <div role="search" className="tsb-controls-panel" aria-label="Filter teacher records">
              <div className="tsb-filter-row">
                <label className="tsb-search-field">
                  <FaSearch aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Search teacher by name, mobile, or employee ID"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search teacher by name, mobile, or employee ID"
                  />
                </label>
                <label className="tsb-filter-select">
                  <span>Designation</span>
                  <div className="tsb-select-wrap">
                    <select
                      aria-label="Filter by Designation"
                      value={designationFilter}
                      onChange={(e) => setDesignationFilter(e.target.value)}
                    >
                      <option value="">All designations</option>
                      {designationOptions.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <FaChevronDown aria-hidden="true" />
                  </div>
                </label>
                <label className="tsb-filter-select">
                  <span>Sort by</span>
                  <div className="tsb-select-wrap">
                    <select
                      aria-label="Sort teachers"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="name">Teacher name</option>
                      <option value="id">Employee ID</option>
                      <option value="designation">Designation</option>
                    </select>
                    <FaChevronDown aria-hidden="true" />
                  </div>
                </label>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light"
                  onClick={() => {
                    setDesignationFilter('');
                    setSearchQuery('');
                    setSortBy('name');
                  }}
                >
                  Clear filters
                </button>
              </div>
            </div>

            <div
              className="tsb-table-wrap"
              tabIndex={0}
              role="region"
              aria-labelledby="tsb-records-heading"
            >
              <table className="tsb-table">
                <thead>
                  <tr>
                    <th>Teacher Name</th>
                    <th>Employee ID / Mobile</th>
                    <th>Designation</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5">
                        <div className="tsb-empty">
                          <strong>Loading teachers…</strong>
                          <span>Fetching staff records from the school database.</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        <div className="tsb-empty">
                          <FaUsers aria-hidden="true" />
                          <strong>No teachers found</strong>
                          <span>Add staff members or adjust your filters above.</span>
                          <button
                            type="button"
                            className="tsb-btn tsb-btn-primary"
                            onClick={() => {
                              setCreateMode('new');
                              setCreateOpen(true);
                            }}
                          >
                            <FaPlus aria-hidden="true" /> Create Service Book
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((teacher) => {
                      const existingBook = serviceBooks[String(teacher.teacherId)];
                      const statusLabel =
                        existingBook?.status === 'submitted'
                          ? 'Submitted'
                          : existingBook
                            ? 'In Progress'
                            : 'Not Started';
                      return (
                        <tr key={teacher.teacherId}>
                          <th scope="row" data-label="Teacher Name">
                            <span className="tsb-teacher-name">{teacher.name}</span>
                          </th>
                          <td data-label="Employee ID / Mobile">
                            {teacher.schoolCode || teacher.mobile || teacher.teacherId}
                          </td>
                          <td data-label="Designation">{teacher.designation || '—'}</td>
                          <td data-label="Status">
                            <span
                              className={`tsb-status-badge ${
                                existingBook?.status === 'submitted'
                                  ? 'tsb-status-submitted'
                                  : existingBook
                                    ? 'tsb-status-draft'
                                    : 'tsb-status-none'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </td>
                          <td data-label="Action">
                            <button
                              type="button"
                              className="tsb-btn tsb-btn-primary tsb-btn-sm"
                              onClick={() => openTeacherBook(teacher)}
                            >
                              <FaPlus aria-hidden="true" /> Create
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="tsb-editor">
          <header className="tsb-editor-header">
            <div className="tsb-editor-brand">
              <button
                type="button"
                className="tsb-back-button"
                aria-label="Back to teachers"
                onClick={closeTeacherBook}
              >
                <FaArrowLeft aria-hidden="true" /> Back
              </button>
              <span className="tsb-header-sep" aria-hidden="true" />
              <div className="tsb-editor-teacher">
                {activeTeacher.photo ? (
                  <img src={activeTeacher.photo} alt="" />
                ) : (
                  <span className="tsb-avatar">{getInitials(activeTeacher.name)}</span>
                )}
                <div>
                  <h1>{bookDraft?.basicInfo?.fullName || activeTeacher.name}</h1>
                  <p>
                    {activeTeacher.schoolCode || activeTeacher.mobile || activeTeacher.teacherId} ·{' '}
                    {bookDraft?.appointment?.designation || activeTeacher.designation}
                  </p>
                </div>
              </div>
            </div>
            <div className="tsb-editor-actions">
              <button
                type="button"
                className="tsb-btn tsb-btn-light"
                disabled={saveBusy}
                onClick={() => persistBook()}
              >
                <FaSave aria-hidden="true" /> {saveBusy ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                className="tsb-btn tsb-btn-light"
                onClick={() => openPdfAction(false)}
              >
                <FaEye aria-hidden="true" /> Preview
              </button>
              <button
                type="button"
                className="tsb-btn tsb-btn-primary"
                disabled={saveBusy || pdfBusy}
                onClick={() => openPdfAction(true)}
              >
                <FaDownload aria-hidden="true" /> Download
              </button>
            </div>
          </header>

          {notice && (
            <div className="tsb-alert tsb-alert-success" role="status">
              {notice}
            </div>
          )}

          <div className="tsb-section-content" ref={sectionContainerRef}>
            <div className="tsb-step-bar" aria-label={`Service book progress: ${completionPercent}% complete`}>
              <div className="tsb-step-bar-top">
                <div className="tsb-step-info">
                  <span className="tsb-step-pill">
                    Step {activeSection + 1} of {TEACHER_BOOK_SECTIONS.length}
                  </span>
                  <label className="tsb-step-jump">
                    <span className="tsb-sr-only">Jump to section</span>
                    <div className="tsb-select-wrap">
                      <select
                        aria-label="Jump to section"
                        value={activeSection}
                        onChange={(e) => setActiveSection(Number(e.target.value))}
                      >
                        {TEACHER_BOOK_SECTIONS.map((sec, idx) => (
                          <option key={sec.key} value={idx}>
                            {String(idx + 1).padStart(2, '0')}. {sec.title}
                            {sectionCompletionStates[idx] ? ' ✓' : ''}
                          </option>
                        ))}
                      </select>
                      <FaChevronDown aria-hidden="true" />
                    </div>
                  </label>
                </div>
                <div className="tsb-step-summary">
                  <strong>{completionPercent}% complete</strong>
                  <span>
                    {completedCount} of {TEACHER_BOOK_SECTIONS.length} pages completed
                  </span>
                </div>
              </div>
              <span className="tsb-progress-track">
                <i style={{ width: `${completionPercent}%` }} />
              </span>
            </div>

            {renderSectionContent(activeSection)}

            <div className="tsb-section-footer">
              <span className="tsb-footer-status">
                {hasUnsavedChanges ? 'Unsaved changes' : 'All changes synced to Service Book.'}
              </span>
              <div className="tsb-footer-buttons">
                <button
                  type="button"
                  className="tsb-btn tsb-btn-light"
                  disabled={activeSection === 0}
                  onClick={() => setActiveSection((prev) => Math.max(0, prev - 1))}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-primary"
                  disabled={saveBusy || activeSection === TEACHER_BOOK_SECTIONS.length - 1}
                  onClick={handleSaveAndNext}
                >
                  Save &amp; Next →
                </button>
                <button
                  type="button"
                  className="tsb-btn tsb-btn-success"
                  disabled={saveBusy}
                  onClick={() => persistBook('submitted')}
                >
                  <FaCheck aria-hidden="true" /> {saveBusy ? 'Saving…' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Service Book Modal */}
      {createOpen && (
        <div
          className="tsb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div
            className="tsb-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tsb-create-modal-title"
          >
            <button
              type="button"
              className="tsb-modal-close"
              aria-label="Close"
              onClick={() => setCreateOpen(false)}
            >
              <FaTimes aria-hidden="true" />
            </button>
            <h2 id="tsb-create-modal-title">Create Teacher Service Book</h2>
            <p>Open an existing staff member&apos;s Service Book or register a new teacher.</p>

            <div className="tsb-mode-switch" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={createMode === 'existing'}
                className={createMode === 'existing' ? 'is-active' : ''}
                onClick={() => setCreateMode('existing')}
              >
                Existing Teacher
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={createMode === 'new'}
                className={createMode === 'new' ? 'is-active' : ''}
                onClick={() => setCreateMode('new')}
              >
                New Teacher Profile
              </button>
            </div>

            {createMode === 'existing' ? (
              <>
                <label className="tsb-search-field tsb-modal-search">
                  <FaSearch aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Search existing teacher"
                    value={createSearch}
                    onChange={(e) => setCreateSearch(e.target.value)}
                    placeholder="Search teacher by name, mobile, or code"
                  />
                </label>
                <div className="tsb-teacher-picker-list">
                  {createModalMatches.length === 0 ? (
                    <div className="tsb-empty">
                      <strong>No teachers available</strong>
                      <span>Switch to &quot;New Teacher Profile&quot; to add a staff member.</span>
                    </div>
                  ) : (
                    createModalMatches.map((t) => {
                      const isSel = selectedCreateTeacher?.teacherId === t.teacherId;
                      return (
                        <div
                          key={t.teacherId}
                          className={`tsb-picker-item ${isSel ? 'is-selected' : ''}`}
                        >
                          <div>
                            <strong>{t.name}</strong>
                            <small>
                              {t.schoolCode || t.mobile} · {t.designation}
                            </small>
                          </div>
                          <button
                            type="button"
                            className="tsb-btn tsb-btn-light tsb-btn-sm"
                            onClick={() => setSelectedCreateTeacher(t)}
                          >
                            {isSel ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="tsb-form-grid">
                <label className="tsb-field tsb-field-wide">
                  <span>Teacher Name *</span>
                  <input
                    type="text"
                    value={newStaffForm.name}
                    onChange={(e) =>
                      setNewStaffForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Full name of teacher"
                  />
                </label>
                <label className="tsb-field">
                  <span>Mobile Number *</span>
                  <input
                    type="tel"
                    value={newStaffForm.mobile}
                    onChange={(e) =>
                      setNewStaffForm((prev) => ({ ...prev, mobile: e.target.value }))
                    }
                    placeholder="10-digit mobile number"
                  />
                </label>
                <label className="tsb-field">
                  <span>Designation</span>
                  <input
                    type="text"
                    value={newStaffForm.designation}
                    onChange={(e) =>
                      setNewStaffForm((prev) => ({ ...prev, designation: e.target.value }))
                    }
                  />
                </label>
                <label className="tsb-field">
                  <span>Employee Code</span>
                  <input
                    type="text"
                    value={newStaffForm.employeeCode}
                    onChange={(e) =>
                      setNewStaffForm((prev) => ({ ...prev, employeeCode: e.target.value }))
                    }
                  />
                </label>
                <label className="tsb-field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={newStaffForm.email}
                    onChange={(e) =>
                      setNewStaffForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                  />
                </label>
              </div>
            )}

            {createError && (
              <div className="tsb-alert tsb-alert-error" role="alert">
                {createError}
              </div>
            )}

            <div className="tsb-modal-actions">
              <button
                type="button"
                className="tsb-btn tsb-btn-light"
                disabled={createBusy}
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="tsb-btn tsb-btn-primary"
                disabled={createBusy}
                onClick={handleCreateFromModal}
              >
                {createBusy ? 'Creating…' : 'Open Service Book'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10-Page PDF Preview Modal (Matches Student Cumulative Record) */}
      {pdfPreviewOpen && bookDraft && (
        <div
          className="tsb-modal-backdrop tsb-preview-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setPdfPreviewOpen(false);
              setGenerateOnPreview(false);
            }
          }}
        >
          <div
            className="tsb-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tsb-preview-title"
          >
            <div className="tsb-preview-toolbar">
              <div>
                <h2 id="tsb-preview-title">Teacher Service Book Preview</h2>
                <span>
                  {bookDraft.basicInfo.fullName} · {bookDraft.appointment.designation || 'Teacher'} ·{' '}
                  {academicYear}
                </span>
              </div>
              <div className="tsb-preview-actions">
                <button
                  type="button"
                  className="tsb-btn tsb-btn-primary"
                  disabled={pdfBusy}
                  onClick={() => setGenerateOnPreview(true)}
                >
                  <FaDownload aria-hidden="true" /> {pdfBusy ? 'Generating…' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  className="tsb-icon-btn"
                  aria-label="Close preview"
                  onClick={() => {
                    setPdfPreviewOpen(false);
                    setGenerateOnPreview(false);
                  }}
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>
            </div>

            {pdfMessage && (
              <div
                className={`tsb-pdf-message${
                  pdfMessage.startsWith('PDF generation failed') ? ' tsb-pdf-error' : ''
                }`}
                role="status"
              >
                {pdfMessage}
              </div>
            )}

            <div className="tsb-preview-scroll">
              <article className="tsb-document" ref={pdfDocRef}>
                {/* Page 1: Cover Page */}
                <div className="tsb-print-section-block tsb-print-section-block-first">
                  <h3 className="tsb-print-heading" data-section="1">
                    Cover page
                  </h3>
                  <section className="tsb-print-section tsb-print-section-first" data-section="1">
                    <div className="tsb-cover">
                      <div className="tsb-cover-school">
                        {schoolInfo?.schoolLogo ? (
                          <img
                            src={schoolInfo.schoolLogo}
                            alt={schoolName}
                            className="tsb-cover-logo"
                          />
                        ) : (
                          <div className="tsb-cover-monogram" aria-hidden="true">
                            <FaBookOpen />
                          </div>
                        )}
                        <div>
                          <h2>{schoolName}</h2>
                          <p>{schoolAddress || 'School address'}</p>
                        </div>
                      </div>

                      <div className="tsb-cover-title">
                        <span>शिक्षक सेवापुस्तिका</span>
                        <h1>Teacher Service Book</h1>
                        <p>Academic Year {academicYear}</p>
                      </div>

                      <div className="tsb-cover-teacher">
                        {activeTeacher?.photo ? (
                          <img src={activeTeacher.photo} alt={bookDraft.basicInfo.fullName} />
                        ) : (
                          <div className="tsb-photo-placeholder">
                            Teacher
                            <br />
                            photograph
                          </div>
                        )}
                        <h2>{bookDraft.basicInfo.fullName || 'Unnamed Teacher'}</h2>
                        <p>
                          Employee Code / ID:{' '}
                          {bookDraft.basicInfo.employeeCode || bookDraft.basicInfo.mobile || '—'}
                        </p>
                        <p>
                          {bookDraft.appointment.designation || 'Assistant Teacher'}
                          {bookDraft.appointment.departmentOrSection
                            ? ` • ${bookDraft.appointment.departmentOrSection}`
                            : ''}
                        </p>
                      </div>

                      <div className="tsb-cover-footer">
                        An official record of service, qualifications, and career progression
                      </div>
                    </div>
                  </section>
                </div>

                {/* Page 2: Teacher Basic Information */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="2">
                    Teacher Basic Information
                  </h3>
                  <section className="tsb-print-section" data-section="2">
                    <div className="tsb-doc-rows">
                      <DocRow icon={FaUser} label="Full name" value={bookDraft.basicInfo.fullName} />
                      <DocRow
                        icon={FaIdBadge}
                        label="Employee code"
                        value={bookDraft.basicInfo.employeeCode}
                      />
                      <DocRow icon={FaPhone} label="Mobile number" value={bookDraft.basicInfo.mobile} />
                      <DocRow icon={FaEnvelope} label="Email address" value={bookDraft.basicInfo.email} />
                      <DocRow icon={FaCalendarAlt} label="Date of birth" value={bookDraft.basicInfo.dob} />
                      <DocRow icon={FaUser} label="Gender" value={bookDraft.basicInfo.gender} />
                      <DocRow icon={FaHeart} label="Blood group" value={bookDraft.basicInfo.bloodGroup} />
                      <DocRow
                        icon={FaUsers}
                        label="Marital status"
                        value={bookDraft.basicInfo.maritalStatus}
                      />
                      <DocRow
                        icon={FaUser}
                        label="Father / spouse name"
                        value={bookDraft.basicInfo.guardianName}
                      />
                      <DocRow icon={FaFileAlt} label="Category" value={bookDraft.basicInfo.category} />
                      <DocRow
                        icon={FaIdCard}
                        label="Aadhaar number"
                        value={bookDraft.basicInfo.aadharNumber}
                      />
                      <DocRow icon={FaIdCard} label="PAN number" value={bookDraft.basicInfo.panNumber} />
                      <DocRow
                        icon={FaMapMarkerAlt}
                        label="Residential address"
                        value={bookDraft.basicInfo.address}
                        wide
                      />
                      <DocRow
                        icon={FaUser}
                        label="Emergency contact"
                        value={[
                          bookDraft.basicInfo.emergencyContactName,
                          bookDraft.basicInfo.emergencyContactMobile,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      />
                    </div>
                    <h4 className="tsb-doc-subheading">Bank &amp; Salary Account Details</h4>
                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaUniversity}
                        label="Bank name"
                        value={bookDraft.basicInfo.bankName}
                      />
                      <DocRow
                        icon={FaIdCard}
                        label="Account number"
                        value={bookDraft.basicInfo.accountNumber}
                      />
                      <DocRow icon={FaFileAlt} label="IFSC code" value={bookDraft.basicInfo.ifscCode} />
                    </div>
                  </section>
                </div>

                {/* Page 3: Educational Qualification */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="3">
                    Educational Qualification
                  </h3>
                  <section className="tsb-print-section" data-section="3">
                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaGraduationCap}
                        label="Highest qualification"
                        value={bookDraft.qualification.highestQualification}
                      />
                      <DocRow
                        icon={FaAward}
                        label="Professional eligibility"
                        value={bookDraft.qualification.professionalEligibility}
                      />
                      <DocRow
                        icon={FaBookOpen}
                        label="Teaching subjects"
                        value={bookDraft.qualification.teachingSubjects}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Medium of instruction"
                        value={bookDraft.qualification.mediumOfInstruction}
                      />
                    </div>
                    <h4 className="tsb-doc-subheading">Qualification &amp; Degree History</h4>
                    {(bookDraft.qualification.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>Degree / Exam</th>
                              <th>University / Board</th>
                              <th>Year</th>
                              <th>% / Grade</th>
                              <th>Subject</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.qualification.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.degree || '—'}</td>
                                <td>{row.boardOrUniversity || '—'}</td>
                                <td>{row.passingYear || '—'}</td>
                                <td>{row.percentage || '—'}</td>
                                <td>{row.subject || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No degree or qualification entries recorded.</div>
                    )}
                  </section>
                </div>

                {/* Page 4: Appointment Details */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="4">
                    Appointment Details
                  </h3>
                  <section className="tsb-print-section" data-section="4">
                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaBriefcase}
                        label="Designation / post"
                        value={bookDraft.appointment.designation}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Appointment type"
                        value={bookDraft.appointment.appointmentType}
                      />
                      <DocRow
                        icon={FaCalendarAlt}
                        label="Date of joining"
                        value={bookDraft.appointment.joiningDate}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Appointment order no."
                        value={bookDraft.appointment.appointmentOrderNo}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Approval no. (Manyata)"
                        value={bookDraft.appointment.approvalNumber}
                      />
                      <DocRow
                        icon={FaCalendarAlt}
                        label="Approval date"
                        value={bookDraft.appointment.approvalDate}
                      />
                      <DocRow
                        icon={FaBuilding}
                        label="Department / section"
                        value={bookDraft.appointment.departmentOrSection}
                      />
                      <DocRow
                        icon={FaCalendarAlt}
                        label="Date of retirement"
                        value={bookDraft.appointment.retirementDate}
                      />
                      <DocRow
                        icon={FaUserTie}
                        label="Reporting officer"
                        value={bookDraft.appointment.reportingOfficer}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Probation & verification notes"
                        value={bookDraft.appointment.probationRemarks}
                        wide
                      />
                    </div>
                  </section>
                </div>

                {/* Page 5: Service Record */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="5">
                    Service Record
                  </h3>
                  <section className="tsb-print-section" data-section="5">
                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaFileAlt}
                        label="Pay scale / level"
                        value={bookDraft.serviceRecord.payScale}
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Basic pay (₹)"
                        value={bookDraft.serviceRecord.basicPay}
                      />
                      <DocRow
                        icon={FaCalendarAlt}
                        label="Increment month"
                        value={bookDraft.serviceRecord.incrementMonth}
                      />
                      <DocRow
                        icon={FaIdCard}
                        label="GPF / DCPS / PRAN no."
                        value={bookDraft.serviceRecord.gpfOrDcpsNo}
                      />
                      <DocRow
                        icon={FaBookOpen}
                        label="Service book number"
                        value={bookDraft.serviceRecord.serviceBookNo}
                      />
                    </div>
                    <h4 className="tsb-doc-subheading">Year-wise Service &amp; Increment Entries</h4>
                    {(bookDraft.serviceRecord.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>From Date</th>
                              <th>To Date</th>
                              <th>Designation</th>
                              <th>Pay Scale &amp; Basic Pay</th>
                              <th>Remarks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.serviceRecord.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.fromDate || '—'}</td>
                                <td>{row.toDate || '—'}</td>
                                <td>{row.designation || '—'}</td>
                                <td>{row.payScale || '—'}</td>
                                <td>{row.remarks || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No chronological service entries recorded.</div>
                    )}
                  </section>
                </div>

                {/* Page 6: Leave Record */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="6">
                    Leave Record
                  </h3>
                  <section className="tsb-print-section" data-section="6">
                    <div className="tsb-doc-stats">
                      <div>
                        <span>Casual Leave Total</span>
                        <strong>{bookDraft.leaveRecord.casualLeaveTotal || 0}</strong>
                      </div>
                      <div>
                        <span>Casual Leave Used</span>
                        <strong>{bookDraft.leaveRecord.casualLeaveUsed || 0}</strong>
                      </div>
                      <div>
                        <span>CL Remaining</span>
                        <strong>{remainingCl}</strong>
                      </div>
                      <div>
                        <span>Medical / Earned Leave</span>
                        <strong>
                          {bookDraft.leaveRecord.medicalLeaveBalance || 0} /{' '}
                          {bookDraft.leaveRecord.earnedLeaveBalance || 0}
                        </strong>
                      </div>
                    </div>
                    <h4 className="tsb-doc-subheading">Leave History</h4>
                    {(bookDraft.leaveRecord.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>Leave Type</th>
                              <th>From Date</th>
                              <th>To Date</th>
                              <th>Days</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.leaveRecord.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.leaveType || '—'}</td>
                                <td>{row.fromDate || '—'}</td>
                                <td>{row.toDate || '—'}</td>
                                <td>{row.days || '—'}</td>
                                <td>{row.status || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No leave entries recorded.</div>
                    )}
                  </section>
                </div>

                {/* Page 7: Training & Certificates */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="7">
                    Training &amp; Certificates
                  </h3>
                  <section className="tsb-print-section" data-section="7">
                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaClock}
                        label="Total training hours"
                        value={bookDraft.training.totalHours}
                      />
                    </div>
                    <h4 className="tsb-doc-subheading">Workshops, Seminars &amp; Certifications</h4>
                    {(bookDraft.training.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>Program Title</th>
                              <th>Organizing Body</th>
                              <th>Completion Date</th>
                              <th>Hours</th>
                              <th>Certificate Ref</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.training.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.title || '—'}</td>
                                <td>{row.organizer || '—'}</td>
                                <td>{row.completionDate || '—'}</td>
                                <td>{row.hours || '—'}</td>
                                <td>{row.certificateNo || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No training programs recorded.</div>
                    )}
                  </section>
                </div>

                {/* Page 8: Document Management */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="8">
                    Document Management
                  </h3>
                  <section className="tsb-print-section" data-section="8">
                    <h4 className="tsb-doc-subheading">Verification Checklist</h4>
                    <div className="tsb-doc-rows">
                      <div className="tsb-doc-check-row">
                        <span
                          className={`tsb-doc-check-box${
                            bookDraft.documents.appointmentOrderVerified ? ' is-checked' : ''
                          }`}
                        >
                          {bookDraft.documents.appointmentOrderVerified ? '✓' : ''}
                        </span>
                        <span>Appointment Order verified</span>
                      </div>
                      <div className="tsb-doc-check-row">
                        <span
                          className={`tsb-doc-check-box${
                            bookDraft.documents.qualificationCertificatesVerified ? ' is-checked' : ''
                          }`}
                        >
                          {bookDraft.documents.qualificationCertificatesVerified ? '✓' : ''}
                        </span>
                        <span>Educational &amp; Eligibility Certificates verified</span>
                      </div>
                      <div className="tsb-doc-check-row">
                        <span
                          className={`tsb-doc-check-box${
                            bookDraft.documents.identityProofVerified ? ' is-checked' : ''
                          }`}
                        >
                          {bookDraft.documents.identityProofVerified ? '✓' : ''}
                        </span>
                        <span>Identity Proof (Aadhaar / PAN) verified</span>
                      </div>
                      <div className="tsb-doc-check-row">
                        <span
                          className={`tsb-doc-check-box${
                            bookDraft.documents.medicalFitnessVerified ? ' is-checked' : ''
                          }`}
                        >
                          {bookDraft.documents.medicalFitnessVerified ? '✓' : ''}
                        </span>
                        <span>Medical Fitness Certificate verified</span>
                      </div>
                    </div>

                    <h4 className="tsb-doc-subheading">Uploaded &amp; Linked Documents</h4>
                    {(bookDraft.documents.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>Document Name</th>
                              <th>Category</th>
                              <th>Issue Date</th>
                              <th>Reference No.</th>
                              <th>Attachment</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.documents.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.documentName || '—'}</td>
                                <td>{row.category || '—'}</td>
                                <td>{row.issueDate || '—'}</td>
                                <td>{row.referenceNo || '—'}</td>
                                <td>{row.attachmentName || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No documents uploaded yet.</div>
                    )}
                  </section>
                </div>

                {/* Page 9: Promotion & Transfer Record */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="9">
                    Promotion &amp; Transfer Record
                  </h3>
                  <section className="tsb-print-section" data-section="9">
                    <h4 className="tsb-doc-subheading">Promotions, Transfers &amp; Pay Revisions</h4>
                    {(bookDraft.promotionTransfer.entries || []).length > 0 ? (
                      <div className="tsb-doc-table-wrap">
                        <table className="tsb-doc-table">
                          <thead>
                            <tr>
                              <th>Type</th>
                              <th>Effective Date</th>
                              <th>Order No.</th>
                              <th>From Designation / School</th>
                              <th>To Designation / School</th>
                              <th>Remarks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookDraft.promotionTransfer.entries.map((row) => (
                              <tr key={row.id}>
                                <td>{row.recordType || '—'}</td>
                                <td>{row.effectiveDate || '—'}</td>
                                <td>{row.orderNo || '—'}</td>
                                <td>{row.fromRoleOrSchool || '—'}</td>
                                <td>{row.toRoleOrSchool || '—'}</td>
                                <td>{row.remarks || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="tsb-doc-empty">No promotion or transfer records added yet.</div>
                    )}
                  </section>
                </div>

                {/* Page 10: Teacher Reports & Signatures */}
                <div className="tsb-print-section-block">
                  <h3 className="tsb-print-heading" data-section="10">
                    Teacher Reports
                  </h3>
                  <section className="tsb-print-section" data-section="10">
                    <div className="tsb-doc-stats cols-6">
                      <div>
                        <span>Completed Sections</span>
                        <strong>{completedCount} / 9</strong>
                      </div>
                      <div>
                        <span>Qualifications</span>
                        <strong>{(bookDraft.qualification.entries || []).length}</strong>
                      </div>
                      <div>
                        <span>Service Entries</span>
                        <strong>{(bookDraft.serviceRecord.entries || []).length}</strong>
                      </div>
                      <div>
                        <span>Leave Entries</span>
                        <strong>{(bookDraft.leaveRecord.entries || []).length}</strong>
                      </div>
                      <div>
                        <span>Trainings</span>
                        <strong>{(bookDraft.training.entries || []).length}</strong>
                      </div>
                      <div>
                        <span>Documents</span>
                        <strong>{(bookDraft.documents.entries || []).length}</strong>
                      </div>
                    </div>

                    <div className="tsb-doc-rows">
                      <DocRow
                        icon={FaCalendarAlt}
                        label="Academic year"
                        value={bookDraft.reports.academicYear}
                      />
                      <DocRow
                        icon={FaChartBar}
                        label="Annual performance rating"
                        value={bookDraft.reports.annualRating}
                      />
                      <DocRow
                        icon={FaClock}
                        label="Attendance summary"
                        value={bookDraft.reports.attendanceSummary}
                      />
                      <DocRow
                        icon={FaUser}
                        label="Report prepared by"
                        value={bookDraft.reports.preparedBy}
                      />
                      <DocRow
                        icon={FaAward}
                        label="Co-curricular contribution"
                        value={bookDraft.reports.coCurricularContribution}
                        wide
                      />
                      <DocRow
                        icon={FaUserTie}
                        label="Headmaster remarks"
                        value={bookDraft.reports.headmasterRemarks}
                        wide
                      />
                      <DocRow
                        icon={FaFileAlt}
                        label="Service verification note"
                        value={bookDraft.reports.serviceVerificationNote}
                        wide
                      />
                    </div>
                  </section>
                </div>

                <div className="tsb-doc-signatures">
                  <div>
                    <span>Teacher signature</span>
                  </div>
                  <div>
                    <span>Headmaster signature</span>
                  </div>
                </div>

                <div className="tsb-doc-footer">
                  <span>शिक्षक सेवापुस्तिका | Teacher Service Book</span>
                  <span>{academicYear}</span>
                </div>
              </article>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default TeacherServiceBook;
