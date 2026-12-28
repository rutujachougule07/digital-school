import React from "react";
import { Link } from "react-router-dom";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import InventoryIcon from "@mui/icons-material/Inventory";
import "../Student/StudentSectionCards.css";

const inventoryPages = [
  {
    path: "/instock",
    label: "Stock Inward",
    marathiLabel: "आवक साठा",
    description: "Record items received into school inventory.",
    marathiDescription: "शाळेच्या साठ्यात जमा झालेल्या वस्तूंची नोंद करा.",
    icon: ArrowDownwardIcon,
  },
  {
    path: "/outstock",
    label: "Stock Outward",
    marathiLabel: "जावक साठा",
    description: "Record items issued from school inventory.",
    marathiDescription: "शाळेच्या साठ्यातून दिलेल्या वस्तूंची नोंद करा.",
    icon: ArrowUpwardIcon,
  },
  {
    path: "/balancestock",
    label: "Current Stock",
    marathiLabel: "सध्याचा साठा",
    description: "Review the available inventory balance.",
    marathiDescription: "उपलब्ध साठ्याची सद्यस्थिती पहा.",
    icon: InventoryIcon,
  },
];

const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const InventoryDashboard = ({ user }) => {
  const language = localStorage.getItem("language") || "English";
  const isEnglish = language === "English";
  const isAdmin = user?.status === ADMIN_STATUS;
  const availablePages = inventoryPages.filter(
    (page) => isAdmin || user?.selectedPages?.includes(page.path)
  );

  return (
    <main className="main-content-of-page student-section-page">
      <header className="student-section-header">
        <span className="student-section-kicker">
          {isEnglish ? "SCHOOL MANAGEMENT" : "शाळा व्यवस्थापन"}
        </span>
        <h1>{isEnglish ? "Inventory" : "इन्व्हेंटरी"}</h1>
        <p>
          {isEnglish
            ? "Choose an inventory tool to record stock movements and check available items."
            : "साठ्यातील वस्तूंची नोंद आणि उपलब्ध साठा तपासण्यासाठी साधन निवडा."}
        </p>
      </header>

      {availablePages.length ? (
        <section
          className="student-section-grid"
          aria-label={isEnglish ? "Inventory tools" : "इन्व्हेंटरी साधने"}
        >
          {availablePages.map((page) => {
            const Icon = page.icon;
            return (
              <Link className="student-section-card" to={page.path} key={page.path}>
                <span className="student-section-icon">
                  <Icon />
                </span>
                <span className="student-section-copy">
                  <strong>{isEnglish ? page.label : page.marathiLabel}</strong>
                  <span>{isEnglish ? page.description : page.marathiDescription}</span>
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
          {isEnglish
            ? "No inventory tools are available for your account."
            : "तुमच्या खात्यासाठी इन्व्हेंटरीची साधने उपलब्ध नाहीत."}
        </p>
      )}
    </main>
  );
};

export default InventoryDashboard;