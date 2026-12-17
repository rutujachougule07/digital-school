import React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Visibility } from "@mui/icons-material";

export const HPC_CLASS1_PAGE_SEQUENCE = [
  {
    route: "/hpc-introduction",
    title: "Student Introduction & General Info",
    marathiTitle: "विद्यार्थ्याचा परिचय व सामान्य माहिती",
  },
  {
    route: "/hpc-surroundings",
    title: "Myself and My Surroundings",
    marathiTitle: "मी आणि माझे आजूबाजूचे",
  },
  {
    route: "/hpc-physical-health",
    title: "Physical and Health Development",
    marathiTitle: "शारीरिक आणि आरोग्य विकास",
  },
  {
    route: "/hpc-social-emotional",
    title: "Social, Emotional & Ethical",
    marathiTitle: "सामाजिक, भावनिक आणि नैतिक विकास",
  },
  {
    route: "/hpc-cognitive",
    title: "Cognitive Development",
    marathiTitle: "बोधात्मक विकास",
  },
  {
    route: "/hpc-language-literacy",
    title: "Language and Literacy",
    marathiTitle: "भाषा आणि साक्षरता विकास",
  },
  {
    route: "/hpc-creativity-cultural",
    title: "Creativity and Cultural",
    marathiTitle: "सर्जनशीलता आणि सांस्कृतिक विकास",
  },
  {
    route: "/hpc-positive-learning",
    title: "Positive Learning Habits",
    marathiTitle: "सकारात्मक अध्ययन सवयी",
  },
  {
    route: "/hpc-development-assessment",
    title: "Development Area Assessment",
    marathiTitle: "विकास क्षेत्र मूल्यांकन",
  },
  {
    route: "/hpc-academic-summary",
    title: "Academic Year Summary",
    marathiTitle: "शैक्षणिक वर्ष सारांश",
  },
  {
    route: "/hpc-annual-feedback",
    title: "Annual Comprehensive Feedback",
    marathiTitle: "वार्षिक सर्वसमावेशक अभिप्राय",
  },
  {
    route: "/hpc-my-records",
    title: "My Records",
    marathiTitle: "माझ्या नोंदी",
  },
];

/** Page-to-page Previous / Next / Preview navigation bar for Class 1 HPC section pages. */
const HpcClass1PageNav = ({
  currentRoute,
  stageId,
  classNumber,
  studentKey,
  academicYear,
  studentName = "",
  language = "English",
}) => {
  const navigate = useNavigate();
  const idx = HPC_CLASS1_PAGE_SEQUENCE.findIndex(
    (item) => item.route === currentRoute
  );
  if (idx === -1) return null;

  const prev = idx > 0 ? HPC_CLASS1_PAGE_SEQUENCE[idx - 1] : null;
  const next =
    idx < HPC_CLASS1_PAGE_SEQUENCE.length - 1
      ? HPC_CLASS1_PAGE_SEQUENCE[idx + 1]
      : null;

  const buildUrl = (baseRoute) =>
    `${baseRoute}/${stageId}/${classNumber}/${encodeURIComponent(
      decodeURIComponent(studentKey || "")
    )}?academicYear=${encodeURIComponent(
      academicYear || ""
    )}&studentName=${encodeURIComponent(studentName || "")}`;

  return (
    <nav
      className="hpc-class1-page-nav hpc-no-print"
      aria-label="Class 1 HPC page-to-page navigation"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        marginTop: "14px",
        padding: "10px 14px",
        borderRadius: "10px",
        border: "1px solid #c2d9f0",
        background: "#f4f8fd",
      }}
    >
      <button
        type="button"
        className="hpc-secondary-action"
        disabled={!prev}
        onClick={() => prev && navigate(buildUrl(prev.route))}
      >
        <ChevronLeft />
        {prev
          ? `${language === "English" ? "Previous Page" : "मागील पृष्ठ"}: ${
              language === "English" ? prev.title : prev.marathiTitle
            }`
          : language === "English"
            ? "Previous Page"
            : "मागील पृष्ठ"}
      </button>

      <select
        aria-label="Jump to HPC section"
        value={currentRoute}
        onChange={(e) => navigate(buildUrl(e.target.value))}
        style={{
          padding: "8px 10px",
          borderRadius: "8px",
          border: "1px solid #b5d0ec",
          color: "#123e6e",
          fontWeight: 600,
          background: "#ffffff",
          maxWidth: "320px",
        }}
      >
        {HPC_CLASS1_PAGE_SEQUENCE.map((item, i) => (
          <option key={item.route} value={item.route}>
            {i + 1} / {HPC_CLASS1_PAGE_SEQUENCE.length} —{" "}
            {language === "English" ? item.title : item.marathiTitle}
          </option>
        ))}
      </select>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {next ? (
          <button
            type="button"
            className="hpc-primary-action"
            onClick={() => navigate(buildUrl(next.route))}
          >
            {language === "English" ? "Next Page" : "पुढील पृष्ठ"}:{" "}
            {language === "English" ? next.title : next.marathiTitle}
            <ChevronRight />
          </button>
        ) : (
          <button
            type="button"
            className="hpc-primary-action"
            onClick={() => navigate(buildUrl("/hpc-preview"))}
          >
            <Visibility />
            {language === "English" ? "Open Full Preview" : "संपूर्ण पूर्वावलोकन"}
          </button>
        )}
      </div>
    </nav>
  );
};

export default HpcClass1PageNav;
