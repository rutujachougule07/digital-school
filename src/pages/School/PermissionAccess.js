import React, { useState, useEffect } from "react";
import AlertMessage from '../../AlertMessage';
import "./PermissionAccess.css";

// Dynamically import routes
const categories = {
  Student: [
    "/student-register",
    "/student-cumulative-record",
    "/hpc-dashboard",
    "/homework",
    "/rollNo",
    "/all-student-report",
    "/leaving-certificate",
    "/bonafide",
    "/caste-report",
    "/minority-report",
    "/agewisereport",
    "/IdCard",
    "/generalregister",
    "/stdpersonaldata",
    "/importexport",
    "/shifaras-form",
    "/form-15a",
    "/promote",
  ],

  Result: [
    "/GunaNeendani",
    "/progresssheet",
    "/subjectwise",
    "/collectout",
    "/gradewise",
    "/dailyregister",
    "/boardresult",
    "/Icse",
  ],
  Exam: ["/aptitude-test", "/aptitude-test-report"],
  "ICSE Result": [
    "/IcseMarkRegisteration",
    "/IcseResult",
    "/IcseSubjectWise",
    "/IcseGradeWise",
  ],


  "CBSE Result": [
    "/cbsemarkentery",
    "/cbseresult",
    "/cbsehsresult",
    "/preprimary",
    "/cbsesubjectcwise",
  ],

  "Mid day Meal": [
    "/dainandin",
    "/sadhyachasatha",
    "/aavaksatha",
    "/menu",
    "/magani",
    "/praman",
    "/eggandbananaReport",
    "/chavreport",
    "/BMIReport",
    "/certificate",
  ],
  Attendance: ["/PresentySheet", "/PresentyReport"],
  Account: ["/kird"],
  Fee: ["/atm1"],
  "School Details": ["/school-data"],
  // Permission: ["/permissionAccess"],

  Staff: ["/addteacher", "/dailyreport", "/TIdCard", "/teacher-service-book", "/teaching-diary"],

  //  Staff: ["/addteacher", "/attendance-staff-report","/date-of-join-report","/bank-details","/dailyreport","/EditAttendance/:some","/female-staff-report","/male-staff-report","/profile","/salary-details","/shift-time","/teacherinfo","/teacher-info-report","/total-staff-report","/user-permission","/view-attendance/:employeeName","/TIdCard"],

  "Time Table": [
    "/addSubject",
    "/addteacher",
    "/principleform",
    "/teachertimetable",
    "/timetableform",
    "/timetableform1",
    "/weekdayform",
  ],

  "Inventory": [
    "/instock",
    "/outstock",
    "/balancestock",
  ],
};

