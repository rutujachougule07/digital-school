import React from "react";
import { Link } from "react-router-dom";
import {
  Assessment,
  CardMembership,
  MonitorHeart,
  Restaurant,
} from "@mui/icons-material";
import "../Student/StudentSectionCards.css";

const reports = [
  {
    path: "/eggandbananaReport",
    label: "Egg/Banana Report",
    marathiLabel: "अंडी/केळी अहवाल",
    description: "Review egg and banana distribution records.",
    marathiDescription: "अंडी आणि केळी वाटपाच्या नोंदी तपासा.",
    icon: Assessment,
  },
  {
    path: "/chavreport",
    label: "Taste Report",
    marathiLabel: "चव अहवाल",
    description: "Review meal taste feedback records.",
    marathiDescription: "आहाराच्या चव अभिप्रायाच्या नोंदी तपासा.",
    icon: Restaurant,
  },
  {
    path: "/BMIReport",
    label: "BMI Report",
    marathiLabel: "BMI अहवाल",
    description: "View student BMI calculations and records.",
    marathiDescription: "विद्यार्थ्यांची BMI गणना आणि नोंदी पहा.",
    icon: MonitorHeart,
  },
  {
    path: "/certificate",
    label: "Certificate",
    marathiLabel: "प्रमाणपत्र",
    description: "Create and print MDM certificates.",
    marathiDescription: "MDM प्रमाणपत्रे तयार करा आणि प्रिंट करा.",
    icon: CardMembership,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const MdmReports = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availableReports = reports.filter(
    (report) => isAdmin || user?.selectedPages?.includes(report.path)
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {language === "English" ? "MID-DAY MEAL" : "पोषण आहार"}
        </span>
        <h1>{language === "English" ? "MDM Reports" : "MDM अहवाल"}</h1>
        <p>
          {language === "English"
            ? "Choose an MDM report or certificate."
            : "MDM अहवाल किंवा प्रमाणपत्र निवडा."}
        </p>
      </header>

      {availableReports.length ? (
        <section className="student-section-grid" aria-label="MDM reports">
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
            ? "No MDM reports are available for your account."
            : "तुमच्या खात्यासाठी MDM अहवाल उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default MdmReports;
