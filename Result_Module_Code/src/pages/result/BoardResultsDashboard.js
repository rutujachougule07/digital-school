import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Assessment,
  BorderColor,
  Grade,
  School,
  TrendingUp,
} from "@mui/icons-material";
import "./BoardResultsDashboard.css";

const resultSections = [
  {
    id: "icse",
    name: "ICSE Result",
    marathiName: "ICSE निकाल",
    description: "Open ICSE marks, results, and report tools.",
    marathiDescription: "ICSE गुण, निकाल आणि अहवालाची साधने उघडा.",
    icon: School,
    routes: [
      { path: "/IcseMarkRegisteration", label: "Mark Registration", marathiLabel: "गुण नोंदणी" },
      { path: "/IcseResult", label: "ICSE Result", marathiLabel: "ICSE निकाल" },
      { path: "/IcseSubjectWise", label: "Subject-wise Results", marathiLabel: "विषयनिहाय निकाल" },
      { path: "/IcseGradeWise", label: "Grade-wise Results", marathiLabel: "श्रेणीनिहाय निकाल" },
      { path: "/Icse", label: "Prelims Result", marathiLabel: "प्रिलिम्स निकाल" },
      { path: "/prgReportwtd", label: "View Report", marathiLabel: "अहवाल पहा" },
      { path: "/promote", label: "Promote Students", marathiLabel: "विद्यार्थी बढती" },
    ],
  },
  {
    id: "cbse",
    name: "CBSE Result",
    marathiName: "CBSE निकाल",
    description: "Open CBSE marks, results, and report tools.",
    marathiDescription: "CBSE गुण, निकाल आणि अहवालाची साधने उघडा.",
    icon: Assessment,
    routes: [
      { path: "/cbsemarkentery", label: "Mark Registration", marathiLabel: "गुण नोंदणी" },
      { path: "/cbsehsresult", label: "High-school Result", marathiLabel: "माध्यमिक निकाल" },
      { path: "/cbseresult", label: "Primary Result", marathiLabel: "प्राथमिक निकाल" },
      { path: "/preprimary", label: "Pre-Primary Result", marathiLabel: "पूर्व-प्राथमिक निकाल" },
      { path: "/cbsesubjectcwise", label: "Subject-wise Result", marathiLabel: "विषयनिहाय निकाल" },
      { path: "/promote", label: "Promote Students", marathiLabel: "विद्यार्थी बढती" },
    ],
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const icons = [BorderColor, Assessment, Assessment, Grade, TrendingUp, Assessment, TrendingUp];

const BoardResultsDashboard = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const isAdmin = user?.status === ADMIN_STATUS;
  const availableSections = resultSections
    .map((section) => ({
      ...section,
      routes: section.routes.filter(
        (route) => isAdmin || user?.selectedPages?.includes(route.path)
      ),
    }))
    .filter((section) => section.routes.length > 0);
  const selectedSection = availableSections.find(
    (section) => section.id === selectedSectionId
  );

  return (
    <main className="main-content-of-page board-results-page">
      <header className="board-results-header">
        <span className="board-results-kicker">
          {language === "English" ? "RESULT MANAGEMENT" : "निकाल व्यवस्थापन"}
        </span>
        <h1>{language === "English" ? "Board Results" : "बोर्ड निकाल"}</h1>
        <p>
          {language === "English"
            ? "Choose an ICSE or CBSE result tool."
            : "ICSE किंवा CBSE निकालाचे साधन निवडा."}
        </p>
      </header>

      {availableSections.length ? (
        <>
          <div className="board-results-tabs" role="tablist" aria-label="Board types">
            {availableSections.map((section) => (
              <button
                className={`board-results-tab ${selectedSectionId === section.id ? "active" : ""}`}
                id={`tab-${section.id}`}
                type="button"
                role="tab"
                aria-selected={selectedSectionId === section.id}
                aria-controls={`panel-${section.id}`}
                key={section.name}
                onClick={() => setSelectedSectionId(section.id)}
              >
                <span className="board-results-tab-icon">
                  <section.icon />
                </span>
                <span className="board-results-tab-copy">
                  <strong>
                    {language === "English" ? section.name : section.marathiName}
                  </strong>
                  <span>
                    {language === "English"
                      ? section.description
                      : section.marathiDescription}
                  </span>
                </span>
                <span className="board-results-tab-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </button>
            ))}
          </div>

          {availableSections.map((section) => (
            <section
              className="board-results-panel"
              id={`panel-${section.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${section.id}`}
              hidden={selectedSectionId !== section.id}
              key={section.id}
            >
              <h2>{language === "English" ? section.name : section.marathiName}</h2>
              <div className="board-results-links">
                {section.routes.map((route, index) => {
                  const Icon = icons[index % icons.length];
                  return (
                    <Link className="board-results-link" to={route.path} key={`${section.id}-${route.path}`}>
                      <Icon />
                      <span>
                        {language === "English" ? route.label : route.marathiLabel}
                      </span>
                      <span className="board-results-arrow" aria-hidden="true">&rarr;</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
          {!selectedSection && (
            <p className="board-results-empty">
              {language === "English"
                ? "Choose ICSE or CBSE to see its result sections."
                : "निकालाचे विभाग पाहण्यासाठी ICSE किंवा CBSE निवडा."}
            </p>
          )}
        </>
      ) : (
        <p className="board-results-empty">
          {language === "English"
            ? "No board result tools are available for your account."
            : "तुमच्या खात्यासाठी बोर्ड निकाल साधने उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default BoardResultsDashboard;