const pagesList = [
  { id: "/home", label: "Home" },
  { id: "/school-data", label: "School Data" },
  { id: "/student-register", label: "New Students" },
  { id: "/student-cumulative-record", label: "Student Cumulative Record" },
  { id: "/homework", label: "Homework" },
  { id: "/all-student-report", label: "Student Report" },
  { id: "/caste-report", label: "Caste Report" },
  { id: "/minority-report", label: "Minority Report" },
  { id: "/agewisereport", label: "Age Report" },
  { id: "/leaving-certificate", label: "Leaving Certificate" },
  { id: "/importexport", label: "Import/Export" },
  { id: "/bonafide", label: "Bonafide" },
  { id: "/IdCard", label: "ID Card" },
  { id: "/generalregister", label: "General Register" },
  { id: "/stdpersonaldata", label: "Student Personal Data" },
  { id: "/shifaras-form", label: "Shifaras Form" },
  { id: "/form-15a", label: "Form 15A" },
  { id: "/promote", label: "Promote Students" },
  { id: "/hpc-dashboard", label: "HPC Card" },
  { id: "/kird", label: "Account" },
  { id: "/GunaNeendani", label: "Guna Nondani" },
  { id: "/progresssheet", label: "Progress Sheet" },
  { id: "/subjectwise", label: "Subject Wise Report" },
  { id: "/collectout", label: "Collectout" },
  { id: "/gradewise", label: "Grade Wise" },
  { id: "/dailyregister", label: "Daily Register" },
  { id: "/failed", label: "Failed Report" },
  { id: "/boardresult", label: "Board Result" },
  { id: "/aptitude-test", label: "Aptitude Test" },
  { id: "/aptitude-test-report", label: "Aptitude Test Report" },
  { id: "/rollNo", label: "Roll Number" },
  { id: "/Icse", label: "ICSE" },

  { id: "/IcseMarkRegisteration", label: "ICSE Mark Registration" },
  { id: "/IcseResult", label: "ICSE Result" },
  { id: "/IcseSubjectWise", label: "ICSE SubjectWise Result" },
  { id: "/IcseGradeWise", label: "ICSE Grade Wise Result" },


  { id: "/addteacher", label: "Add New Staff" },
  { id: "/teacher-service-book", label: "Teacher Service Book" },
  { id: "/teaching-diary", label: "Teaching Diary" },
  { id: "/dailyreport", label: "Staff Payroll" },
  { id: "/TIdCard", label: "ID Cards" },

  { id: "/addSubject", label: "Add Subject" },
  { id: "/addteacher", label: "Add Teachers" },
  { id: "/principleform", label: "All Timetable" },
  { id: "/teachertimetable", label: "Teacher Timetable" },
  { id: "/timetableform", label: "Assign Class-Subject" },
  { id: "/timetableform1", label: "Class Timetable" },
  { id: "/weekdayform", label: "Assign Period" },

  { id: "/instock", label: "Stock Inword" },
  { id: "/outstock", label: "Stock Outword" },
  { id: "/balancestock", label: "Current Stock" },


  { id: "/PresentySheet", label: "Presenty Sheet" },
  { id: "/PresentyReport", label: "Presenty Report" },
  { id: "/sadhyachasatha", label: "Current Stock" },
  { id: "/aavaksatha", label: "Incoming Stock" },
  { id: "/magani", label: "Demand" },
  { id: "/praman", label: "Quantity" },
  { id: "/menu", label: "Menu" },
  { id: "/dainandin", label: "Daily Register" },
  { id: "/dainandinNondreport", label: "Dainandin Report" },
  { id: "/tandalachinondavahi", label: "Tandalachi Nondvahi" },
  { id: "/chavreport", label: "Taste Report" },
  { id: "/BMIReport", label: "BMI Report" },
  { id: "/certificate", label: "Certificate" },
  { id: "/eggandbananaReport", label: "Egg and Banana Report" },
  { id: "/receipt", label: "Receipt" },
  { id: "/atm1", label: "Std Fee" },
  { id: "/paymentint", label: "Payment Integration" },
  { id: "/pavati", label: "Pavati" },
  { id: "/pavatino", label: "Pavati No." },
  { id: "/pavatino1", label: "Pavati No. 1" },
  { id: "/driver", label: "Driver" },
  { id: "/year", label: "Year Pavati" },
  { id: "/update", label: "Updated Report" },
  { id: "/feepavati", label: "Fee Pavati" },
  { id: "/feepavati2", label: "Fee Pavati 2" },
  { id: "/rootpavati", label: "Root Pavati" },
  { id: "/driverpavati", label: "Driver Pavati" },
  { id: "/teacher-LogIn", label: "Teacher Login" },
  { id: "/defaultsetting", label: "Default Settings" },
  { id: "/demo", label: "Demo" },
  { id: "/downloadexe-landingpage", label: "Download EXE Landing Page" },
  { id: "/eguruji-landingpage", label: "eGuruji Landing Page" },


  { id: "/cbsemarkentery", label: "Marks Entry" },
  { id: "/cbseresult", label: "Primary Result" },
  { id: "/cbsehsresult", label: "HSC Result" },
  { id: "/preprimary", label: "Pre-Prmary" },
  { id: "/cbsesubjectcwise", label: "Subject Wise" },





];

const categoryLabelsMr = {
  Student: "विद्यार्थी",
  Result: "निकाल",
  Exam: "परीक्षा",
  "ICSE Result": "ICSE निकाल",
  "CBSE Result": "CBSE निकाल",
  "Mid day Meal": "मध्यान्ह भोजन",
  Attendance: "हजेरी",
  Account: "खाते",
  Fee: "शुल्क",
  "School Details": "शाळेची माहिती",
  Staff: "कर्मचारी",
  "Time Table": "वेळापत्रक",
  Inventory: "इन्व्हेंटरी",
};

