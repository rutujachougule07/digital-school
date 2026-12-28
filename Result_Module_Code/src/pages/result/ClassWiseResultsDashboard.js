import React from "react";
import { Link } from "react-router-dom";
import {
  Assessment,
  School,
  WorkspacePremium,
} from "@mui/icons-material";
import "./ClassWiseResultsDashboard.css";

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const resultClasses = [
  {
    path: "/boardresult",
    label: "5th & 8th Result",
    marathiLabel: "५वी आणि ८वी निकाल",
    description: "View results for classes 5 and 8.",
    marathiDescription: "इयत्ता ५वी आणि ८वीचे निकाल पहा.",
    icon: School,
  },
  {
    path: "/combinedresult9th10th",
    label: "9th & 10th Result",
    marathiLabel: "९वी आणि १०वी निकाल",
    description: "View combined results for classes 9 and 10.",
    marathiDescription: "इयत्ता ९वी आणि १०वीचे एकत्रित निकाल पहा.",
    icon: Assessment,
  },
  {
    path: "/resultssc",
    label: "SSC Result",
    marathiLabel: "SSC निकाल",
    description: "Open the SSC result section.",
    marathiDescription: "SSC निकाल विभाग उघडा.",
    icon: WorkspacePremium,
  },
  {
    path: "/resulthsc",
    label: "HSC Result",
    marathiLabel: "HSC निकाल",
    description: "Open the HSC result section.",
    marathiDescription: "HSC निकाल विभाग उघडा.",
    icon: WorkspacePremium,
  },
];

const ClassWiseResultsDashboard = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availableClasses = resultClasses.filter(
    (resultClass) =>
      isAdmin || user?.selectedPages?.includes(resultClass.path)
  );

  return (
    <main className="main-content-of-page class-wise-results-page">
      <header className="class-wise-results-header">
        <span className="class-wise-results-kicker">
          {language === "English" ? "RESULT MANAGEMENT" : "निकाल व्यवस्थापन"}
        </span>
        <h1>
          {language === "English" ? "Class Wise Results" : "वर्गनिहाय निकाल"}
        </h1>
        <p>
          {language === "English"
            ? "Choose a class or result category to view its results."
            : "निकाल पाहण्यासाठी वर्ग किंवा निकाल विभाग निवडा."}
        </p>
      </header>

      {availableClasses.length > 0 ? (
        <section className="class-wise-results-grid" aria-label="Result categories">
          {availableClasses.map((resultClass) => {
            const Icon = resultClass.icon;
            return (
              <Link
                className="class-wise-result-card"
                to={resultClass.path}
                key={resultClass.path}
              >
                <span className="class-wise-result-icon">
                  <Icon />
                </span>
                <span className="class-wise-result-copy">
                  <strong>
                    {language === "English"
                      ? resultClass.label
                      : resultClass.marathiLabel}
                  </strong>
                  <span>
                    {language === "English"
                      ? resultClass.description
                      : resultClass.marathiDescription}
                  </span>
                </span>
                <span className="class-wise-result-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </section>
      ) : (
        <p className="class-wise-results-empty">
          {language === "English"
            ? "No class-wise result sections are available for your account."
            : "तुमच्या खात्यासाठी वर्गनिहाय निकाल विभाग उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default ClassWiseResultsDashboard;
