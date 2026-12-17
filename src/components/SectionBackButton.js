import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { subscribeFirestoreSync } from "../services/firestoreService";
import "./SectionBackButton.css";

const sectionRoutes = {
  "/student-reports": [
    "/all-student-report",
    "/leaving-certificate",
    "/bonafide",
    "/nirgam",
    "/outwordreg",
    "/caste-report",
    "/minority-report",
    "/agewisereport",
    "/idcard",
    "/generalregister",
    "/stdpersonaldata",
    "/certificates",
  ],
  "/student-forms": ["/admission-details", "/shifaras-form", "/form-15a"],
  "/attendance-dashboard": [
    "/presentysheet",
    "/presentyreport",
    "/attendance-calendar",
    "/student-wise-attendance",
    "/low-attendance-alert",
  ],
  "/board-results": [
    "/icsemarkregisteration",
    "/icseresult",
    "/icsesubjectwise",
    "/icsegradewise",
    "/icse",
    "/prgreportwtd",
    "/cbsemarkentery",
    "/cbsehsresult",
    "/cbseresult",
    "/preprimary",
    "/cbsesubjectcwise",
    "/promote",
  ],
  "/mdm-reports": [
    "/eggandbananareport",
    "/chavreport",
    "/bmireport",
    "/certificate",
  ],
  "/timetable-dashboard": [
    "/addsubject",
    "/timetableform",
    "/weekdayform",
    "/timetableform1",
    "/teachertimetable",
    "/principleform",
  ],
  "/inventory-dashboard": ["/instock", "/outstock", "/balancestock"],
};

const sectionLabels = {
  "/student-reports": {
    English: "Back to Student Reports",
    Marathi: "विद्यार्थी अहवालांकडे परत",
  },
  "/student-forms": {
    English: "Back to Student Forms",
    Marathi: "विद्यार्थी फॉर्मकडे परत",
  },
  "/attendance-dashboard": {
    English: "Back to Attendance",
    Marathi: "हजेरी विभागात परत",
  },
  "/board-results": {
    English: "Back to Board Results",
    Marathi: "बोर्ड निकालांकडे परत",
  },
  "/mdm-reports": {
    English: "Back to MDM Reports",
    Marathi: "MDM अहवालांकडे परत",
  },
  "/timetable-dashboard": {
    English: "Back to Time Table",
    Marathi: "वेळापत्रकाकडे परत",
  },
  "/inventory-dashboard": {
    English: "Back to Inventory",
    Marathi: "इन्व्हेंटरीकडे परत",
  },
};

