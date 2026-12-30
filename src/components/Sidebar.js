import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HomeIcon from "@mui/icons-material/Home";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ReceiptIcon from "@mui/icons-material/Receipt";
import GroupIcon from "@mui/icons-material/Group";



import hm from "../assets/images/home.png";
import att from "../assets/images/attendance.png";
import ps from "../assets/images/passkey.png";
import acc from "../assets/images/accounting.png";
import res from "../assets/images/test2.png";
import poshan from "../assets/images/diet.png";
import fe from "../assets/images/receipt.png";
import st from "../assets/images/student.png";
import test from "../assets/images/test.png";
import tt from "../assets/images/timetable.png";
import inv from "../assets/images/inventory.png";
import staff from "../assets/images/staff.png";

import SummarizeIcon from "@mui/icons-material/Summarize";
import AssessmentIcon from "@mui/icons-material/Assessment";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import EventNoteIcon from "@mui/icons-material/EventNote";
import SettingsIcon from "@mui/icons-material/Settings";
import Tooltip from "@mui/material/Tooltip";
import "../components/Sidebar.css";
import ReferalCompo from "../pages/PaymentIntegration/ReferalCompo";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import BadgeIcon from "@mui/icons-material/Badge";
import ImportExportIcon from "@mui/icons-material/ImportExport";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import InventoryIcon from "@mui/icons-material/Inventory";
import MoveToInboxIcon from "@mui/icons-material/MoveToInbox";
import ListAltIcon from "@mui/icons-material/ListAlt";
import ProductionQuantityLimitsIcon from "@mui/icons-material/ProductionQuantityLimits";
import CardMembershipIcon from "@mui/icons-material/CardMembership";
import CategoryIcon from "@mui/icons-material/Category";
import LocalLibraryIcon from "@mui/icons-material/LocalLibrary";
import DashboardIcon from "@mui/icons-material/Dashboard";
import LibraryBooksIcon from "@mui/icons-material/LibraryBooks";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import MoveUpIcon from '@mui/icons-material/MoveUp';
import RiceBowlIcon from '@mui/icons-material/RiceBowl';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import StoreIcon from '@mui/icons-material/Store';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import SmartToyIcon from '@mui/icons-material/SmartToy';

const studentReportPages = [
  "/all-student-report",
  "/leaving-certificate",
  "/bonafide",
  "/nirgam",
  "/outwordReg",
  "/caste-report",
  "/minority-report",
  "/agewisereport",
  "/IdCard",
  "/generalregister",
  "/stdpersonaldata",
  "/certificates",
];
const studentFormPages = [
  "/admission-details",
  "/shifaras-form",
  "/form-15a",
];
const boardResultPages = [
  "/IcseMarkRegisteration",
  "/IcseResult",
  "/IcseSubjectWise",
  "/IcseGradeWise",
  "/Icse",
  "/prgReportwtd",
  "/cbsemarkentery",
  "/cbsehsresult",
  "/cbseresult",
  "/preprimary",
  "/cbsesubjectcwise",
  "/promote",
];
const mdmReportPages = [
  "/eggandbananaReport",
  "/chavreport",
  "/BMIReport",
  "/certificate",
];

const Sidebar = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [language, setLanguage] = useState(
    localStorage.getItem("language") || "English"
  );

  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [showExamDropdown, setShowExamDropdown] = useState(false);

  const [showPoshanDropdown, setShowPoshanDropdown] = useState(false);
  const [showKirdDropdown, setShowKirdDropdown] = useState(false);
  const [showFeeDropdown, setShowFeeDropdown] = useState(false);

  const [showExam1Dropdown, setShowExam1Dropdown] = useState(false);
  const [showTeacherDropdown, setShowTeacherDropdown] = useState(false);



  const [selectedSubmenu, setSelectedSubmenu] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(
    localStorage.getItem("sidebarCollapsed") === "true" || false
  );
  const [isLoading, setIsLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleMobileMenuState = (event) => {
      setMobileMenuOpen(Boolean(event.detail?.open));
    };
    window.addEventListener("digital-school-mobile-menu", handleMobileMenuState);
    return () =>
      window.removeEventListener("digital-school-mobile-menu", handleMobileMenuState);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      window.dispatchEvent(
        new CustomEvent("digital-school-mobile-menu", {
          detail: { open: false },
        })
      );
    }
  }, [location.pathname]);


