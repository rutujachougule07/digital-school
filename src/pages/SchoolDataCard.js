import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, Modal, Spinner } from 'react-bootstrap';
import {
  FaArrowRight,
  FaBookOpen,
  FaBullhorn,
  FaCalendarAlt,
  FaCalendarCheck,
  FaCalendarPlus,
  FaCertificate,
  FaChalkboardTeacher,
  FaClipboardCheck,
  FaClipboardList,
  FaGraduationCap,
  FaMusic,
  FaRunning,
  FaTrophy,
  FaUmbrella,
  FaUserCheck,
  FaUserPlus,
  FaUsers,
} from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  fetchAttendanceForDate,
  fetchStudentsByClassDivision,
  getAttendanceWeight,
} from './Attendance/attendanceService';
import { loadHomeworks } from './Homework/homeworkService';
const upcomingActivities = [
  { name: 'Annual Sports Competition', marathiName: 'वार्षिक क्रीडा स्पर्धा', category: 'Sports', marathiCategory: 'क्रीडा', daysAhead: 3, icon: FaRunning },
  { name: 'Unit Test Examination', marathiName: 'घटक चाचणी परीक्षा', category: 'Examination', marathiCategory: 'परीक्षा', daysAhead: 6, icon: FaClipboardList },
  { name: 'Cultural Program', marathiName: 'सांस्कृतिक कार्यक्रम', category: 'Cultural', marathiCategory: 'सांस्कृतिक', daysAhead: 9, icon: FaMusic },
  { name: 'School Holiday', marathiName: 'शाळेची सुट्टी', category: 'Holiday', marathiCategory: 'सुट्टी', daysAhead: 13, icon: FaUmbrella },
  { name: 'Academic Competition', marathiName: 'शैक्षणिक स्पर्धा', category: 'Competition', marathiCategory: 'स्पर्धा', daysAhead: 16, icon: FaTrophy },
];

const quickActions = [
  { label: 'Add Student', marathiLabel: 'विद्यार्थी जोडा', path: '/student-register', icon: FaUserPlus },
  { label: 'Create Homework', marathiLabel: 'गृहपाठ तयार करा', path: '/homework', icon: FaBookOpen },
  { label: 'Generate Certificate', marathiLabel: 'प्रमाणपत्र तयार करा', path: '/certificates', icon: FaCertificate },
  { label: 'Add Notice', marathiLabel: 'सूचना जोडा', action: 'add-notice', icon: FaBullhorn },
  { label: 'Add Teaching Diary', marathiLabel: 'अध्यापन दैनंदिनी जोडा', path: '/teaching-diary', icon: FaChalkboardTeacher },
  { label: 'Create Timetable', marathiLabel: 'वेळापत्रक तयार करा', path: '/timetableform', icon: FaCalendarAlt },
  { label: 'Add Academic Event', marathiLabel: 'शैक्षणिक कार्यक्रम जोडा', path: '/academic-events', icon: FaCalendarPlus },
  { label: 'Student Attendance', marathiLabel: 'विद्यार्थी उपस्थिती', path: '/attendance-dashboard', icon: FaUserCheck },
];