const MODULE_PAGE_FLOWS = [
  {
    id: "school",
    pages: [
      { path: "/home", label: "Home", marathi: "मुख्य पृष्ठ" },
      { path: "/school-data", label: "School Profile", marathi: "शाळा माहिती" },
      { path: "/department", label: "Department", marathi: "विभाग" },
      { path: "/defaultsetting", label: "Settings", marathi: "सेटिंग्ज" },
      { path: "/permissionAccess", label: "Permissions", marathi: "परवानग्या" },
    ],
  },
  {
    id: "student",
    pages: [
      { path: "/stddashboard", label: "Student Dashboard", marathi: "विद्यार्थी डॅशबोर्ड" },
      { path: "/student-register", label: "Register Student", marathi: "विद्यार्थी नोंदणी" },
      { path: "/rollNo", label: "Roll Numbers", marathi: "हजेरी क्रमांक" },
      { path: "/student-forms", label: "Student Forms", marathi: "विद्यार्थी फॉर्म" },
      { path: "/admission-details", label: "Admission Details", marathi: "प्रवेश तपशील" },
      { path: "/shifaras-form", label: "Recommendation", marathi: "शिफारस पत्र" },
      { path: "/form-15a", label: "Form 15A", marathi: "फॉर्म १५अ" },
      { path: "/student-reports", label: "Student Reports", marathi: "विद्यार्थी अहवाल" },
      { path: "/all-student-report", label: "All Students", marathi: "सर्व विद्यार्थी" },
      { path: "/leaving-certificate", label: "Leaving Certificate", marathi: "शाळा सोडल्याचा दाखला" },
      { path: "/bonafide", label: "Bonafide", marathi: "बोनाफाईड" },
      { path: "/nirgam", label: "Nirgam Register", marathi: "निर्गम उतारा" },
      { path: "/outwordReg", label: "Outward Register", marathi: "जावक नोंदवही" },
      { path: "/caste-report", label: "Caste Report", marathi: "जातनिहाय अहवाल" },
      { path: "/minority-report", label: "Minority Report", marathi: "अल्पसंख्याक अहवाल" },
      { path: "/agewisereport", label: "Age Report", marathi: "वयोगट अहवाल" },
      { path: "/IdCard", label: "ID Card", marathi: "ओळखपत्र" },
      { path: "/generalregister", label: "General Register", marathi: "जनरल रजिस्टर" },
      { path: "/stdpersonaldata", label: "Personal Data", marathi: "वैयक्तिक माहिती" },
      { path: "/certificates", label: "Certificates", marathi: "प्रमाणपत्रे" },
      { path: "/importexport", label: "Import / Export", marathi: "आयात / निर्यात" },
      { path: "/promote", label: "Promote Students", marathi: "वर्ग पदोन्नती" },
    ],
  },
  {
    id: "attendance",
    pages: [
      { path: "/attendance-dashboard", label: "Attendance Home", marathi: "हजेरी डॅशबोर्ड" },
      { path: "/presentysheet", label: "Daily Sheet", marathi: "दैनिक हजेरी" },
      { path: "/presentyreport", label: "Attendance Report", marathi: "हजेरी अहवाल" },
      { path: "/attendance-calendar", label: "Calendar", marathi: "दिनदर्शिका" },
      { path: "/student-wise-attendance", label: "Student-wise", marathi: "विद्यार्थिनिहाय" },
      { path: "/low-attendance-alert", label: "Low Attendance", marathi: "कमी उपस्थिती" },
    ],
  },
  {
    id: "fee",
    pages: [
      { path: "/feedashboard", label: "Fee Dashboard", marathi: "शुल्क डॅशबोर्ड" },
      { path: "/atm1", label: "Student Fee", marathi: "विद्यार्थी शुल्क" },
      { path: "/pavati", label: "Receipt", marathi: "पावती" },
      { path: "/pavatino", label: "Receipt No.", marathi: "पावती क्र." },
      { path: "/feepavati", label: "Fee Receipt", marathi: "शुल्क पावती" },
      { path: "/feepavati2", label: "Fee Receipt 2", marathi: "शुल्क पावती २" },
      { path: "/year", label: "Yearly Fee", marathi: "वार्षिक पावती" },
      { path: "/update", label: "Updated Report", marathi: "अद्ययावत अहवाल" },
      { path: "/pendingfee", label: "Pending Fee", marathi: "थकीत शुल्क" },
      { path: "/kird", label: "Kird Account", marathi: "कीर्द" },
      { path: "/distribution", label: "Distribution", marathi: "साहित्य वाटप" },
    ],
  },
  {
    id: "exam",
    pages: [
      { path: "/board-results", label: "Results Home", marathi: "निकाल डॅशबोर्ड" },
      { path: "/GunaNeendani", label: "Marks Entry", marathi: "गुण नोंदणी" },
      { path: "/progresssheet", label: "Progress Sheet", marathi: "प्रगती पत्रक" },
      { path: "/subjectwise", label: "Subject-wise", marathi: "विषयनिहाय" },
      { path: "/gradewise", label: "Grade-wise", marathi: "श्रेणीनुसार" },
      { path: "/collectout", label: "Consolidated", marathi: "एकत्रित निकाल" },
      { path: "/boardresult", label: "Board Result", marathi: "बोर्ड निकाल" },
      { path: "/teacherandqueform", label: "Question Bank", marathi: "प्रश्नपत्रिका" },
      { path: "/studentresult", label: "Exam Result", marathi: "परीक्षा निकाल" },
      { path: "/aptitude-test", label: "Aptitude Test", marathi: "अभियोग्यता चाचणी" },
      { path: "/aptitude-test-report", label: "Aptitude Report", marathi: "चाचणी अहवाल" },
    ],
  },
  {
    id: "mdm",
    pages: [
      { path: "/mdm-reports", label: "MDM Reports", marathi: "MDM अहवाल" },
      { path: "/sadhyachasatha", label: "Current Stock", marathi: "सध्याचा साठा" },
      { path: "/aavaksatha", label: "Inward Stock", marathi: "आवक साठा" },
      { path: "/magani", label: "Demand", marathi: "मागणी" },
      { path: "/praman", label: "Scale", marathi: "प्रमाण" },
      { path: "/menu", label: "Menu", marathi: "मेनू" },
      { path: "/dainandin", label: "Daily Register", marathi: "दैनंदिन नोंदवही" },
      { path: "/dainandinNondreport", label: "Daily Report", marathi: "दैनंदिन अहवाल" },
      { path: "/tandalachinondavahi", label: "Rice Register", marathi: "तांदूळ नोंदवही" },
      { path: "/chavreport", label: "Taste Report", marathi: "चव अहवाल" },
      { path: "/BMIReport", label: "BMI Report", marathi: "BMI अहवाल" },
      { path: "/eggandbananaReport", label: "Egg & Banana", marathi: "अंडी व केळी" },
      { path: "/certificate", label: "Certificate", marathi: "प्रमाणपत्र" },
    ],
  },
  {
    id: "timetable",
    pages: [
      { path: "/timetable-dashboard", label: "Timetable Home", marathi: "वेळापत्रक डॅशबोर्ड" },
      { path: "/addSubject", label: "Subjects", marathi: "विषय जोडा" },
      { path: "/weekdayform", label: "Weekdays", marathi: "आठवड्याचे दिवस" },
      { path: "/timetableform", label: "Class Timetable", marathi: "वर्ग वेळापत्रक" },
      { path: "/teachertimetable", label: "Teacher Timetable", marathi: "शिक्षक वेळापत्रक" },
      { path: "/principleform", label: "Principal View", marathi: "मुख्याध्यापक पत्रक" },
    ],
  },
  {
    id: "inventory",
    pages: [
      { path: "/inventory-dashboard", label: "Inventory Home", marathi: "इन्व्हेंटरी डॅशबोर्ड" },
      { path: "/instock", label: "In Stock", marathi: "आवक साठा" },
      { path: "/outstock", label: "Out Stock", marathi: "जावक साठा" },
      { path: "/balancestock", label: "Balance Stock", marathi: "शिल्लक साठा" },
    ],
  },
  {
    id: "teacher",
    pages: [
      { path: "/addteacher", label: "Add Teacher", marathi: "शिक्षक नोंदणी" },
      { path: "/teacherinfo", label: "Teacher Info", marathi: "शिक्षक माहिती" },
      { path: "/teacher-info-report", label: "Teacher Report", marathi: "शिक्षक अहवाल" },
      { path: "/total-staff-report", label: "Total Staff", marathi: "एकूण कर्मचारी" },
      { path: "/profile", label: "Staff Profile", marathi: "कर्मचारी प्रोफाइल" },
      { path: "/salary-details", label: "Salary Details", marathi: "वेतन तपशील" },
      { path: "/bank-details", label: "Bank Details", marathi: "बँक तपशील" },
      { path: "/shift-time", label: "Shift Time", marathi: "पाळी वेळ" },
      { path: "/dailyreport", label: "Daily Report", marathi: "दैनिक अहवाल" },
      { path: "/user-permission", label: "Staff Permissions", marathi: "कर्मचारी परवानग्या" },
      { path: "/tIdCard", label: "Teacher ID Card", marathi: "शिक्षक ओळखपत्र" },
    ],
  },
];

