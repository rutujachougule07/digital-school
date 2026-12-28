import React from "react";
import { Link } from "react-router-dom";
import {
  AssignmentInd,
  CalendarMonth,
  Dashboard,
  EventNote,
  MenuBook,
  Timer,
} from "@mui/icons-material";
import "../Student/StudentSectionCards.css";

const timetablePages = [
  {
    path: "/addSubject",
    label: "Add Subject",
    marathiLabel: "विषय जोडा",
    description: "Manage the subjects used in class timetables.",
    marathiDescription: "वर्गाच्या वेळापत्रकातील विषय व्यवस्थापित करा.",
    icon: MenuBook,
  },
  {
    path: "/timetableform",
    label: "Assign Class-Subject",
    marathiLabel: "वर्ग-विषय नियुक्त करा",
    description: "Assign subjects to classes and divisions.",
    marathiDescription: "वर्ग आणि तुकड्यांना विषय नियुक्त करा.",
    icon: AssignmentInd,
  },
  {
    path: "/weekdayform",
    label: "Assign Period",
    marathiLabel: "तास नियुक्त करा",
    description: "Set up periods for the school week.",
    marathiDescription: "शाळेच्या आठवड्यासाठी तास निश्चित करा.",
    icon: Timer,
  },
  {
    path: "/timetableform1",
    label: "Class Timetable",
    marathiLabel: "वर्गाचे वेळापत्रक",
    description: "Create or view a class timetable.",
    marathiDescription: "वर्गाचे वेळापत्रक तयार करा किंवा पहा.",
    icon: CalendarMonth,
  },
  {
    path: "/teachertimetable",
    label: "Teacher's TimeTable",
    marathiLabel: "शिक्षकांचे वेळापत्रक",
    description: "Review timetables assigned to teachers.",
    marathiDescription: "शिक्षकांना दिलेली वेळापत्रके पहा.",
    icon: EventNote,
  },
  {
    path: "/principleform",
    label: "All TimeTable",
    marathiLabel: "सर्व वेळापत्रक",
    description: "View all school timetables together.",
    marathiDescription: "शाळेची सर्व वेळापत्रके एकत्र पहा.",
    icon: Dashboard,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const TimetableDashboard = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availablePages = timetablePages.filter(
    (page) => isAdmin || user?.selectedPages?.includes(page.path)
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {language === "English" ? "SCHOOL MANAGEMENT" : "शाळा व्यवस्थापन"}
        </span>
        <h1>{language === "English" ? "Time Table" : "वेळापत्रक"}</h1>
        <p>
          {language === "English"
            ? "Choose a timetable tool to manage subjects, periods, and schedules."
            : "विषय, तास आणि वेळापत्रक व्यवस्थापित करण्यासाठी साधन निवडा."}
        </p>
      </header>

      {availablePages.length ? (
        <section className="student-section-grid" aria-label="Timetable tools">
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
                    {language === "English" ? page.description : page.marathiDescription}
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
            ? "No timetable tools are available for your account."
            : "तुमच्या खात्यासाठी वेळापत्रकाची साधने उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default TimetableDashboard;