const SchoolDataCard = () => {

  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true); 
  const [totalTeachers, setTotalTeachers] = useState(0); 
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [pendingHomeworkCount, setPendingHomeworkCount] = useState(null);
  const [homeworkLoading, setHomeworkLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [message, setMessage] = useState(''); 
  const [title, setTitle] = useState('');
  const [noticeTarget, setNoticeTarget] = useState('teacher');
  const [currentDefaultYear, setcurrentDefaultYear] = useState('');
  const udiseNumber = localStorage.getItem('udiseNumber'); // Ensure this key exists in local storage
  const language = localStorage.getItem('language'); // Ensure this key exists in local storage
  
  const userStatus = localStorage.getItem('userStatus');
  const role = localStorage.getItem('role');
  const isAdmin = userStatus === "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" || role === "admin";
  
  const fetchDefaultYear = async () => {
    setLoading(true);
    let defaultYear = '';

    try {
      const db = await openIndexedDB();

      try {
        const defaultSetting = await new Promise((resolve, reject) => {
          const transaction = db.transaction(['defaultSettings'], 'readonly');
          const request = transaction.objectStore('defaultSettings').get('defaultSettings');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });

        if (defaultSetting) {
          defaultYear = defaultSetting.defaultYear || '';
        } else {
          console.warn("No default settings found for the key 'defaultSettings'.");
        }
      } catch (error) {
        console.error('Error fetching default year:', error);
      }

      setcurrentDefaultYear(defaultYear);
      await Promise.all([
        fetchStudentCount(defaultYear).catch((error) => {
          console.error('Error fetching student count:', error);
        }),
        countTeachers().catch((error) => {
          console.error('Error fetching teacher count:', error);
        }),
      ]);
    } catch (error) {
      console.error('Error loading dashboard summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveNotice = async (date, message, title, targetSubNode) => {
    try {
      const userName = localStorage.getItem('userName') || "";
      const userId = localStorage.getItem('userId') || ""; 
      const subNode = targetSubNode || "teacher";

      const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/notices/${subNode}.json`;
      const noticeData = {
        title: title || "",
        message: message || "",
        type: subNode,
        createdBy: userId,
        createdByName: userName,
        createdAt: new Date(date).getTime()
      };
  
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(noticeData),
      });
  
      if (!response.ok) throw new Error('Failed to save notice');
    } catch (error) {
      console.error('Error saving notice:', error);
    }
  };

  const countTeachers = async () => {      
    const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error('Network response was not ok');
    }
    
    const data = await response.json();
    let teacherCount = 0; // Initialize teacherCount to 0

    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      const employees = Object.values(data);
      
      employees.forEach((employeeSnapshot) => {
          const currentTeacher = employeeSnapshot?.Currentteacher; // Use optional chaining
          if (currentTeacher && currentTeacher.Jobrole === "Teacher") {
              teacherCount++;
          }
      });
    } else {
      console.warn("No employee data found or data is not an object.");
    }
    setTotalTeachers(teacherCount); // Update the state with the count
}
 


  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedDate && message) {
      saveNotice(selectedDate.toISOString().split('T')[0], message, title, noticeTarget);
      setShowForm(false); // Close the form
      setMessage(''); // Clear the message input
      setTitle(''); // Clear the title input
    }
  };
 
  

  
  const openIndexedDB = () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('SchoolManagementDB'); // Use your actual DB name and version

      request.onerror = (event) => {
        console.error("IndexedDB error:", event.target.error);
        reject("Error opening IndexedDB");
      };

      request.onsuccess = (event) => {
        resolve(event.target.result);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('studentData')) {
          db.createObjectStore('studentData', { keyPath: 'id' });
        }
      };
    });
  };


  const openNoticeForm = () => {
    setNoticeTarget('teacher');
    setShowForm(true);
  };

  const formatActivityDate = (daysAhead) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + daysAhead);
    return date.toLocaleDateString(language === "English" ? "en-US" : "mr-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

const fetchStudentCount = async (currentDefaultYear) => {
  const db = await openIndexedDB();
  const studentData = await new Promise((resolve, reject) => {
    const request = db.transaction(['studentData'], 'readonly')
      .objectStore('studentData')
      .getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  const studentCount = studentData.filter((studentRecord) => (
    studentRecord && (!currentDefaultYear || studentRecord.educationalYear === currentDefaultYear)
  )).length;

  setTotalStudents(studentCount);
};


useEffect(()=>{
  fetchDefaultYear();
}, [udiseNumber])

useEffect(() => {
  let active = true;

  const loadTodayAttendance = async () => {
    setAttendanceLoading(true);
    try {
      const allStudents = await fetchStudentsByClassDivision();
      const activeStudents = currentDefaultYear
        ? allStudents.filter((studentRecord) => studentRecord.educationalYear === currentDefaultYear)
        : allStudents;
      if (!active) return;

      if (activeStudents.length === 0) {
        setTodayAttendance(0);
        return;
      }

      const now = new Date();
      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');
      const attendance = await fetchAttendanceForDate(activeStudents, today);
      if (!active) return;

      const presentWeight = attendance.reduce(
        (total, entry) => total + (entry.exists ? getAttendanceWeight(entry.status) : 0),
        0
      );
      setTodayAttendance(Math.round((presentWeight / activeStudents.length) * 100));
    } catch (error) {
      console.error('Error loading today attendance:', error);
      if (active) setTodayAttendance(null);
    } finally {
      if (active) setAttendanceLoading(false);
    }
  };

  loadTodayAttendance();
  return () => {
    active = false;
  };
}, [currentDefaultYear]);

useEffect(() => {
  let active = true;

  const loadPendingHomeworks = async () => {
    setHomeworkLoading(true);
    try {
      const homeworks = await loadHomeworks(udiseNumber);
      if (active) {
        setPendingHomeworkCount(
          homeworks.filter((homework) => homework.status !== 'draft').length
        );
      }
    } catch (error) {
      console.error('Error loading pending homework count:', error);
      if (active) setPendingHomeworkCount(null);
    } finally {
      if (active) setHomeworkLoading(false);
    }
  };

  loadPendingHomeworks();
  return () => {
    active = false;
  };
}, [udiseNumber]);


// Function to fetch to?day's fee from Firebase for multiple serial numbers and their invoice numbers

  return (
    <motion.div
      initial={{ opacity: 0, y: 100 }} // Start slightly transparent and moved down
      animate={{ opacity: 1, y: 0 }} // Fade in and move up
      transition={{ duration: 0.5 }} // Animation duration
    >
    <Container fluid className="p-4">
      <Row className="home-summary-cards mb-4">
        <Col xs={6} md={6} xl={3}>
          <Card className="home-summary-card home-summary-card--students">
            <Card.Body>
              <div className="home-summary-card-top">
                <FaUsers aria-hidden="true" />
                <strong>
                  {loading ? <Spinner animation="border" size="sm" variant="primary" role="status" aria-label="Loading students" /> : totalStudents.toLocaleString()}
                </strong>
              </div>
              <div className="home-summary-card-labels">
                <h3>Total Students</h3>
                <span>एकूण विद्यार्थी</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={6} xl={3}>
          <Card className="home-summary-card home-summary-card--teachers">
            <Card.Body>
              <div className="home-summary-card-top">
                <FaGraduationCap aria-hidden="true" />
                <strong>
                  {loading ? <Spinner animation="border" size="sm" variant="primary" role="status" aria-label="Loading teachers" /> : totalTeachers.toLocaleString()}
                </strong>
              </div>
              <div className="home-summary-card-labels">
                <h3>Total Teachers</h3>
                <span>एकूण शिक्षक</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={6} xl={3}>
          <Card className="home-summary-card home-summary-card--attendance">
            <Card.Body>
              <div className="home-summary-card-top">
                <FaClipboardCheck aria-hidden="true" />
                <strong>
                  {attendanceLoading ? (
                    <Spinner animation="border" size="sm" variant="primary" role="status" aria-label="Loading attendance" />
                  ) : todayAttendance === null ? (
                    '—'
                  ) : (
                    `${todayAttendance}%`
                  )}
                </strong>
              </div>
              <div className="home-summary-card-labels">
                <h3>Today's Attendance</h3>
                <span>आजची उपस्थिती</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={6} xl={3}>
          <Card className="home-summary-card home-summary-card--homework">
            <Card.Body>
              <div className="home-summary-card-top">
                <FaBookOpen aria-hidden="true" />
                <strong>
                  {homeworkLoading ? (
                    <Spinner animation="border" size="sm" variant="primary" role="status" aria-label="Loading homework" />
                  ) : pendingHomeworkCount === null ? (
                    '—'
                  ) : (
                    pendingHomeworkCount.toLocaleString()
                  )}
                </strong>
              </div>
              <div className="home-summary-card-labels">
                <h3>Pending Homework</h3>
                <span>बाकी असलेले Homework</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <div className="home-dashboard-panels">
        <section className="home-dashboard-panel" aria-labelledby="upcoming-activities-title">
          <div className="home-dashboard-panel-heading">
            <h2 id="upcoming-activities-title">
              {language === "English" ? "Upcoming Activities" : "आगामी उपक्रम"}
            </h2>
            <Link className="home-view-all" to="/academic-events">
              {language === "English" ? "View All" : "सर्व पहा"}
              <FaArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="home-activities-list">
            {upcomingActivities.map((activity) => {
              const ActivityIcon = activity.icon;
              return (
                <div className="home-activity-item" key={activity.name}>
                  <span className="home-activity-icon" aria-hidden="true">
                    <ActivityIcon />
                  </span>
                  <div className="home-activity-details">
                    <strong>
                      {language === "English" ? activity.name : activity.marathiName}
                    </strong>
                    <div className="home-activity-meta">
                      <span>
                        <FaCalendarCheck aria-hidden="true" />
                        {formatActivityDate(activity.daysAhead)}
                      </span>
                      <span className="home-activity-category">
                        {language === "English" ? activity.category : activity.marathiCategory}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="home-dashboard-panel" aria-labelledby="quick-actions-title">
          <div className="home-dashboard-panel-heading">
            <h2 id="quick-actions-title">
              {language === "English" ? "Quick Actions" : "जलद कृती"}
            </h2>
          </div>
          <div className="home-quick-actions-grid">
            {quickActions.map((action) => {
              const ActionIcon = action.icon;
              const actionContent = (
                <>
                  <ActionIcon aria-hidden="true" />
                  <span>{language === "English" ? action.label : action.marathiLabel}</span>
                </>
              );

              return action.action === 'add-notice' ? (
                <button
                  className="home-quick-action"
                  key={action.label}
                  type="button"
                  onClick={openNoticeForm}
                >
                  {actionContent}
                </button>
              ) : (
                <Link
                  className="home-quick-action"
                  key={action.label}
                  to={action.path}
                >
                  {actionContent}
                </Link>
              );
            })}
          </div>
        </section>
      </div>

       {/* Modal Form to Add Notice */}
       <Modal show={showForm} onHide={() => setShowForm(false)} centered style={{borderRadius:'8px'}}>
  <Modal.Header closeButton style={{ backgroundColor: '#4CAF50', color: 'white' , borderRadius:'10px 10px 0 0'}}>
    <Modal.Title>{language === "english" ? "Add Notice" : "सूचना जोडा"}</Modal.Title>
  </Modal.Header>
  <Modal.Body style={{ backgroundColor: '#f0f8ff', borderRadius:' 0 0 10px 10px' }}>
    <Form onSubmit={handleSubmit}>
      <Form.Group controlId="formDate">
        <Form.Label style={{ color: '#4CAF50', fontWeight: 'bold' }}>
          {language === "english" ? "Select Date" : "तारीख निवडा"}
        </Form.Label>
        <Form.Control
          type="date"
          value={selectedDate ? selectedDate.toISOString().split('T')[0] : ''}
          onChange={(e) => setSelectedDate(new Date(e.target.value))}
          style={{ borderColor: '#4CAF50', borderRadius: '5px' }}
        />
      </Form.Group>
      <Form.Group controlId="formTarget" className="mt-3">
        <Form.Label style={{ color: '#4CAF50', fontWeight: 'bold' }}>
          {language === "english" ? "Notice Type" : "सूचनेचा प्रकार"}
        </Form.Label>
        <Form.Control
          as="select"
          value={noticeTarget}
          onChange={(e) => setNoticeTarget(e.target.value)}
          style={{ borderColor: '#4CAF50', borderRadius: '5px' }}
        >
          <option value="teacher">{language === "english" ? "Teacher Notice" : "शिक्षकांची सूचना"}</option>
          {!isAdmin && <option value="student">{language === "english" ? "Student Notice" : "विद्यार्थ्यांची सूचना"}</option>}
          <option value="combine">{language === "english" ? "Combine Notice" : "एकत्रित सूचना"}</option>
        </Form.Control>
      </Form.Group>
      <Form.Group controlId="formTitle" className="mt-3">
        <Form.Label style={{ color: '#4CAF50', fontWeight: 'bold' }}>
          {language === "english" ? "Title" : "शीर्षक"}
        </Form.Label>
        <Form.Control
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ borderColor: '#4CAF50', borderRadius: '5px' }}
        />
      </Form.Group>
      <Form.Group controlId="formMessage" className="mt-3">
        <Form.Label style={{ color: '#4CAF50', fontWeight: 'bold' }}>
          {language === "english" ? "Notice" : "सूचना"}
        </Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          style={{ borderColor: '#4CAF50', borderRadius: '5px' }}
        />
      </Form.Group>
      <Button 
        variant="primary" 
        type="submit" 
        className="mt-3"
        style={{ backgroundColor: '#4CAF50', borderColor: '#4CAF50', borderRadius: '5px', fontWeight: 'bold' }}
      >
        {language === "english" ? "Save" : "सेव करा"}
      </Button>
    </Form>
  </Modal.Body>
</Modal>
    </Container>
<style jsx>{`

.modal-content{
border-radius:10px;
}
`}</style>
    </motion.div>
  );
};

export default SchoolDataCard;
