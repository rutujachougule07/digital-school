import React from "react";
import { Link } from "react-router-dom";
import {
  BorderColor,
  CalendarMonth,
  PeopleAlt,
  ReceiptLong,
  WarningAmber,
} from "@mui/icons-material";
import "../Student/StudentSectionCards.css";

const attendancePages = [
  {
    path: "/PresentySheet",
    label: "Take Attendance",
    marathiLabel: "हजेरी घ्या",
    description: "Record student attendance for a class and date.",
    marathiDescription: "वर्ग आणि तारखेनुसार विद्यार्थ्यांची हजेरी नोंदवा.",
    icon: BorderColor,
    permission: "/PresentySheet",
  },
  {
    path: "/PresentyReport",
    label: "Attendance Report",
    marathiLabel: "हजेरी अहवाल",
    description: "Review and print attendance records.",
    marathiDescription: "हजेरीच्या नोंदी तपासा आणि प्रिंट करा.",
    icon: ReceiptLong,
    permission: "/PresentyReport",
  },
  {
    path: "/attendance-calendar",
    label: "Attendance Calendar",
    marathiLabel: "हजेरी दिनदर्शिका",
    description: "Review attendance on a calendar.",
    marathiDescription: "दिनदर्शिकेत हजेरी तपासा.",
    icon: CalendarMonth,
    sharedAccess: true,
  },
  {
    path: "/student-wise-attendance",
    label: "Student-wise Report",
    marathiLabel: "विद्यार्थीनिहाय अहवाल",
    description: "Review attendance for an individual student.",
    marathiDescription: "प्रत्येक विद्यार्थ्याची हजेरी तपासा.",
    icon: PeopleAlt,
    sharedAccess: true,
  },
  {
    path: "/low-attendance-alert",
    label: "Low Attendance Alert",
    marathiLabel: "कमी उपस्थिती सूचना",
    description: "Find students who may need attendance follow-up.",
    marathiDescription: "कमी उपस्थिती असलेल्या विद्यार्थ्यांची माहिती पहा.",
    icon: WarningAmber,
    sharedAccess: true,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const AttendanceDashboard = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const hasSharedAccess =
    isAdmin ||
    user?.selectedPages?.includes("/PresentySheet") ||
    user?.selectedPages?.includes("/PresentyReport");
  const availablePages = attendancePages.filter((page) =>
    isAdmin ||
    (page.sharedAccess
      ? hasSharedAccess
      : user?.selectedPages?.includes(page.permission))
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {language === "English" ? "STUDENT MANAGEMENT" : "विद्यार्थी व्यवस्थापन"}
        </span>
        <h1>{language === "English" ? "Attendance" : "हजेरी"}</h1>
        <p>
          {language === "English"
            ? "Choose an attendance tool or report."
            : "हजेरीसाठी साधन किंवा अहवाल निवडा."}
        </p>
      </header>

      {availablePages.length ? (
        <section className="student-section-grid" aria-label="Attendance tools">
          {availablePages.map((page) => {
            const Icon = page.icon;
            return (
              <Link className="student-section-card" to={page.path} key={page.path}>
                <span className="student-section-icon">
                  <Icon />
                </span>
                <span className="student-section-copy">
                  <strong>
                    {language === "English" ? page.label : page.marathiLabel}
                  </strong>
                  <span>
                    {language === "English"
                      ? page.description
                      : page.marathiDescription}
                  </span>
                </span>
                <span className="student-section-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </section>
      ) : (
        <p className="student-section-empty">
          {language === "English"
            ? "No attendance tools are available for your account."
            : "तुमच्या खात्यासाठी हजेरीची साधने उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default AttendanceDashboard;