const SectionBackButton = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const currentPath = pathname.toLowerCase();
  const isHpcRoute = currentPath.startsWith("/hpc");
  const sectionPath = Object.keys(sectionRoutes).find((path) =>
    sectionRoutes[path].includes(currentPath)
  );

  const [syncStatus, setSyncStatus] = useState({ status: "idle" });

  useEffect(() => subscribeFirestoreSync(setSyncStatus), []);

  const activeFlow = !isHpcRoute
    ? MODULE_PAGE_FLOWS.find((flow) =>
        flow.pages.some((p) => p.path.toLowerCase() === currentPath)
      )
    : null;

  const currentIdx = activeFlow
    ? activeFlow.pages.findIndex((p) => p.path.toLowerCase() === currentPath)
    : -1;
  const prevPage =
    activeFlow && currentIdx > 0 ? activeFlow.pages[currentIdx - 1] : null;
  const nextPage =
    activeFlow && currentIdx >= 0 && currentIdx < activeFlow.pages.length - 1
      ? activeFlow.pages[currentIdx + 1]
      : null;

  const showBar = Boolean(sectionPath || activeFlow);

  useEffect(() => {
    document.body.classList.toggle("has-section-back-button", showBar);
    return () => document.body.classList.remove("has-section-back-button");
  }, [showBar]);

  if (!showBar) return null;

  const language =
    localStorage.getItem("language") === "English" ? "English" : "Marathi";
  const pageTitle = (p) => (language === "English" ? p.label : p.marathi);

  return (
    <div className="section-back-button-row" aria-label="Page navigation">
      <div className="section-nav-left">
        {sectionPath ? (
          <Link className="section-back-button" to={sectionPath}>
            <span aria-hidden="true">&larr;</span>
            {sectionLabels[sectionPath][language]}
          </Link>
        ) : null}
        {activeFlow ? (
          <div className="section-page-stepper">
            <button
              type="button"
              className="section-step-btn"
              disabled={!prevPage}
              onClick={() => prevPage && navigate(prevPage.path)}
            >
              &larr;{" "}
              {prevPage
                ? `${language === "English" ? "Prev" : "मागील"}: ${pageTitle(prevPage)}`
                : language === "English"
                  ? "Previous"
                  : "मागील"}
            </button>
            <span className="section-step-indicator">
              {currentIdx + 1} / {activeFlow.pages.length} ·{" "}
              {pageTitle(activeFlow.pages[currentIdx])}
            </span>
            <button
              type="button"
              className="section-step-btn section-step-btn-next"
              disabled={!nextPage}
              onClick={() => nextPage && navigate(nextPage.path)}
            >
              {nextPage
                ? `${language === "English" ? "Next" : "पुढील"}: ${pageTitle(nextPage)}`
                : language === "English"
                  ? "Next"
                  : "पुढील"}{" "}
              &rarr;
            </button>
          </div>
        ) : null}
      </div>
      {syncStatus.status !== "idle" ? (
        <span
          className={`section-firestore-badge section-firestore-${syncStatus.status}`}
          title={syncStatus.lastError || "Cloud Firestore"}
        >
          {syncStatus.status === "syncing"
            ? "Firestore: Syncing…"
            : syncStatus.status === "synced"
              ? "Firestore: Synced"
              : "Firestore: Local Saved"}
        </span>
      ) : null}
    </div>
  );
};

export default SectionBackButton;
