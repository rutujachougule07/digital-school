import React, { useMemo, useState } from "react";
import { FaDownload, FaPlus, FaTrash } from "react-icons/fa";
import {
  getClassDivData,
  getDivisionOptions,
} from "../Attendance/attendanceService";
import { saveAptitudeTest } from "./aptitudeStorage";
import { downloadQuestionPaperPdf } from "./examPrint";
import { APTITUDE_CATEGORIES } from "./aptitudeAssessment";
import "./AptitudeTest.css";

const createEmptyQuestion = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  text: "",
  options: ["", "", "", ""],
  marks: "",
  category: "",
});

const emptyOptions = ["", "", "", ""];
const inputStyle = {
  boxSizing: "border-box",
  border: "1px solid #ced4da",
  borderRadius: 6,
  fontSize: 14,
  minHeight: 40,
  padding: "8px 10px",
  width: "100%",
};
const buttonStyle = {
  alignItems: "center",
  backgroundColor: "#176da8",
  border: 0,
  borderRadius: 6,
  color: "#fff",
  cursor: "pointer",
  display: "inline-flex",
  gap: 7,
  justifyContent: "center",
  padding: "10px 14px",
};
const cardStyle = {
  backgroundColor: "#fff",
  borderRadius: 12,
  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  marginBottom: 18,
  padding: 20,
};

