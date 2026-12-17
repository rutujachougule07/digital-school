import React from "react";
import { Link } from "react-router-dom";
import {
  Assessment,
  Badge,
  BarChart,
  Description,
  MonitorWeight,
  ReceiptLong,
  Summarize,
  TrendingUp,
} from "@mui/icons-material";
import "./StudentSectionCards.css";

const reports = [
  {
    path: "/all-student-report",
    label: "Student Report",
    marathiLabel: "विद्यार्थी अहवाल",
    description: "View and print student information reports.",
    marathiDescription: "विद्यार्थ्यांची माहिती अहवाल पहा आणि प्रिंट करा.",
    icon: Summarize,
  },
  {
    path: "/leaving-certificate",
    label: "Leaving Certificate",
    marathiLabel: "शाळा सोडल्याचा दाखला",
    description: "Prepare and print student leaving certificates.",
    marathiDescription: "विद्यार्थ्यांचे शाळा सोडल्याचे दाखले तयार करा आणि प्रिंट करा.",
    icon: ReceiptLong,
  },
  {
    path: "/bonafide",
    label: "Bonafide",
    marathiLabel: "बोनाफाईड",
    description: "Generate bonafide certificates for students.",
    marathiDescription: "विद्यार्थ्यांसाठी बोनाफाईड प्रमाणपत्र तयार करा.",
    icon: Description,
  },
  {
    path: "/nirgam",
    label: "Nirgam Report",
    marathiLabel: "निर्गम उतारा",
    description: "View and print student Nirgam records.",
    marathiDescription: "विद्यार्थ्यांचे निर्गम उतारे पहा आणि प्रिंट करा.",
    icon: ReceiptLong,
  },
  {
    path: "/outwordReg",
    label: "Outward Report",
    marathiLabel: "जावक उतारा",
    description: "Manage and view school outward records.",
    marathiDescription: "शाळेच्या जावक नोंदी व्यवस्थापित करा आणि पहा.",
    icon: ReceiptLong,
  },
  {
    path: "/caste-report",
    label: "Caste Report",
    marathiLabel: "जात अहवाल",
    description: "View student records by caste.",
    marathiDescription: "जातीनुसार विद्यार्थ्यांच्या नोंदी पहा.",
    icon: Assessment,
  },
  {
    path: "/minority-report",
    label: "Minority Report",
    marathiLabel: "अल्पसंख्याक अहवाल",
    description: "View student minority-category records.",
    marathiDescription: "अल्पसंख्याक प्रवर्गातील विद्यार्थ्यांच्या नोंदी पहा.",
    icon: BarChart,
  },
  {
    path: "/agewisereport",
    label: "Age Report",
    marathiLabel: "वय अहवाल",
    description: "View student records by age.",
    marathiDescription: "वयानुसार विद्यार्थ्यांच्या नोंदी पहा.",
    icon: TrendingUp,
  },
  {
    path: "/IdCard",
    label: "ID Card",
    marathiLabel: "ओळखपत्र",
    description: "Create and print student identity cards.",
    marathiDescription: "विद्यार्थ्यांची ओळखपत्रे तयार करा आणि प्रिंट करा.",
    icon: Badge,
  },
  {
    path: "/generalregister",
    label: "General Register 1",
    marathiLabel: "जनरल रजि.१",
    description: "View and print the student general register.",
    marathiDescription: "विद्यार्थ्यांचे जनरल रजिस्टर पहा आणि प्रिंट करा.",
    icon: ReceiptLong,
  },
  {
    path: "/stdpersonaldata",
    label: "Height/Weight",
    marathiLabel: "वजन/उंची",
    description: "View and maintain student height and weight records.",
    marathiDescription: "विद्यार्थ्यांची उंची आणि वजनाच्या नोंदी पहा आणि सांभाळा.",
    icon: MonitorWeight,
  },
  {
    path: "/certificates",
    label: "Certificate",
    marathiLabel: "प्रमाणपत्र",
    description: "Create and print student certificates.",
    marathiDescription: "विद्यार्थ्यांची प्रमाणपत्रे तयार करा आणि प्रिंट करा.",
    icon: Description,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const StudentReports = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availableReports = reports.filter(
    (report) => isAdmin || user?.selectedPages?.includes(report.path)
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {language === "English" ? "STUDENT MANAGEMENT" : "विद्यार्थी व्यवस्थापन"}
        </span>
        <h1>{language === "English" ? "Student Reports" : "विद्यार्थी अहवाल"}</h1>
        <p>
          {language === "English"
            ? "Choose a report or certificate to view, create, or print."
            : "अहवाल किंवा प्रमाणपत्र पाहण्यासाठी, तयार करण्यासाठी किंवा प्रिंट करण्यासाठी निवडा."}
        </p>
      </header>

      {availableReports.length ? (
        <section className="student-section-grid" aria-label="Student reports">
          {availableReports.map((report) => {
            const Icon = report.icon;
            return (
              <Link className="student-section-card" to={report.path} key={report.path}>
                <span className="student-section-icon">
                  <Icon />
                </span>
                <span className="student-section-copy">
                  <strong>
                    {language === "English" ? report.label : report.marathiLabel}
                  </strong>
                  <span>
                    {language === "English"
                      ? report.description
                      : report.marathiDescription}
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
            ? "No student reports are available for your account."
            : "तुमच्या खात्यासाठी विद्यार्थी अहवाल उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default StudentReports;