const pageLabelsMr = {
  "/home": "मुख्यपृष्ठ",
  "/school-data": "शाळेची माहिती",
  "/student-register": "नवीन विद्यार्थी",
  "/student-cumulative-record": "विद्यार्थी संचयी नोंद",
  "/hpc-dashboard": "HPC कार्ड",
  "/homework": "गृहपाठ",
  "/rollNo": "रोल नंबर",
  "/all-student-report": "विद्यार्थी अहवाल",
  "/caste-report": "जात अहवाल",
  "/minority-report": "अल्पसंख्याक अहवाल",
  "/agewisereport": "वय अहवाल",
  "/leaving-certificate": "शाळा सोडल्याचा दाखला",
  "/importexport": "आयात/निर्यात",
  "/bonafide": "बोनाफाईड",
  "/IdCard": "ओळखपत्र",
  "/generalregister": "जनरल रजिस्टर",
  "/stdpersonaldata": "विद्यार्थी वैयक्तिक माहिती",
  "/shifaras-form": "शिफारस फॉर्म",
  "/form-15a": "फॉर्म 15A",
  "/promote": "विद्यार्थ्यांना पुढील वर्गात पाठवा",
  "/GunaNeendani": "गुण नोंदणी",
  "/progresssheet": "प्रगती पत्रक",
  "/subjectwise": "विषयनिहाय अहवाल",
  "/collectout": "संकलित अहवाल",
  "/gradewise": "श्रेणीनिहाय",
  "/dailyregister": "दैनंदिन नोंदवही",
  "/failed": "अनुत्तीर्ण अहवाल",
  "/boardresult": "बोर्ड निकाल",
  "/aptitude-test": "क्षमता चाचणी",
  "/aptitude-test-report": "क्षमता चाचणी अहवाल",
  "/Icse": "ICSE",
  "/IcseMarkRegisteration": "ICSE गुण नोंदणी",
  "/IcseResult": "ICSE निकाल",
  "/IcseSubjectWise": "ICSE विषयनिहाय निकाल",
  "/IcseGradeWise": "ICSE श्रेणीनिहाय निकाल",
  "/cbsemarkentery": "CBSE गुण नोंदणी",
  "/cbseresult": "प्राथमिक निकाल",
  "/cbsehsresult": "माध्यमिक निकाल",
  "/preprimary": "पूर्व-प्राथमिक निकाल",
  "/cbsesubjectcwise": "CBSE विषयनिहाय निकाल",
  "/PresentySheet": "हजेरी पत्रक",
  "/PresentyReport": "हजेरी अहवाल",
  "/kird": "खाते",
  "/atm1": "विद्यार्थी शुल्क",
  "/addteacher": "नवीन कर्मचारी",
  "/dailyreport": "कर्मचारी वेतन",
  "/TIdCard": "ओळखपत्र",
  "/teacher-service-book": "शिक्षक सेवा पुस्तिका",
  "/teaching-diary": "अध्यापन दैनंदिनी",
  "/addSubject": "विषय जोडा",
  "/principleform": "सर्व वेळापत्रके",
  "/teachertimetable": "शिक्षकांचे वेळापत्रक",
  "/timetableform": "वर्ग-विषय नियुक्त करा",
  "/timetableform1": "वर्गाचे वेळापत्रक",
  "/weekdayform": "तास नियुक्त करा",
  "/instock": "आवक साठा",
  "/outstock": "जावक साठा",
  "/balancestock": "सध्याचा साठा",
  "/dainandin": "दैनंदिन नोंद",
  "/sadhyachasatha": "सध्याचा साठा",
  "/aavaksatha": "आवक साठा",
  "/menu": "मेनू",
  "/magani": "मागणी",
  "/praman": "प्रमाण",
  "/eggandbananaReport": "अंडी आणि केळी अहवाल",
  "/chavreport": "चव अहवाल",
  "/BMIReport": "BMI अहवाल",
  "/certificate": "प्रमाणपत्र",
};

const roleLabelsMr = {
  teacher: "शिक्षक",
  admin: "प्रशासक",
  staff: "कर्मचारी",
};


