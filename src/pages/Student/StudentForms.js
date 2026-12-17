import React from "react";
import { Link } from "react-router-dom";
import { DynamicForm, Assignment, Description } from "@mui/icons-material";
import "./StudentSectionCards.css";

const forms = [
  {
    path: "/admission-details",
    label: "Admission Forms",
    marathiLabel: "प्रवेश फॉर्म",
    description: "Create and manage student admission forms.",
    marathiDescription: "विद्यार्थ्यांचे प्रवेश फॉर्म तयार करा आणि व्यवस्थापित करा.",
    icon: DynamicForm,
  },
  {
    path: "/shifaras-form",
    label: "Shifaras Form",
    marathiLabel: "शिफारस फॉर्म",
    description: "Prepare student recommendation forms.",
    marathiDescription: "विद्यार्थ्यांचे शिफारस फॉर्म तयार करा.",
    icon: Assignment,
  },
  {
    path: "/form-15a",
    label: "Form 15A",
    marathiLabel: "फॉर्म १५ए",
    description: "Create and print Form 15A.",
    marathiDescription: "फॉर्म १५ए तयार करा आणि प्रिंट करा.",
    icon: Description,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const StudentForms = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availableForms = forms.filter(
    (form) => isAdmin || user?.selectedPages?.includes(form.path)
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {language === "English" ? "STUDENT MANAGEMENT" : "विद्यार्थी व्यवस्थापन"}
        </span>
        <h1>{language === "English" ? "Student Forms" : "विद्यार्थी फॉर्म"}</h1>
        <p>
          {language === "English"
            ? "Choose an admission or document form."
            : "प्रवेश किंवा कागदपत्राचा फॉर्म निवडा."}
        </p>
      </header>

      {availableForms.length ? (
        <section className="student-section-grid" aria-label="Student forms">
          {availableForms.map((form) => {
            const Icon = form.icon;
            return (
              <Link className="student-section-card" to={form.path} key={form.path}>
                <span className="student-section-icon">
                  <Icon />
                </span>
                <span className="student-section-copy">
                  <strong>
                    {language === "English" ? form.label : form.marathiLabel}
                  </strong>
                  <span>
                    {language === "English"
                      ? form.description
                      : form.marathiDescription}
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
            ? "No student forms are available for your account."
            : "तुमच्या खात्यासाठी विद्यार्थी फॉर्म उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default StudentForms;