useEffect(() => {
  const loadInitialStatus = async () => {
    const udiseNumber = localStorage.getItem("udiseNumber");
    if (!udiseNumber) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      // Load locked modules directly from Firebase
      const lockRes = await fetch(
        `https://digischoolweb-default-rtdb.firebaseio.com/Admin/${udiseNumber}/lockedModule.json`
      );
      const firebaseLockedModules = await lockRes.json() || {};
      setLockedModule(firebaseLockedModules);

    } catch (error) {
      console.error("Failed to load lock status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  loadInitialStatus();
}, []);





















  useEffect(() => {
    setLanguage(localStorage.getItem("language") || "English");
  }, []);

  const getLabel = (englishLabel, marathiLabel) =>
    language === "English" ? englishLabel : marathiLabel;

  const handleSubmenuClick = (submenu) => {
    setSelectedSubmenu(submenu);
  };

  const hasAccess = (path) => {
    if (!user || !user.status) {
      return false; // Deny access if user or status is undefined
    }
    if (
      user.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764"
    ) {
      return true;
    }
    return user.selectedPages?.includes(path);
  };

  // Check if the admin has access to any page in the dropdown
  const hasAccessToDropdown = (pages) => {
    if (!user || !user.status) {
      return false;
    }
    if (
      user.status ===
      "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764"
    ) {
      return true;
    }
    return pages.some((page) => user.selectedPages?.includes(page));
  };



  // Initialize with default unlocked state
  const [lockedModule, setLockedModule] = useState({

    Account: 'unlocked',
    Fee: 'unlocked',
    MDM: 'unlocked',
    Result: 'unlocked',
    Payroll: 'unlocked',
  });

  useEffect(() => {
    const udiseNumber = localStorage.getItem("udiseNumber");

    if (udiseNumber) {
      fetch(`https://digischoolweb-default-rtdb.firebaseio.com/Admin/${udiseNumber}.json`)
        .then((response) => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.json();
        })
        .then((data) => {
          if (data && data.lockedModule) {

            setLockedModule(data.lockedModule);
            console.log("Fetched locked module status:", data.lockedModule);

          }
        })
        .catch((error) => {
          console.error("Failed to fetch lock status:", error);
          // Continue with default unlocked state
        });
    }
  }, []);

  // Helper function to check if a module is unlocked
  const isModuleUnlocked = (moduleName) => {
    // If lockedModule is not loaded yet or module status is undefined, assume unlocked
    if (!lockedModule || lockedModule[moduleName] === undefined) {
      return true; // Default to unlocked
    }
    return lockedModule[moduleName] !== 'locked';
  };


  const handleStudentMenuClick = () => {
    const pages = [
      "/student-register",
      "/admission-details",
      "/rollNo",
      "/all-student-report",
      "/leaving-certificate",
      "/bonafide",
      "/nirgam",
      "/outwordReg",
      "/caste-report",
      "/minority-report",
      "/agewisereport",
      "/IdCard",
      "/generalregister",
      "/stdpersonaldata",
      "/certificates",
      "/importexport",
      "/distribution",
      "/shifaras-form",
      "/form-15a",
      "/promote",
    ];
    if (hasAccessToDropdown(pages)) {
      setShowStudentDropdown((prevState) => !prevState);
      setShowExamDropdown(false);
      setShowPoshanDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowFeeDropdown(false)
      setShowKirdDropdown(false);
    }
  };

  const handleExamMenuClick = () => {
    const pages = [
      "/GunaNeendani",
      "/progresssheet",
      "/subjectwise",
      "/collectout",
      "/gradewise",
      "/dailyregister",
      "/boardresult",
      "/resultssc",
      "/resulthsc",
      "/combinedresult9th10th",
      "/Icse",
      "/promote",
    ];
    if (hasAccessToDropdown(pages)) {
      setShowExamDropdown((prevState) => !prevState);
      setShowStudentDropdown(false);
      setShowPoshanDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowFeeDropdown(false)
      setShowKirdDropdown(false);
    }
  };

  const handlePoshanMenuClick = () => {
    const pages = [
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
    ];
    if (hasAccessToDropdown(pages)) {
      setShowPoshanDropdown((prevState) => !prevState);
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowFeeDropdown(false)
      setShowKirdDropdown(false);
    }
  };

  const handleSectionNavigation = () => {
    setShowStudentDropdown(false);
    setShowExamDropdown(false);
    setShowExam1Dropdown(false);
    setShowPoshanDropdown(false);
    setShowTeacherDropdown(false);
    setShowFeeDropdown(false);
    setShowKirdDropdown(false);
  };

  const handleExam1Click = () => {
    const pages = [
      "/teacherandqueform",
      "/studentresult",
      "/aptitude-test",
      "/aptitude-test-report",
    ];
    if (hasAccessToDropdown(pages)) {
      setShowExam1Dropdown((prevState) => !prevState);
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowPoshanDropdown(false);
      setShowTeacherDropdown(false);
      setShowFeeDropdown(false)
      setShowKirdDropdown(false);
    }
  };

  const handleTeacherClick = () => {
    const pages = ["/addteacher", "/dailyreport", "/viewattendance"];
    if (hasAccessToDropdown(pages)) {
      setShowTeacherDropdown(prevState => !prevState);
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowExam1Dropdown(false);
      setShowPoshanDropdown(false);
      setShowFeeDropdown(false)
      setShowKirdDropdown(false);
    }
  };


  const handleKirdMenuClick = () => {
    const pages = ["/kird"];
    if (hasAccessToDropdown(pages)) {
      setShowKirdDropdown(prevState => !prevState)
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowPoshanDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowFeeDropdown(false)
    }
  };


  const handleFeeMenuClick = () => {
    const pages = ["/atm1", "/pavati"];
    if (hasAccessToDropdown(pages)) {
      setShowFeeDropdown(prevState => !prevState)
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowPoshanDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowKirdDropdown(false);
    }
  };

  const handleHomeMenuClick = () => {
    const pages = ["/homw"];
    if (hasAccessToDropdown(pages)) {
      setShowFeeDropdown(false);
      setShowStudentDropdown(false);
      setShowExamDropdown(false);
      setShowPoshanDropdown(false);
      setShowExam1Dropdown(false);
      setShowTeacherDropdown(false);
      setShowKirdDropdown(false);
    }
  };

  useEffect(() => {
    // On mount set body class if needed
    if (isCollapsed) {
      document.body.classList.add("sidebar-collapsed");
    } else {
      document.body.classList.remove("sidebar-collapsed");
    }
  }, [isCollapsed]);
  const toggleSidebar = () => {
    const newCollapsed = !isCollapsed;
    setIsCollapsed(newCollapsed);
    if (newCollapsed) {
      document.body.classList.add("sidebar-collapsed");
    } else {
      document.body.classList.remove("sidebar-collapsed");
    }
    localStorage.setItem("sidebarCollapsed", newCollapsed.toString());
  };

  return (
    <>
    {mobileMenuOpen && (
      <button
        className="sidebar-backdrop"
        type="button"
        aria-label="Close navigation menu"
        onClick={() => {
          setMobileMenuOpen(false);
          window.dispatchEvent(
            new CustomEvent("digital-school-mobile-menu", {
              detail: { open: false },
            })
          );
        }}
      />
    )}
    <div className={`sidebar ${isCollapsed ? "collapsed" : ""} ${mobileMenuOpen ? "mobile-open" : ""}`}>

    
      <style>{

        `
.icon {
  filter: invert(0%) brightness(0);
}
  `
      }</style>

      {hasAccess("/home") && (
        <Tooltip title={getLabel("Home", "होम")} arrow

          className="main-menus"
          style={{ fontSize: "16px", paddingLeft: "9px" }}
        >
          <Link onClick={handleHomeMenuClick} to="/home">
            <img src={hm} className="icon" style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />

            <span>
              <b>{getLabel("Home", "होम")}</b>
            </span>
          </Link>
        </Tooltip>
      )}



{/* 
{hasAccess("/feedashboard") && (
        <Tooltip title={getLabel("FeeDashboard", "विभाग")} arrow  

          className="main-menus"
          style={{ fontSize: "16px", paddingLeft: "9px" }}
        >
          <Link to="/feedashboard">
            <img src={hm} className="icon" style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />

            <span>
              <b>{getLabel("FeeDashboard", "विभाग")}</b>
            </span>
          </Link>
        </Tooltip>
      )} */}




      {hasAccessToDropdown([
        "/student-register",
        "/admission-details",
        "/rollNo",
        "/all-student-report",
        "/leaving-certificate",
        "/bonafide",
        "/nirgam",
        "/outwordReg",
        "/caste-report",
        "/minority-report",
        "/agewisereport",
        "/IdCard",
        "/generalregister",
        "/stdpersonaldata",
        "/certificates",
        "/importexport",
        "/distribution",
        "/shifaras-form",
        "/form-15a",
        "/promote",
      ]) && (
          <Tooltip title={getLabel("Student", "विद्यार्थी")} arrow
            style={{ fontSize: "16px", paddingLeft: "9px" }}
            className="main-menus"
            onClick={handleStudentMenuClick}
          >
            <p className="main-menus">
              <img className="icon" src={st} style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />

              <span>
                <b>{getLabel("Student", "विद्यार्थी")}</b>
              </span>
            </p>
          </Tooltip>
        )}

      {showStudentDropdown && (
        <div className="submenu">
          {hasAccess("/student-register") && (
            <Tooltip title={getLabel("New Students", "नवीन विद्यार्थी")} arrow>
              <Link
                onClick={() => handleSubmenuClick("student-register")}
                className={selectedSubmenu === "student-register" ? "active" : ""}
                to="/student-register"
              >
                <PersonAddIcon />
                <span>{getLabel("New Students", "नवीन विद्यार्थी")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/rollNo") && (
            <Tooltip title={getLabel("Roll Number", "हजेरी क्रमांक")} arrow>
              <Link onClick={() => handleSubmenuClick("rollNo")} className={selectedSubmenu === "rollNo" ? "active" : ""} to="/rollNo">
                <FormatListNumberedIcon />
                <span>{getLabel("Roll Number", "हजेरी क्रमांक")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccessToDropdown(studentFormPages) && (
            <Tooltip title={getLabel("Forms", "फॉर्म")} arrow>
              <Link
                onClick={() => handleSubmenuClick("student-forms")}
                className={selectedSubmenu === "student-forms" ? "active" : ""}
                to="/student-forms"
              >
                <DynamicFormIcon />
                <span>{getLabel("Forms", "फॉर्म")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccessToDropdown(studentReportPages) && (
            <Tooltip title={getLabel("Reports", "अहवाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("student-reports")}
                className={selectedSubmenu === "student-reports" ? "active" : ""}
                to="/student-reports"
              >
                <SummarizeIcon />
                <span>{getLabel("Reports", "अहवाल")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/importexport") && (
            <Tooltip title={getLabel("Import/Export", "आयात/निर्यात")} arrow>
              <Link onClick={() => handleSubmenuClick("importexport")} className={selectedSubmenu === "importexport" ? "active" : ""} to="/importexport">
                <ImportExportIcon />
                <span>
                  {getLabel("Import/Export", "आयात/निर्यात")}
                </span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/distribution") && (
            <Tooltip title={getLabel("School Supplies", "शालेय साहित्य")} arrow>
              <Link onClick={() => handleSubmenuClick("distribution")} className={selectedSubmenu === "distribution" ? "active" : ""} to="/distribution">
                <CategoryIcon />
                <span>{getLabel("School Supplies", "शालेय साहित्य")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/promote") && (
            <Tooltip title={getLabel("Promote Students", "विद्यार्थी बढती")} arrow>
              <Link onClick={() => handleSubmenuClick("promote")} className={selectedSubmenu === "promote" ? "active" : ""} to="/promote">
                <MoveUpIcon />
                <span>{getLabel("Promote Students", "विद्यार्थी बढती")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

      {hasAccess("/student-cumulative-record") && (
        <Tooltip title={getLabel("Student Cumulative Record", "विद्यार्थी संचिका")} arrow>
          <Link
            onClick={() => handleSubmenuClick("student-cumulative-record")}
            className={`main-menus ${selectedSubmenu === "student-cumulative-record" ? "active" : ""}`}
            to="/student-cumulative-record"
          >
            <LibraryBooksIcon />
            <span><b>{getLabel("Student Cumulative Record", "विद्यार्थी संचिका")}</b></span>
          </Link>
        </Tooltip>
      )}

      {hasAccess("/hpc-dashboard") && (
        <Tooltip title={getLabel("HPC Card", "HPC कार्ड")} arrow>
          <Link
            onClick={() => handleSubmenuClick("hpc-dashboard")}
            className={`main-menus ${selectedSubmenu === "hpc-dashboard" ? "active" : ""}`}
            to="/hpc-dashboard"
          >
            <AssessmentIcon />
            <span><b>{getLabel("HPC Card", "HPC कार्ड")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(hasAccess("/homework") || (localStorage.getItem("role") || "").toLowerCase() === "teacher") && (
        <Tooltip title={getLabel("Homework", "गृहपाठ")} arrow>
          <Link
            onClick={() => handleSubmenuClick("homework")}
            className={`main-menus ${selectedSubmenu === "homework" ? "active" : ""}`}
            to="/homework"
          >
            <MenuBookIcon />
            <span><b>{getLabel("Homework", "गृहपाठ")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(hasAccess("/teacher-service-book") || ["admin", "headmaster", "principal", "hm", "teacher"].includes((localStorage.getItem("role") || "").toLowerCase())) && (
        <Tooltip title={getLabel("Teacher Service Book", "शिक्षक सेवापुस्तिका")} arrow>
          <Link
            onClick={() => handleSubmenuClick("teacher-service-book")}
            className={`main-menus ${selectedSubmenu === "teacher-service-book" ? "active" : ""}`}
            to="/teacher-service-book"
          >
            <BadgeIcon />
            <span><b>{getLabel("Teacher Service Book", "शिक्षक सेवापुस्तिका")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(hasAccess("/teaching-diary") || ["admin", "headmaster", "principal", "hm", "teacher"].includes((localStorage.getItem("role") || "").toLowerCase())) && (
        <Tooltip title={getLabel("Teaching Diary", "शिक्षण दैनंदिनी")} arrow>
          <Link
            onClick={() => handleSubmenuClick("teaching-diary")}
            className={`main-menus ${selectedSubmenu === "teaching-diary" ? "active" : ""}`}
            to="/teaching-diary"
          >
            <EventNoteIcon />
            <span><b>{getLabel("Teaching Diary", "शिक्षण दैनंदिनी")}</b></span>
          </Link>
        </Tooltip>
      )}

      {["admin", "teacher"].includes((localStorage.getItem("role") || "").toLowerCase()) && (
        <Tooltip title={getLabel("AI Software Assistant", "एआय सॉफ्टवेअर सहाय्यक")} arrow>
          <button
            type="button"
            onClick={() => {
              handleSubmenuClick("ai-software-assistant");
              window.dispatchEvent(new Event("open-ai-software-assistant"));
            }}
            className={`main-menus ${selectedSubmenu === "ai-software-assistant" ? "active" : ""}`}
          >
            <SmartToyIcon />
            <span><b>{getLabel("AI Software Assistant", "एआय सॉफ्टवेअर सहाय्यक")}</b></span>
          </button>
        </Tooltip>
      )}

      {(localStorage.getItem("role") || "").toLowerCase() === "teacher" && (
        <Tooltip title={getLabel("AI Audio Lessons", "एआय ऑडिओ धडे")} arrow>
          <Link
            onClick={() => handleSubmenuClick("ai-audio-lessons")}
            className={`main-menus ${selectedSubmenu === "ai-audio-lessons" ? "active" : ""}`}
            to="/ai-audio-lessons"
          >
            <MenuBookIcon />
            <span><b>{getLabel("AI Audio Lessons", "एआय ऑडिओ धडे")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(localStorage.getItem("role") || "").toLowerCase() === "student" && (
        <Tooltip title={getLabel("Student Audio Lessons", "विद्यार्थी ऑडिओ धडे")} arrow>
          <Link
            onClick={() => handleSubmenuClick("student-audio-lessons")}
            className={`main-menus ${selectedSubmenu === "student-audio-lessons" ? "active" : ""}`}
            to="/student-audio-lessons"
          >
            <MenuBookIcon />
            <span><b>{getLabel("Student Audio Lessons", "विद्यार्थी ऑडिओ धडे")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(hasAccess("/daily-paripath") ||
        ["admin", "headmaster", "principal", "hm", "teacher"].includes(
          (localStorage.getItem("role") || "").toLowerCase()
        )) && (
        <Tooltip title={getLabel("Daily Paripath", "दैनिक परिपाठ")} arrow>
          <Link
            onClick={() => handleSubmenuClick("daily-paripath")}
            className={`main-menus ${selectedSubmenu === "daily-paripath" ? "active" : ""}`}
            to="/daily-paripath"
          >
            <WbSunnyIcon />
            <span><b>{getLabel("Daily Paripath", "दैनिक परिपाठ")}</b></span>
          </Link>
        </Tooltip>
      )}

      {(hasAccess("/academic-events") ||
        hasAccess("/academic-events/create") ||
        ["admin", "headmaster", "principal", "hm", "teacher"].includes(
          (localStorage.getItem("role") || "").toLowerCase()
        )) && (
        <Tooltip title={getLabel("Academic Event Management", "शैक्षणिक उपक्रम व्यवस्थापन")} arrow>
          <Link
            onClick={() => handleSubmenuClick("academic-events")}
            className={`main-menus ${selectedSubmenu === "academic-events" ? "active" : ""}`}
            to="/academic-events/create"
          >
            <EmojiEventsIcon />
            <span><b>{getLabel("Academic Event Management", "शैक्षणिक उपक्रम व्यवस्थापन")}</b></span>
          </Link>
        </Tooltip>
      )}

      {hasAccessToDropdown(["/PresentySheet", "/PresentyReport"]) && (
        <Tooltip title={getLabel("Attendance", "हजेरी")} arrow>
          <Link
            onClick={() => handleSubmenuClick("attendance-dashboard")}
            className={`main-menus ${selectedSubmenu === "attendance-dashboard" ? "active" : ""}`}
            to="/attendance-dashboard"
          >
            <img className="icon" src={att} style={{ height: "29px", margin: "-2px", marginRight: "9px" }} />
            <span><b>{getLabel("Attendance", "हजेरी")}</b></span>
          </Link>
        </Tooltip>
      )}


      {hasAccessToDropdown(["/kird"]) && (
        <Tooltip title={getLabel("Account", "किर्द ")} arrow
          style={{ fontSize: "16px", paddingLeft: "9px" }}
          className="main-menus"
        >
          {isLoading ? (
            <p className="main-menus">
              <img className="icon" src={acc} style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Account", "किर्द ")}</b></span>
            </p>
          ) : lockedModule && lockedModule.Account === 'locked' ? (
            <p
              className="main-menus disabled-link"
              style={{ cursor: 'not-allowed' }}
            >
              <img className="icon" src={acc} style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Account", "किर्द ")}</b></span>
              <span style={{
                position: 'absolute',
                right: '10px',
                fontSize: '14px'
              }}>🔐</span>
            </p>
          ) : (
            <p onClick={handleKirdMenuClick}>
              <img className="icon" src={acc} style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Account", "किर्द ")}</b></span>
            </p>
          )}
        </Tooltip>
      )}




      {showKirdDropdown && lockedModule && lockedModule.Account !== 'locked' && (
        <div className="submenu">
          {hasAccess("/kird") && (
            <Tooltip title={getLabel("Account", "किर्द ")} arrow>
              <Link onClick={() => handleSubmenuClick("kird")} className={selectedSubmenu === "kird" ? "active" : ""} to="/kird">
                <MenuBookIcon />
                <span>{getLabel("Account", "किर्द ")}</span>
              </Link>
            </Tooltip>
          )}

        </div>
      )}

      {hasAccessToDropdown(["/atm1", "/pavati"]) && (
        <Tooltip title={getLabel("Fee", "फी")} arrow style={{ fontSize: "16px", paddingLeft: "9px" }} className="main-menus">
          {lockedModule?.Fee === 'locked' ? (
            <p className="main-menus disabled-link" style={{ cursor: 'not-allowed' }}>
              <img className="icon" src={fe} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Fee", "फी")}</b></span>
              <span style={{ position: 'absolute', right: '10px', fontSize: '14px' }}>🔐</span>
            </p>
          ) : (
            <p onClick={handleFeeMenuClick}>
              <img className="icon" src={fe} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Fee", "फी")}</b></span>
            </p>
          )}
        </Tooltip>
      )}


      {showFeeDropdown && lockedModule && lockedModule.Fee !== 'locked' && (
        <div className="submenu">
          {hasAccess("/atm1") && (
            <Tooltip title={getLabel("Add Fee", "फी भरा")} arrow>
              <Link onClick={() => handleSubmenuClick("atm1")} className={selectedSubmenu === "atm1" ? "active" : ""} to="/atm1">
                <ReceiptLongIcon />
                <span>{getLabel("Add Fee", "फी भरा")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/pavati") && (
            <Tooltip title={getLabel("Fee Reports", "फी रिपोर्ट")} arrow>
              <Link onClick={() => handleSubmenuClick("pavati")} className={selectedSubmenu === "pavati" ? "active" : ""} to="/pavati">
                <ReceiptLongIcon />
                <span>{getLabel("Fee Reports", "फी रिपोर्ट")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

      {hasAccessToDropdown([
        "/dainandin", "/sadhyachasatha", "/aavaksatha", "/menu", "/magani",
        "/praman", "/eggandbananaReport", "/chavreport", "/BMIReport", "/certificate"
      ]) && (
          <Tooltip title={getLabel("MDM", "पोषण आहार")} arrow style={{ fontSize: "16px", paddingLeft: "9px" }} className="main-menus">
            {lockedModule?.MDM === 'locked' ? (
              <p className="main-menus disabled-link" style={{ cursor: 'not-allowed' }}>
                <img className="icon" src={poshan} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
                <span><b>{getLabel("MDM", "पोषण आहार")}</b></span>
                <span style={{ position: 'absolute', right: '10px', fontSize: '14px' }}>🔐</span>
              </p>
            ) : (
              <p onClick={handlePoshanMenuClick}>
                <img className="icon" src={poshan} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
                <span><b>{getLabel("MDM", "पोषण आहार")}</b></span>
              </p>
            )}
          </Tooltip>
        )}


      {showPoshanDropdown && lockedModule && lockedModule.MDM !== 'locked' && (
        <div className="submenu">
          {hasAccess("/praman") && (
            <Tooltip title={getLabel("Quantity", "आहार प्रमाण")} arrow>
              <Link onClick={() => handleSubmenuClick("praman")} className={selectedSubmenu === "praman" ? "active" : ""} to="/praman">
                <ProductionQuantityLimitsIcon />
                <span>{getLabel("Quantity", "आहार प्रमाण")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/menu") && (
            <Tooltip title={getLabel("Menu", "आहार मेनू")} arrow>
              <Link onClick={() => handleSubmenuClick("menu")} className={selectedSubmenu === "menu" ? "active" : ""} to="/menu">
                <ListAltIcon />
                <span>{getLabel("Menu", "आहार मेनू")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/aavaksatha") && (
            <Tooltip title={getLabel("incoming entry", "आवक नोंद")} arrow>
              <Link onClick={() => handleSubmenuClick("aavaksatha")} className={selectedSubmenu === "aavaksatha" ? "active" : ""} to="/aavaksatha">
                <MoveToInboxIcon />
                <span>{getLabel("incoming entry", "आवक नोंद")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/dainandin") && (
            <Tooltip title={getLabel("Daily register ", "दैनंदिन नोंदवही")} arrow>
              <Link onClick={() => handleSubmenuClick("dainandin")} className={selectedSubmenu === "dainandin" ? "active" : ""} to="/dainandin">
                <CalendarMonthIcon />
                <span>{getLabel("Daily register ", "दैनंदिन नोंदवही ")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/sadhyachasatha") && (
            <Tooltip title={getLabel("Current stock", "सध्याचा साठा")} arrow>
              <Link onClick={() => handleSubmenuClick("sadhyachasatha")} className={selectedSubmenu === "sadhyachasatha" ? "active" : ""} to="/sadhyachasatha">
                <InventoryIcon />
                <span>{getLabel("Current stock", "सध्याचा साठा ")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/magani") && (
            <Tooltip title={getLabel("Demand", "मागणी")} arrow>
              <Link onClick={() => handleSubmenuClick("magani")} className={selectedSubmenu === "magani" ? "active" : ""} to="/magani">
                <ReceiptIcon />
                <span>{getLabel("Demand", "मागणी")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/eggandbananaReport") && (
            <Tooltip title={getLabel("Egg/Banana Report", "अंडी/केळी अहवाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("eggandbananaReport")}
                className={selectedSubmenu === "eggandbananaReport" ? "active" : ""}
                to="/eggandbananaReport"
              >
                <AssessmentIcon />
                <span>{getLabel("Egg/Banana Report", "अंडी/केळी अहवाल")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/chavreport") && (
            <Tooltip title={getLabel("Taste Report", "चव अहवाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("chavreport")}
                className={selectedSubmenu === "chavreport" ? "active" : ""}
                to="/chavreport"
              >
                <RiceBowlIcon />
                <span>{getLabel("Taste Report", "चव अहवाल")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/BMIReport") && (
            <Tooltip title={getLabel("BMI Report", "BMI अहवाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("BMIReport")}
                className={selectedSubmenu === "BMIReport" ? "active" : ""}
                to="/BMIReport"
              >
                <AnalyticsIcon />
                <span>{getLabel("BMI Report", "BMI अहवाल")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/certificate") && (
            <Tooltip title={getLabel("Certificate", "प्रमाणपत्र")} arrow>
              <Link
                onClick={() => handleSubmenuClick("certificate")}
                className={selectedSubmenu === "certificate" ? "active" : ""}
                to="/certificate"
              >
                <CardMembershipIcon />
                <span>{getLabel("Certificate", "प्रमाणपत्र")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

      {hasAccessToDropdown([
        "/GunaNeendani", "/resulthsc", "/resultssc", "/prgReportwd", "/progresssheet",
        "/collectout", "/subjectwise", "/gradewise", "/dailyregister", "/boardresult",
        "/combinedresult9th10th", "/Icse", "/promote"
      ]) && (
          <Tooltip title={getLabel("Result", "निकालपत्र")} arrow style={{ fontSize: "16px", paddingLeft: "9px" }} className="main-menus">
            {lockedModule?.Result === 'locked' ? (
              <p className="main-menus disabled-link" style={{ cursor: 'not-allowed' }}>
                <img className="icon2" src={res} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
                <span><b>{getLabel("Result", "निकालपत्र")}</b></span>
                <span style={{ position: 'absolute', right: '10px', fontSize: '14px' }}>🔐</span>
              </p>
            ) : (
              <p onClick={handleExamMenuClick}>
                <img className="icon2" src={res} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
                <span><b>{getLabel("Result", "निकालपत्र")}</b></span>
              </p>
            )}
          </Tooltip>
        )}


      {showExamDropdown && lockedModule && lockedModule.Result !== 'locked' && (
        <div className="submenu">
          {hasAccess("/GunaNeendani") && (
            <Tooltip title={getLabel("Mark Registration", "गुण नोंदणी")} arrow>
              <Link onClick={() => handleSubmenuClick("GunaNeendani")} className={selectedSubmenu === "GunaNeendani" ? "active" : ""} to="/GunaNeendani">
                <BorderColorIcon />
                <span>{getLabel("Mark Registration", "गुण नोंदणी")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/progresssheet") && (
            <Tooltip title={getLabel("Progress sheet", "प्रगती पत्रक")} arrow>
              <Link onClick={() => handleSubmenuClick("progresssheet")} className={selectedSubmenu === "progresssheet" ? "active" : ""} to="/progresssheet">
                <AssessmentIcon />
                <span>{getLabel("Progress sheet", "प्रगती पत्रक")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/collectout") && (
            <Tooltip title={getLabel("combined result", "एकत्रित निकाल")} arrow>
              <Link onClick={() => handleSubmenuClick("collectout")} className={selectedSubmenu === "collectout" ? "active" : ""} to="/collectout">
                <AssessmentIcon />
                <span>{getLabel("combined result", "एकत्रित निकाल")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/subjectwise") && (
            <Tooltip title={getLabel("Subject wise results", "विषयनिहाय निकाल")} arrow>
              <Link onClick={() => handleSubmenuClick("subjectwise")} className={selectedSubmenu === "subjectwise" ? "active" : ""} to="/subjectwise">
                <AssessmentIcon />
                <span>
                  {getLabel("Subject wise results", "विषयनिहाय निकाल")}
                </span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/gradewise") && (
            <Tooltip title={getLabel("Grade Wise Results", "श्रेणी निहाय निकाल")} arrow>
              <Link onClick={() => handleSubmenuClick("gradewise")} className={selectedSubmenu === "gradewise" ? "active" : ""} to="/gradewise">
                <AssessmentIcon />
                <span>
                  {getLabel("Grade Wise Results", "श्रेणी निहाय निकाल")}
                </span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/dailyregister") && (
            <Tooltip title={getLabel("Daily register", "दैनंदिन नोंदवही")} arrow>
              <Link onClick={() => handleSubmenuClick("dailyregister")} className={selectedSubmenu === "dailyregister" ? "active" : ""} to="/dailyregister">
                <CalendarMonthIcon />
                <span>{getLabel("Daily register", "दैनंदिन नोंदवही")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccessToDropdown(["/boardresult", "/resultssc", "/resulthsc", "/combinedresult9th10th"]) && (
            <Tooltip title={getLabel("Class Wise Results", "वर्गनिहाय निकाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("class-wise-results")}
                className={selectedSubmenu === "class-wise-results" ? "active" : ""}
                to="/class-wise-results"
              >
                <AssessmentIcon />
                <span>{getLabel("Class Wise Results", "वर्गनिहाय निकाल")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/prgReportwd") && (
            <Tooltip title={getLabel("View Report", "अहवाल पहा")} arrow>
              <Link onClick={() => handleSubmenuClick("prgReportwd")} className={selectedSubmenu === "prgReportwd" ? "active" : ""} to="/prgReportwd">
                <AssessmentIcon />
                <span>{getLabel("View Report", "अहवाल पहा")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/promote") && (
            <Tooltip title={getLabel("Promote Students", "विद्यार्थी बढती")} arrow>
              <Link onClick={() => handleSubmenuClick("promote")} className={selectedSubmenu === "promote" ? "active" : ""} to="/promote">
                <MoveUpIcon />
                <span>{getLabel("Promote Students", "विद्यार्थी बढती")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

      {hasAccessToDropdown(boardResultPages) && (
        <Tooltip title={getLabel("Board Results", "बोर्ड निकाल")} arrow className="main-menus">
          {lockedModule?.Result === 'locked' ? (
            <p className="main-menus disabled-link" style={{ cursor: 'not-allowed' }}>
              <img className="icon2" src={res} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Board Results", "बोर्ड निकाल")}</b></span>
              <span style={{ position: 'absolute', right: '10px', fontSize: '14px' }}>🔐</span>
            </p>
          ) : (
            <Link
              onClick={() => handleSubmenuClick("board-results")}
              className={`main-menus ${selectedSubmenu === "board-results" ? "active" : ""}`}
              to="/board-results"
            >
              <img className="icon2" src={res} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Board Results", "बोर्ड निकाल")}</b></span>
            </Link>
          )}
        </Tooltip>
      )}
      {hasAccessToDropdown(["/addteacher", "/dailyreport", "/viewattendance"]) && (
        <Tooltip
          title={getLabel("Payroll", "कर्मचारी")}
          arrow
          style={{ fontSize: '16px', paddingLeft: '9px' }}
          className="main-menus"
        >
          {lockedModule?.Payroll === 'locked' ? (
            <p
              className="main-menus disabled-link"
              style={{ cursor: 'not-allowed' }}
            >
              <img className="icon" src={staff} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Payroll", "कर्मचारी")}</b></span>
              <span style={{ position: 'absolute', right: '10px', fontSize: '14px' }}>🔐</span>
            </p>
          ) : (
            <p onClick={handleTeacherClick} className="main-menus">
              <img className="icon" src={staff} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span><b>{getLabel("Payroll", "कर्मचारी")}</b></span>
            </p>
          )}
        </Tooltip>
      )}




      {showTeacherDropdown && lockedModule && lockedModule.Payroll !== 'locked' && (
        <div className="submenu">
          {hasAccess("/addteacher") && (
            <Tooltip title={getLabel("Add Staff", "कर्मचारी भरा")} arrow>
              <Link onClick={() => handleSubmenuClick("addteacher")} className={selectedSubmenu === "addteacher" ? "active" : ""} to="/addteacher">
                <PersonAddAlt1Icon />
                <span>{getLabel("Add Staff", "कर्मचारी भरा")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/dailyreport", "/viewattendance") && (
            <Tooltip title={getLabel("Staff Payroll", "कर्मचारी वेतन")} arrow>
              <Link onClick={() => handleSubmenuClick("dailyreport")} className={selectedSubmenu === "dailyreport" ? "active" : ""} to="/dailyreport">
                <DashboardIcon />
                <span>{getLabel("Staff Payroll", "कर्मचारी वेतन")}</span>
              </Link>
            </Tooltip>
          )}
          {hasAccess("/TIdCard") && (
            <Tooltip title={getLabel("Id Card ", "ओळखपत्र")} arrow>
              <Link onClick={() => handleSubmenuClick("TIdCard")} className={selectedSubmenu === "TIdCard" ? "active" : ""} to="/TIdCard">
                <BadgeIcon />
                <span>{getLabel("Id Card ", "ओळखपत्र")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

   {hasAccessToDropdown([
     "/teacherandqueform",
     "/studentresult",
     "/aptitude-test",
     "/aptitude-test-report",
   ]) && (
        <Tooltip title={getLabel("Exam", "परीक्षा")} arrow style={{ fontSize: '16px', paddingLeft: '9px' }} className="main-menus" onClick={handleExam1Click}>
          <p className="main-menus">
            <img className="icon" src={test} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />

            <i style={{ fontSize: '20px', marginLeft: '1px', marginRight: '1px' }}></i>
            <span><b>{getLabel("Exam", "परीक्षा")}</b></span>
          </p>
        </Tooltip>
      )}

      {showExam1Dropdown && (
        <div className="submenu">
          {hasAccess("/teacherandqueform") && (
            <Tooltip title={getLabel("Create Test", "test तयार करा")} arrow>
              <Link onClick={() => handleSubmenuClick("teacherandqueform")} className={selectedSubmenu === "teacherandqueform" ? "active" : ""} to="/teacherandqueform">
                <DashboardIcon />
                <span>{getLabel("Create Test", "test तयार करा")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/studentresult") && (
            <Tooltip title={getLabel("Result", "निकाल")} arrow >
              <Link onClick={() => handleSubmenuClick("studentresult")} className={selectedSubmenu === "studentresult" ? "active" : ""} to="/studentresult">
                <AccountBalanceWalletIcon />
                <span>{getLabel("Result", "निकाल")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/aptitude-test") && (
            <Tooltip title={getLabel("Aptitude Test", "क्षमता चाचणी")} arrow>
              <Link
                onClick={() => handleSubmenuClick("aptitude-test")}
                className={selectedSubmenu === "aptitude-test" ? "active" : ""}
                to="/aptitude-test"
              >
                <AssessmentIcon />
                <span>{getLabel("Aptitude Test", "क्षमता चाचणी")}</span>
              </Link>
            </Tooltip>
          )}

          {hasAccess("/aptitude-test-report") && (
            <Tooltip title={getLabel("Aptitude Test Report", "क्षमता चाचणी अहवाल")} arrow>
              <Link
                onClick={() => handleSubmenuClick("aptitude-test-report")}
                className={selectedSubmenu === "aptitude-test-report" ? "active" : ""}
                to="/aptitude-test-report"
              >
                <AssessmentIcon />
                <span>{getLabel("Aptitude Test Report", "क्षमता चाचणी अहवाल")}</span>
              </Link>
            </Tooltip>
          )}
        </div>
      )}

      {hasAccessToDropdown([
        "/addSubject",
        "/principleform",
        "/teachertimetable",
        "/timetableform",
        "/timetableform1",
        "/weekdayform",
      ]) && (
          <Tooltip title={getLabel("Time Table", "वेळापत्रक")} arrow
            style={{ fontSize: "16px", paddingLeft: "9px" }}
            className="main-menus"
          >
            <Link
              className="main-menus"
              to="/timetable-dashboard"
              onClick={handleSectionNavigation}
            >
              <img className="icon" src={tt} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />
              <span>
                <b>{getLabel("Time Table", "वेळापत्रक")}</b>
              </span>
            </Link>
          </Tooltip>
        )}

      {hasAccessToDropdown(["/instock", "/outstock", "/balancestock"]) && (
        <Tooltip title={getLabel("Inventory", "इन्व्हेंटरी")} arrow>
          <Link
            className="main-menus"
            to="/inventory-dashboard"
            onClick={handleSectionNavigation}
          >
            <img
              className="icon"
              src={inv}
              alt=""
              style={{ height: "28px", margin: "-2px", marginRight: "9px" }}
            />
            <span>
              <b>{getLabel("Inventory", "इन्व्हेंटरी")}</b>
            </span>
          </Link>
        </Tooltip>
      )}

      {hasAccess("/permissionAccess") && (
        <Tooltip title={getLabel("permission", "परवानगी")} arrow
          className="main-menus"
          style={{ fontSize: "16px", paddingLeft: "9px" }}
        >
          <Link onClick={() => handleSubmenuClick("permissionAccess")} className={selectedSubmenu === "permissionAccess" ? "active" : ""} to="/permissionAccess">
            <img className="icon" src={ps} style={{ height: '28px', margin: '-2px', marginRight: '9px' }} />

            <span>
              <b>{getLabel("permission", "परवानगी")}</b>
            </span>
          </Link>
        </Tooltip>
      )}
      
 {hasAccess("/department") && (
        <Tooltip title={getLabel("Department", "विभाग")} arrow

          className="main-menus"
          style={{ fontSize: "16px", paddingLeft: "9px" }}
        >
          <Link onClick={handleHomeMenuClick} to="/department">
            <img src={hm} className="icon" style={{ height: '30px', margin: '-2px', marginRight: '9px' }} />

            <span>
              <b>{getLabel("Department", "विभाग")}</b>
            </span>
          </Link>
        </Tooltip>
      )}

      <Tooltip title={getLabel("Refer & Earn", "Refer & Earn")} arrow className="main-menus">
        <ReferalCompo />
      </Tooltip>





      <button className="sidebar-collapse-toggle" onClick={toggleSidebar} style={{ backgroundColor: 'transparent', color: '#022750', fontSize: '30px', width: '100%', padding: '5px', marginTop: '-5px', right: 0, textAlign: 'right', height: '20px', marginBottom: '45px' }}>
        {isCollapsed ? ">" : "<"}
      </button>
    </div>
    </>
  );
};

export default Sidebar;