function PermissionAccess() {
  const [name, setName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("teacher");
  const [assignedClass, setAssignedClass] = useState({});
  const [assignYear, setAssignYear] = useState("2026-2027");
  const [assignClass, setAssignClass] = useState("Class I");
  const [assignDivision, setAssignDivision] = useState("A");
  const [assignSubject, setAssignSubject] = useState("");
  const [availableClasses, setAvailableClasses] = useState([
    "Class I", "Class II", "Class III", "Class IV", "Class V",
    "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    "Class XI", "Class XII"
  ]);
  const [availableDivisions, setAvailableDivisions] = useState(["A", "B", "C", "D", "E"]);
  const [selectedPages, setSelectedPages] = useState([]);
  const udiseNumber = localStorage.getItem("udiseNumber");
  const [showPassword, setShowPassword] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState(
    Object.keys(categories).reduce((acc, category) => {
      acc[category] = false; // Initialize all menus as closed
      return acc;
    }, {})
  );
  const [selectAll, setSelectAll] = useState({});
  const [adminMessage, setAdminMessage] = useState("");

  const adminStatus = "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764"; // Admin status
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const [createdUsers, setCreatedUsers] = useState([]);
  const [editable, setEditable] = useState(false);

  useEffect(() => {
    const classDivStr = localStorage.getItem("classDiv");
    if (classDivStr) {
      try {
        const parsed = JSON.parse(classDivStr);
        const clList = Object.keys(parsed);
        if (clList.length > 0) {
          setAvailableClasses(clList);
          setAssignClass(clList[0]);
        }
      } catch (e) {
        console.error("Error parsing classDiv:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (!assignClass) return;
    const classDivStr = localStorage.getItem("classDiv");
    let divs = [];
    if (classDivStr) {
      try {
        const parsed = JSON.parse(classDivStr);
        if (parsed[assignClass] && typeof parsed[assignClass] === "object") {
          divs = Object.keys(parsed[assignClass]);
        }
      } catch (e) { }
    }
    if (divs.length === 0) {
      divs = ["A", "B", "C", "D", "E"];
    }
    setAvailableDivisions(divs);
    setAssignDivision(divs[0] || "A");
  }, [assignClass]);

  useEffect(() => {
    if (alertMessage) {
      setShowAlert(true);
      const timeoutId = setTimeout(() => {
        setShowAlert(false);
        setAlertMessage("");
      }, 3000);
      return () => clearTimeout(timeoutId);
    }
  }, [alertMessage]);

  const language =
    localStorage.getItem("language") === "Marathi" ? "Marathi" : "English"
  const isEnglish = language === "English";

  const getCategoryLabel = (category) =>
    isEnglish ? category : categoryLabelsMr[category] || category;

  const getPageLabel = (pageId, fallback) =>
    isEnglish ? fallback : pageLabelsMr[pageId] || fallback;

  // Fetch teacher details when mobileNo changes
  useEffect(() => {
    if (mobileNo.length === 10) {
      fetch(`${process.env.REACT_APP_FIREBASE_DATABASE_URL}/user/${mobileNo}.json`)
        .then((response) => response.json())
        .then((data) => {
          if (data) {
            // Check if the udiseNumber in the fetched data matches the localStorage udiseNumber
            if (data.udiseNumber === udiseNumber) {
              // Check if the status matches the admin's status
              if (data.status === adminStatus) {
                setAdminMessage("You are Admin and you have full access.");
                // Clear any other data since it's admin
                setName("");
                setPassword("");
                setSelectedPages([]);
                setEditable(false);
                setRole("teacher");
                setAssignedClass({});
              } else {
                setName(data.name || "");
                setPassword(data.password || "");
                setSelectedPages(data.selectedPages || []);
                setEditable(data.editable || false);
                setRole(data.role || "teacher");
                setAssignedClass(data.assignedclass || {});
                setAdminMessage(""); // Reset admin message if it's not an admin
              }
            } else {
              // Clear fields if udiseNumber does not match
              setName("");
              setPassword("");
              setSelectedPages([]);
              setEditable(false);
              setRole("teacher");
              setAssignedClass({});
              setAdminMessage(""); // Reset admin message if udiseNumber does not match
              setAlertMessage("The mobile number does not belong to this school.");
            }
          } else {
            // Clear fields if no data found
            setName("");
            setPassword("");
            setSelectedPages([]);
            setEditable(false);
            setRole("teacher");
            setAssignedClass({});
            setAdminMessage(""); // Reset admin message if no data
          }
        })
        .catch((error) => {
          console.error("Error fetching teacher data:", error);
        });
    }
  }, [mobileNo, udiseNumber]);

  const handleMobileNoChange = (e) => {
    const input = e.target.value;
    // Allow only numeric input and limit length to 10
    if (/^\d*$/.test(input) && input.length <= 10) {
      setMobileNo(input);
    }
  };

  const handleAddAssignedClass = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!assignYear || !assignClass || !assignDivision || !assignSubject.trim()) {
      alert(language === "English" ? "Please fill Year, Class, Division, and Subject." : "कृपया वर्ष, वर्ग, तुकडी आणि विषय भरा.");
      return;
    }

    setAssignedClass((prev) => {
      const updated = JSON.parse(JSON.stringify(prev || {}));
      if (!updated[assignYear]) updated[assignYear] = {};
      if (!updated[assignYear][assignClass]) updated[assignYear][assignClass] = {};
      if (!updated[assignYear][assignClass].division) updated[assignYear][assignClass].division = {};
      if (!updated[assignYear][assignClass].division[assignDivision]) {
        updated[assignYear][assignClass].division[assignDivision] = {};
      }

      const existingKeys = Object.keys(updated[assignYear][assignClass].division[assignDivision]);
      const nextIndex = existingKeys.length > 0
        ? Math.max(...existingKeys.map((k) => parseInt(k, 10) || 0)) + 1
        : 1;

      updated[assignYear][assignClass].division[assignDivision][String(nextIndex)] = assignSubject.trim();
      return updated;
    });

    setAssignSubject("");
  };

  const handleRemoveAssignedSubject = (year, cls, div, key) => {
    setAssignedClass((prev) => {
      const updated = JSON.parse(JSON.stringify(prev || {}));
      if (updated[year]?.[cls]?.division?.[div]) {
        delete updated[year][cls].division[div][key];
        if (Object.keys(updated[year][cls].division[div]).length === 0) {
          delete updated[year][cls].division[div];
        }
        if (Object.keys(updated[year][cls].division).length === 0) {
          delete updated[year][cls];
        }
        if (Object.keys(updated[year]).length === 0) {
          delete updated[year];
        }
      }
      return updated;
    });
  };

  const handleEditUser = (user) => {
    setMobileNo(user.mobileNo || "");
    setName(user.name || "");
    setPassword(user.password || "");
    setSelectedPages(user.selectedPages || []);
    setEditable(user.editable || false);
    setRole(user.role || "teacher");
    setAssignedClass(user.assignedclass || {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mobileNo.length !== 10) {
      setAlertMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    let schoolName = "";

    try {
      const schoolResponse = await fetch(
        `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/schoolData.json`
      );

      if (schoolResponse.ok) {
        const schoolData = await schoolResponse.json();
        if (schoolData) {
          schoolName = schoolData.schoolName || "";
        }
      }
    } catch (error) {
      console.error("Error fetching school data:", error);
    }

    const data = {
      assignedclass: assignedClass || {},
      editable: Boolean(editable),
      mobileNo: String(mobileNo),
      name: String(name),
      password: String(password),
      role: role || "teacher",
      schoolName: schoolName || localStorage.getItem("schoolName") || "",
      selectedPages: selectedPages || [],
      status: "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654",
      udiseNumber: String(udiseNumber),
    };

    try {
      const response = await fetch(
        `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/user/${mobileNo}.json`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        }
      );

      if (response.ok) {
        setAlertMessage(language === "English" ? "Permission access and user data saved successfully!" : "वापरकर्ता डेटा यशस्वीरित्या जतन केला गेला!");
        setName("");
        setMobileNo("");
        setPassword("");
        setSelectedPages([]);
        setEditable(false);
        setRole("teacher");
        setAssignedClass({});
        fetchUsers();
      } else {
        setAlertMessage("Failed to save permission access. Please try again.");
      }
    } catch (error) {
      console.error("Error saving permission access:", error);
      setAlertMessage("An error occurred while saving. Please try again.");
    }
  };



  const handleSelectAll = (category) => {
    const isAllSelected = !selectAll[category];
    setSelectAll((prev) => ({
      ...prev,
      [category]: isAllSelected,
    }));

    const pageIds = categories[category];
    setSelectedPages((prev) => {
      const updatedSelectedPages = isAllSelected ? [...new Set([...prev, ...pageIds])] : prev.filter(id => !pageIds.includes(id));
      return updatedSelectedPages;
    });
  };

  const handleMenuToggle = (category) => {
    setExpandedMenus((prev) => {
      // Create a new object with all menus closed
      const newExpandedMenus = Object.keys(prev).reduce((acc, key) => {
        acc[key] = false; // Close all menus
        return acc;
      }, {});

      // Toggle the clicked menu
      newExpandedMenus[category] = !prev[category];

      return newExpandedMenus;
    });
  };

  const handleDeleteUser = async (mobileNoToDelete) => {
    const confirmDelete = window.confirm(
      language === "English"
        ? "Are you sure you want to delete this user?"
        : "तुम्हाला हा वापरकर्ता हटवायचा आहे का?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/user/${mobileNoToDelete}.json`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        setAlertMessage("User deleted successfully.");
        // Refresh the user list
        setCreatedUsers((prevUsers) =>
          prevUsers.filter((user) => user.mobileNo !== mobileNoToDelete)
        );
      } else {
        setAlertMessage("Failed to delete user.");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      setAlertMessage("An error occurred while deleting user.");
    }
  };



  const fetchUsers = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_FIREBASE_DATABASE_URL}/user.json`);
      const data = await response.json();

      if (data) {
        const filtered = Object.entries(data)
          .map(([key, value]) => ({ mobileNo: key, ...value }))
          .filter(
            (user) =>
              user.udiseNumber === udiseNumber &&
              user.status !== adminStatus // Exclude the admin
          );

        setCreatedUsers(filtered);
      }
    } catch (error) {
      console.error("Error fetching created users:", error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [udiseNumber]);


  const handleCheckboxChange = (pageId) => {
    setSelectedPages((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId]
    );
  };
  return (
    <main className="main-content-of-page permission-access-page">
      <AlertMessage message={alertMessage} show={showAlert} />
      <div className="permission-access-shell">
        <header className="permission-access-header">
          <div>
            <p className="permission-access-eyebrow">
              {isEnglish ? "USER ACCESS" : "वापरकर्ता प्रवेश"}
            </p>
            <h1>
              {isEnglish ? "Create Teacher Login Permission" : "शिक्षक लॉगिन परवानगी"}
            </h1>
            <p className="permission-access-subtitle">
              {isEnglish
                ? "Manage teacher details, assigned classes and page access in one place."
                : "शिक्षकांची माहिती, नियुक्त वर्ग आणि पृष्ठ परवानग्या एकाच ठिकाणी व्यवस्थापित करा."}
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="permission-access-form">
          {adminMessage && <div className="permission-admin-message">{adminMessage}</div>}
          <div className="permission-form-grid">
            <section className="permission-panel permission-details-panel">
              <div className="permission-panel-heading">
                <span className="permission-panel-icon" aria-hidden="true">01</span>
                <div>
                  <h2>{isEnglish ? "Teacher Details" : "शिक्षकांची माहिती"}</h2>
                  <p>{isEnglish ? "Create or update the login account." : "लॉगिन खाते तयार करा किंवा अद्ययावत करा."}</p>
                </div>
              </div>
              <div className="permission-user-fields">
        <div className="input-group permission-field">
          <label htmlFor="mobileNo" className="input-label">{language === "English" ? "Mobile Number" : "मोबाईल नंबर"}</label>
          <input
            type="text"
            id="mobileNo"
            value={mobileNo}
            onChange={handleMobileNoChange}
            placeholder={language === "English" ? "Enter teacher's mobile number" : "शिक्षकाचा मोबाईल नंबर टाका"}
            maxLength={10}
            style={inputStyle}
          />
        </div>


        {/* Name Input */}
        <div className="input-group permission-field">
          <label htmlFor="name" className="input-label">{language === "English" ? "Name of Teacher" : "शिक्षकाचे नाव"}</label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={language === "English" ? "Enter teacher's username" : "शिक्षकाचे नाव प्रविष्ट करा"}
            style={inputStyle}
          />
        </div>



        {/* Password Input */}
        <div className="input-group permission-field permission-password-field">
          <label htmlFor="password" className="input-label">{language === "English" ? "Create Password" : "पासवर्ड"}</label>
          <input
            type={showPassword ? "text" : "password"}
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={language === "English" ? "Enter password" : "पासवर्ड टाका"}
            style={inputStyle}
          />


          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="permission-password-toggle"
          >
            {showPassword ? "🔑" : "👁️"}
          </button>
        </div>

        {/* Editable Checkbox */}
        <div className="permission-editable-option">
          <input
            type="checkbox"
            id="editable"
            checked={editable}
            onChange={(e) => setEditable(e.target.checked)}
          />
          <label htmlFor="editable">
            {language === "English" ? "Editable Permission (Allow editing student info on certificates)" : "संपादन परवानगी (प्रमाणपत्रांवर विद्यार्थ्यांची माहिती संपादित करण्याची परवानगी द्या)"}
          </label>
        </div>

        {/* User Role Selection */}
        <div className="input-group permission-field">
          <label htmlFor="userRole" className="input-label">
            {language === "English" ? "User Role" : "वापरकर्ता भूमिका"}
          </label>
          <select
            id="userRole"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={inputStyle}
          >
            <option value="teacher">{isEnglish ? "Teacher" : "शिक्षक"}</option>
            <option value="admin">{isEnglish ? "Admin" : "प्रशासक"}</option>
            <option value="staff">{isEnglish ? "Staff" : "कर्मचारी"}</option>
          </select>
        </div>
              </div>
            </section>

        {/* Assigned Classes & Subjects Section */}
        <section className="permission-panel permission-assignment-panel">
          <div className="permission-panel-heading">
            <span className="permission-panel-icon" aria-hidden="true">02</span>
            <div>
              <h2>{isEnglish ? "Class & Subject Assignment" : "वर्ग आणि विषय नियुक्ती"}</h2>
              <p>{isEnglish ? "Choose the teacher's academic assignment." : "शिक्षकाची शैक्षणिक नियुक्ती निवडा."}</p>
            </div>
          </div>
          <p className="permission-assignment-description">
            {language === "English"
              ? "Assign academic year, class, division, and subjects to this teacher (saved under 'assignedclass' in Firebase)."
              : "या शिक्षकाला शैक्षणिक वर्ष, वर्ग, तुकडी आणि विषय नियुक्त करा (Firebase मध्ये 'assignedclass' खाली जतन केले जाईल)."}
          </p>

          <div className="permission-assignment-fields">
            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", display: "block", marginBottom: "3px" }}>
                {language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}
              </label>
              <select
                value={assignYear}
                onChange={(e) => setAssignYear(e.target.value)}
                style={{ ...inputStyle, fontSize: "13px", padding: "6px" }}
              >
                <option value="2024-2025">2024-2025</option>
                <option value="2025-2026">2025-2026</option>
                <option value="2026-2027">2026-2027</option>
                <option value="2027-2028">2027-2028</option>
                <option value="2028-2029">2028-2029</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", display: "block", marginBottom: "3px" }}>
                {language === "English" ? "Class" : "वर्ग"}
              </label>
              <select
                value={assignClass}
                onChange={(e) => setAssignClass(e.target.value)}
                style={{ ...inputStyle, fontSize: "13px", padding: "6px" }}
              >
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", display: "block", marginBottom: "3px" }}>
                {language === "English" ? "Division" : "तुकडी"}
              </label>
              <select
                value={assignDivision}
                onChange={(e) => setAssignDivision(e.target.value)}
                style={{ ...inputStyle, fontSize: "13px", padding: "6px" }}
              >
                {availableDivisions.map((div) => (
                  <option key={div} value={div}>{div}</option>
                ))}
              </select>
            </div>

            <div className="permission-subject-field">
              <label style={{ fontSize: "12px", fontWeight: "600", display: "block", marginBottom: "3px" }}>
                {language === "English" ? "Subjects (e.g. English,Mathematics,Computer/IT)" : "विषय (उदा. English,Mathematics,Computer/IT)"}
              </label>
              <input
                type="text"
                value={assignSubject}
                onChange={(e) => setAssignSubject(e.target.value)}
                placeholder="English,Mathematics,Computer/IT"
                style={{ ...inputStyle, fontSize: "13px", padding: "6px" }}
              />
            </div>

            <div>
              <button
                type="button"
                onClick={handleAddAssignedClass}
                className="permission-add-subject"
              >
                + {language === "English" ? "Add Subject" : "विषय जोडा"}
              </button>
            </div>
          </div>
        </section>
          </div>

        {/* Menu Selection */}
        <section className="permission-panel permission-menu-panel">
          <div className="permission-panel-heading">
            <span className="permission-panel-icon" aria-hidden="true">03</span>
            <div>
              <h2>{isEnglish ? "Page Permissions" : "पृष्ठ परवानग्या"}</h2>
              <p>{isEnglish ? "Select which parts of the system this user can access." : "या वापरकर्त्याला प्रणालीतील कोणते भाग वापरता येतील ते निवडा."}</p>
            </div>
          </div>
          {Object.keys(categories).map((category) => (
            <div key={category} className="permission-category">
              <div
                onClick={() => handleMenuToggle(category)}
                className="permission-category-toggle"
                role="button"
                tabIndex={0}
                aria-expanded={Boolean(expandedMenus[category])}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleMenuToggle(category);
                  }
                }}
              >
                <span>{getCategoryLabel(category)}</span>
                <span
                  className={`permission-category-chevron${expandedMenus[category] ? " is-expanded" : ""}`}
                  aria-hidden="true"
                >
                  &#9660;
                </span>
              </div>

              {expandedMenus[category] && (
                <div className="permission-category-options">
                  <label className="permission-checkbox-row permission-select-all">
                    <span>{isEnglish ? "Select All" : "सर्व निवडा"}</span>
                    <input
                      type="checkbox"
                      checked={selectAll[category] || false}
                      onChange={() => handleSelectAll(category)}
                    />
                  </label>

                  {categories[category].map((pageId) => {
                    const page = pagesList.find((p) => p.id === pageId);
                    return (
                      <label key={pageId} className="permission-checkbox-row" htmlFor={pageId}>
                        <span>{getPageLabel(pageId, page ? page.label : pageId)}</span>
                        <input
                          type="checkbox"
                          id={pageId}
                          checked={selectedPages.includes(pageId)}
                          onChange={() => handleCheckboxChange(pageId)}
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </section>
        <div className="permission-form-actions">
          <button
            type="submit"
            disabled={adminMessage !== ""}
            className="permission-submit-button"
          >
            {isEnglish ? "Save Permissions" : "परवानग्या जतन करा"}
          </button>

        </div>
        </form>
      {createdUsers.length > 0 && (
        <section className="permission-panel permission-users-panel">
          <div className="permission-panel-heading">
            <span className="permission-panel-icon" aria-hidden="true">04</span>
            <div>
              <h2>{isEnglish ? "Created Users" : "तयार केलेले वापरकर्ते"}</h2>
              <p>{isEnglish ? "Review and manage accounts created for this school." : "या शाळेसाठी तयार केलेली खाती तपासा आणि व्यवस्थापित करा."}</p>
            </div>
          </div>
          <div className="permission-table-wrap">
          <table className="permission-users-table">
            <thead>
              <tr style={{ backgroundColor: "#f0f0f0" }}>
                <th style={thStyle}>{isEnglish ? "Sr. No." : "अ. क्र."}</th>
                <th style={thStyle}>{language === "English" ? "Mobile No" : "मोबाईल नं."}</th>
                <th style={thStyle}>{language === "English" ? "Name" : "नाव"}</th>
                <th style={thStyle}>{language === "English" ? "Role" : "भूमिका"}</th>
                <th style={thStyle}>{language === "English" ? "Assigned Classes" : "नियुक्त वर्ग"}</th>
                <th style={thStyle}>{language === "English" ? "Access Count" : "परवानग्या संख्या"}</th>
                <th style={thStyle}>{language === "English" ? "Actions" : "कृती"}</th>

              </tr>
            </thead>
            <tbody>
              {createdUsers.map((user, index) => {
                const assignedSummaries = [];
                if (user.assignedclass && typeof user.assignedclass === "object") {
                  Object.entries(user.assignedclass).forEach(([year, classes]) => {
                    if (classes && typeof classes === "object") {
                      Object.entries(classes).forEach(([cls, divObj]) => {
                        if (divObj?.division && typeof divObj.division === "object") {
                          Object.keys(divObj.division).forEach((d) => {
                            assignedSummaries.push(`${cls} (${d})`);
                          });
                        }
                      });
                    }
                  });
                }

                return (
                  <tr key={user.mobileNo}>
                    <td style={tdStyle}>{index + 1}</td>
                    <td style={tdStyle}>{user.mobileNo}</td>
                    <td style={tdStyle}>{user.name}</td>
                    <td style={tdStyle}>
                      <span className="permission-user-role">
                        {isEnglish
                          ? user.role || "teacher"
                          : roleLabelsMr[user.role || "teacher"] || user.role}
                      </span>
                    </td>
                    <td style={tdStyle}>{assignedSummaries.length > 0 ? assignedSummaries.join(", ") : "-"}</td>
                    <td style={tdStyle}>{user.selectedPages?.length || 0}</td>
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => handleEditUser(user)}
                        className="permission-table-edit"
                        style={{
                          marginRight: "6px"
                        }}
                      >
                        {language === "English" ? "Edit" : "संपादित करा"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user.mobileNo)}
                        className="permission-table-delete"
                      >
                        {language === "English" ? "Delete" : "हटवा"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </section>
      )}
      </div>
    </main>
  );
}

const thStyle = {
  padding: "10px",
  border: "1px solid #ccc",
  textAlign: "left",
};

const tdStyle = {
  padding: "10px",
  border: "1px solid #ccc",
};


const inputStyle = {
  width: "100%",
  padding: "6px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  fontSize: "16px",
  marginTop: "5px",
  marginBottom: "5px",
};

export default PermissionAccess;