const AptitudeTest = () => {
  const language = localStorage.getItem("language") || "English";
  const label = (english, marathi) =>
    language === "English" ? english : marathi;
  const udiseNumber = localStorage.getItem("udiseNumber");
  const classData = useMemo(() => getClassDivData(), []);
  const [form, setForm] = useState({
    testName: "",
    className: "",
    division: "",
    examDate: "",
    durationMinutes: "",
    instructions: "",
  });
  const [questionDraft, setQuestionDraft] = useState(createEmptyQuestion);
  const [questions, setQuestions] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const divisions = getDivisionOptions(form.className, classData.divisions);
  const totalMarks = questions.reduce(
    (total, question) => total + (Number(question.marks) || 0),
    0
  );

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const updateOption = (index, value) => {
    setQuestionDraft((current) => ({
      ...current,
      options: (current.options || emptyOptions).map((option, optionIndex) =>
        optionIndex === index ? value : option
      ),
    }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const addQuestion = () => {
    const text = questionDraft.text.trim();
    const marks = Number(questionDraft.marks);
    const options = (questionDraft.options || emptyOptions).map((option) =>
      option.trim()
    );

    if (!text || !Number.isFinite(marks) || marks <= 0 || !questionDraft.category) {
      setErrorMessage(label(
        "Enter the question, aptitude category, and a positive mark value.",
        "प्रश्न, क्षमता प्रकार आणि शून्यापेक्षा जास्त गुण भरा."
      ));
      return;
    }
    if (options.some((option) => !option)) {
      setErrorMessage(label(
        "Enter all four options for the question.",
        "प्रश्नासाठी चारही पर्याय भरा."
      ));
      return;
    }

    setQuestions((current) => [
      ...current,
      { ...questionDraft, text, marks, options },
    ]);
    setQuestionDraft(createEmptyQuestion());
    setErrorMessage("");
    setSuccessMessage("");
  };

  const buildTest = () => ({
    testName: form.testName.trim(),
    className: form.className || "All Classes",
    division: form.division || "All Divisions",
    subject: "Career Guidance",
    examDate: form.examDate,
    durationMinutes: Number(form.durationMinutes) || "",
    totalMarks,
    instructions: form.instructions.trim(),
    questions: questions.map((question) => ({
      ...question,
      type: "MCQ",
    })),
  });

  const validateTest = () => {
    if (!form.testName.trim() || questions.length === 0) {
      setErrorMessage(label(
        "Enter a test name and add at least one complete question.",
        "चाचणीचे नाव भरा आणि किमान एक पूर्ण प्रश्न जोडा."
      ));
      return false;
    }
    return true;
  };

  const saveTest = () => {
    setErrorMessage("");
    setSuccessMessage("");
    if (!validateTest()) return;

    try {
      saveAptitudeTest(udiseNumber, buildTest());
      setSuccessMessage(label(
        "Aptitude test saved and available in the report section.",
        "क्षमता चाचणी जतन केली आहे; ती अहवाल विभागात उपलब्ध आहे."
      ));
    } catch (error) {
      console.error("Unable to save aptitude test:", error);
      setErrorMessage(label(
        "Aptitude test could not be saved in this browser.",
        "या ब्राउझरमध्ये क्षमता चाचणी जतन करता आली नाही."
      ));
    }
  };

  const downloadTest = () => {
    setErrorMessage("");
    setSuccessMessage("");
    if (!validateTest()) return;
    try {
      downloadQuestionPaperPdf(buildTest());
      setSuccessMessage(label(
        "Aptitude test PDF downloaded.",
        "क्षमता चाचणीची PDF डाउनलोड झाली."
      ));
    } catch (error) {
      console.error("Unable to download aptitude test:", error);
      setErrorMessage(label(
        "Aptitude test PDF could not be downloaded.",
        "क्षमता चाचणीची PDF डाउनलोड करता आली नाही."
      ));
    }
  };

  const removeQuestion = (questionId) => {
    setQuestions((current) =>
      current.filter((question) => question.id !== questionId)
    );
    setSuccessMessage("");
  };

  return (
    <main className="main-content-of-page" style={{ paddingBottom: 30 }}>
      <h2 style={pageHeadingStyle}>
        {label("Career Guidance Aptitude Test", "करिअर मार्गदर्शन क्षमता चाचणी")}
      </h2>

      <section style={cardStyle}>
        <h3 style={sectionHeadingStyle}>
          {label("Test Information", "चाचणीची माहिती")}
        </h3>
        <div style={formGridStyle}>
          <FormField label={label("Test Name", "चाचणीचे नाव")}>
            <input
              name="testName"
              value={form.testName}
              onChange={updateForm}
              style={inputStyle}
            />
          </FormField>
          <FormField label={label("Class (optional)", "वर्ग (पर्यायी)")}>
            <select
              name="className"
              value={form.className}
              onChange={(event) => {
                setForm((current) => ({
                  ...current,
                  className: event.target.value,
                  division: "",
                }));
              }}
              style={inputStyle}
            >
              <option value="">{label("All Classes", "सर्व वर्ग")}</option>
              {classData.classes.map((className) => (
                <option key={className} value={className}>{className}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Division (optional)", "तुकडी (पर्यायी)")}>
            <select
              name="division"
              value={form.division}
              onChange={updateForm}
              disabled={!form.className}
              style={inputStyle}
            >
              <option value="">{label("All Divisions", "सर्व तुकड्या")}</option>
              {divisions.map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Exam Date (optional)", "परीक्षेची तारीख (पर्यायी)")}>
            <input
              type="date"
              name="examDate"
              value={form.examDate}
              onChange={updateForm}
              style={inputStyle}
            />
          </FormField>
          <FormField label={label("Duration in minutes (optional)", "कालावधी मिनिटांत (पर्यायी)")}>
            <input
              type="number"
              min="1"
              name="durationMinutes"
              value={form.durationMinutes}
              onChange={updateForm}
              style={inputStyle}
            />
          </FormField>
          <FormField label={label("Total Marks", "एकूण गुण")}>
            <input
              type="number"
              value={totalMarks}
              readOnly
              style={{ ...inputStyle, background: "#f1f3f5" }}
            />
          </FormField>
          <FormField label={label("Instructions", "सूचना")}>
            <textarea
              name="instructions"
              rows="3"
              value={form.instructions}
              onChange={updateForm}
              style={{ ...inputStyle, height: "auto", resize: "vertical" }}
            />
          </FormField>
        </div>
      </section>

      <section style={cardStyle}>
        <h3 style={sectionHeadingStyle}>{label("MCQ Questions", "बहुपर्यायी प्रश्न")}</h3>
        <div style={formGridStyle}>
          <FormField label={label("Question", "प्रश्न")}>
            <textarea
              name="text"
              rows="3"
              value={questionDraft.text}
              onChange={(event) =>
                setQuestionDraft((current) => ({
                  ...current,
                  text: event.target.value,
                }))
              }
              style={{ ...inputStyle, height: "auto", resize: "vertical" }}
            />
          </FormField>
          <FormField label={label("Aptitude Category", "क्षमता प्रकार")}>
            <select
              value={questionDraft.category}
              onChange={(event) =>
                setQuestionDraft((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
              style={inputStyle}
            >
              <option value="">{label("Select a category", "क्षमता प्रकार निवडा")}</option>
              {APTITUDE_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Marks", "गुण")}>
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={questionDraft.marks}
              onChange={(event) =>
                setQuestionDraft((current) => ({
                  ...current,
                  marks: event.target.value,
                }))
              }
              style={inputStyle}
            />
          </FormField>
        </div>
        <div style={{ color: "#495057", display: "grid", fontWeight: 600, gap: 6, marginBottom: 16 }}>
          <span>{label("Options (all four required)", "पर्याय (चारही आवश्यक)")}</span>
          <div style={optionsGridStyle}>
            {(questionDraft.options || emptyOptions).map((option, index) => (
              <input
                key={index}
                aria-label={`${label("Option", "पर्याय")} ${String.fromCharCode(65 + index)}`}
                placeholder={`${label("Option", "पर्याय")} ${String.fromCharCode(65 + index)}`}
                value={option}
                onChange={(event) => updateOption(index, event.target.value)}
                style={inputStyle}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={addQuestion}
          className="aptitude-test-add-button"
          style={buttonStyle}
        >
          <FaPlus /> {label("Add Question", "प्रश्न जोडा")}
        </button>

        {questions.length > 0 && (
          <div style={{ marginTop: 16, overflowX: "auto" }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={tableHeaderStyle}>{label("Question", "प्रश्न")}</th>
                  <th style={tableHeaderStyle}>{label("Category", "क्षमता प्रकार")}</th>
                  <th style={tableHeaderStyle}>{label("Options", "पर्याय")}</th>
                  <th style={tableHeaderStyle}>{label("Marks", "गुण")}</th>
                  <th style={tableHeaderStyle}>{label("Action", "कृती")}</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((question, index) => (
                  <tr key={question.id}>
                    <td style={tableCellStyle}>{index + 1}. {question.text}</td>
                    <td style={tableCellStyle}>
                      {APTITUDE_CATEGORIES.find(
                        (category) => category.id === question.category
                      )?.name || label("Not categorized", "प्रकार निवडलेला नाही")}
                    </td>
                    <td style={tableCellStyle}>{question.options.join(" | ")}</td>
                    <td style={tableCellStyle}>{question.marks}</td>
                    <td style={tableCellStyle}>
                      <button
                        type="button"
                        aria-label={label("Remove question", "प्रश्न काढा")}
                        onClick={() => removeQuestion(question.id)}
                        style={{ ...buttonStyle, backgroundColor: "#c74747" }}
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {errorMessage && <p role="alert" style={messageStyle.error}>{errorMessage}</p>}
        {successMessage && <p role="status" style={messageStyle.success}>{successMessage}</p>}
        <div className="aptitude-test-actions">
          <button
            type="button"
            onClick={saveTest}
            style={{ ...buttonStyle, backgroundColor: "#218838" }}
          >
            {label("Save Test for Reports", "अहवालासाठी चाचणी जतन करा")}
          </button>
          <button
            type="button"
            onClick={downloadTest}
            style={buttonStyle}
          >
            <FaDownload /> {label("Download Aptitude Test PDF", "क्षमता चाचणी PDF डाउनलोड करा")}
          </button>
        </div>
      </section>
    </main>
  );
};

const FormField = ({ label, children }) => (
  <label style={{ color: "#495057", display: "grid", fontWeight: 600, gap: 6 }}>
    <span>{label}</span>
    {children}
  </label>
);

const pageHeadingStyle = {
  backgroundColor: "#176da8",
  borderRadius: 10,
  color: "#fff",
  marginBottom: 20,
  padding: 12,
  textAlign: "center",
};
const sectionHeadingStyle = {
  borderBottom: "1px solid #e6e9ec",
  color: "#164f85",
  fontSize: 19,
  margin: "0 0 16px",
  paddingBottom: 10,
};
const formGridStyle = {
  display: "grid",
  gap: 14,
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  marginBottom: 16,
};
const optionsGridStyle = {
  display: "grid",
  gap: 8,
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
};
const tableStyle = {
  borderCollapse: "collapse",
  minWidth: 650,
  width: "100%",
};
const tableHeaderStyle = {
  backgroundColor: "#eaf2f8",
  border: "1px solid #d5dce1",
  padding: 9,
  textAlign: "left",
};
const tableCellStyle = {
  border: "1px solid #d5dce1",
  padding: 8,
  verticalAlign: "top",
};
const messageStyle = {
  error: { color: "#b02a37", marginBottom: 12 },
  success: { color: "#198754", marginBottom: 12 },
};

export default AptitudeTest;
