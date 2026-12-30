import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaDownload, FaPlus, FaSave, FaTrash } from "react-icons/fa";
import {
  getClassDivData,
  getDivisionOptions,
} from "../Attendance/attendanceService";
import {
  getExamTestGroup,
  getExamTestsForClassDivision,
  saveExamTest,
} from "./testStorage";
import { downloadQuestionPaperPdf } from "./examPrint";
import "./TeacherAndQuestionForm.css";

const createEmptyQuestion = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  type: "MCQ",
  text: "",
  options: ["", "", "", ""],
  marks: "",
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

const TeacherAndQuestionForm = () => {
  const language = localStorage.getItem("language") || "English";
  const label = useCallback(
    (english, marathi) => (language === "English" ? english : marathi),
    [language]
  );
  const udiseNumber = localStorage.getItem("udiseNumber");
  const classData = useMemo(() => getClassDivData(), []);
  const [form, setForm] = useState({
    testName: "",
    className: "",
    division: "",
    subject: "",
    examDate: "",
    durationMinutes: "",
    instructions: "",
  });
  const [questions, setQuestions] = useState([]);
  const [previousTests, setPreviousTests] = useState([]);
  const [questionDraft, setQuestionDraft] = useState(createEmptyQuestion);
  const [savedTestIdentity, setSavedTestIdentity] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const divisions = getDivisionOptions(form.className, classData.divisions);
  const totalMarks = questions.reduce(
    (total, question) => total + (Number(question.marks) || 0),
    0
  );

  const loadPreviousTests = useCallback(() => {
    if (!form.className || !form.division) {
      setPreviousTests([]);
      return;
    }

    try {
      const tests = getExamTestsForClassDivision(
        udiseNumber,
        form.className,
        form.division
      ).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setPreviousTests(tests);
    } catch (error) {
      console.error("Unable to load previous class tests:", error);
      setPreviousTests([]);
      setErrorMessage(label(
        "Previous test records could not be read from this browser.",
        "या ब्राउझरमधील मागील चाचणी नोंदी वाचता आल्या नाहीत."
      ));
    }
  }, [form.className, form.division, label, udiseNumber]);

  useEffect(() => {
    loadPreviousTests();
  }, [loadPreviousTests]);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleClassChange = (event) => {
    setForm((current) => ({
      ...current,
      className: event.target.value,
      division: "",
    }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleQuestionChange = (event) => {
    const { name, value } = event.target;
    setQuestionDraft((current) => ({ ...current, [name]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const updateQuestionOption = (index, value) => {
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
    const questionType = questionDraft.type || "MCQ";
    if (!text || !Number.isFinite(marks) || marks <= 0) {
      setErrorMessage(label(
        "Enter the question and a positive mark value.",
        "प्रश्न आणि शून्यापेक्षा जास्त गुण भरा."
      ));
      return;
    }

    const options =
      questionType === "MCQ"
        ? (questionDraft.options || emptyOptions).map((option) => option.trim())
        : [];
    if (questionType === "MCQ" && options.some((option) => !option)) {
      setErrorMessage(label(
        "Enter all four options for an MCQ.",
        "बहुपर्यायी प्रश्नासाठी चारही पर्याय भरा."
      ));
      return;
    }

    setQuestions((current) => [
      ...current,
      { ...questionDraft, type: questionType, text, marks, options },
    ]);
    setQuestionDraft(createEmptyQuestion());
    setErrorMessage("");
    setSuccessMessage("");
  };

  const removeQuestion = (questionId) => {
    setQuestions((current) =>
      current.filter((question) => question.id !== questionId)
    );
    setSuccessMessage("");
  };

  const buildTest = () => ({
    testName: form.testName.trim(),
    className: form.className,
    division: form.division,
    subject: form.subject.trim(),
    examDate: form.examDate,
    durationMinutes: Number(form.durationMinutes),
    totalMarks,
    instructions: form.instructions.trim(),
    questions: questions.map((question) => ({
      ...question,
      type: question.type || "MCQ",
      options: question.type === "MCQ" ? question.options : [],
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const validateTest = () => {
    if (
      !form.testName.trim() ||
      !form.className ||
      !form.division ||
      !form.subject.trim() ||
      !form.examDate ||
      Number(form.durationMinutes) <= 0 ||
      questions.length === 0
    ) {
      setErrorMessage(label(
        "Complete the test details and add at least one question.",
        "चाचणीची माहिती पूर्ण करून किमान एक प्रश्न जोडा."
      ));
      return false;
    }
    return true;
  };

  const saveTest = () => {
    setErrorMessage("");
    setSuccessMessage("");
    if (!validateTest()) return;

    const test = buildTest();
    const testIdentity = JSON.stringify([
      test.className,
      test.division,
      test.subject,
      test.testName,
    ]);

    try {
      const existingTests = getExamTestGroup(
        udiseNumber,
        test.className,
        test.division,
        test.subject
      );
      if (existingTests[test.testName] && savedTestIdentity !== testIdentity) {
        setErrorMessage(label(
          "A test with this name already exists for this class, division, and subject.",
          "या वर्ग, तुकडी आणि विषयासाठी या नावाची चाचणी आधीच आहे."
        ));
        return;
      }

      const existingTest = existingTests[test.testName];
      saveExamTest(
        udiseNumber,
        test.className,
        test.division,
        test.subject,
        test.testName,
        {
          ...test,
          createdAt: existingTest?.createdAt || test.createdAt,
        }
      );
      setSavedTestIdentity(testIdentity);
      loadPreviousTests();
      setSuccessMessage(label(
        "Test saved. You can now enter marks in the Result section.",
        "चाचणी जतन केली. आता निकाल विभागात गुण नोंदवा."
      ));
    } catch (error) {
      console.error("Unable to save exam test:", error);
      setErrorMessage(label(
        "Test could not be saved in this browser.",
        "या ब्राउझरमध्ये चाचणी जतन करता आली नाही."
      ));
    }
  };

  const downloadTest = () => {
    setErrorMessage("");
    setSuccessMessage("");
    if (!validateTest()) return;

    try {
      downloadQuestionPaperPdf(buildTest());
    } catch (error) {
      console.error("Unable to download question paper:", error);
      setErrorMessage(label(
        "Question paper PDF could not be downloaded.",
        "प्रश्नपत्रिकेची PDF डाउनलोड करता आली नाही."
      ));
    }
  };

  const clearForm = () => {
    setForm({
      testName: "",
      className: "",
      division: "",
      subject: "",
      examDate: "",
      durationMinutes: "",
      instructions: "",
    });
    setQuestions([]);
    setQuestionDraft(createEmptyQuestion());
    setSavedTestIdentity("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  return (
    <main className="main-content-of-page" style={{ paddingBottom: 30 }}>
      <h2
        style={{
          backgroundColor: "#176da8",
          borderRadius: 10,
          color: "#fff",
          marginBottom: 20,
          padding: 12,
          textAlign: "center",
        }}
      >
        {label("Create Test", "चाचणी तयार करा")}
      </h2>

      <section style={cardStyle}>
        <h3 style={sectionHeadingStyle}>
          {label("Test Information", "चाचणीची माहिती")}
        </h3>
        <div style={formGridStyle}>
          <FormField label={label("Test Name", "चाचणीचे नाव")}>
            <input name="testName" value={form.testName} onChange={updateForm} style={inputStyle} />
          </FormField>
          <FormField label={label("Class", "वर्ग")}>
            <select name="className" value={form.className} onChange={handleClassChange} style={inputStyle}>
              <option value="">{label("Select class", "वर्ग निवडा")}</option>
              {classData.classes.map((className) => (
                <option key={className} value={className}>{className}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Division", "तुकडी")}>
            <select
              name="division"
              value={form.division}
              onChange={updateForm}
              disabled={!form.className}
              style={inputStyle}
            >
              <option value="">{label("Select division", "तुकडी निवडा")}</option>
              {divisions.map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Subject", "विषय")}>
            <input name="subject" value={form.subject} onChange={updateForm} style={inputStyle} />
          </FormField>
          <FormField label={label("Exam Date", "परीक्षेची तारीख")}>
            <input type="date" name="examDate" value={form.examDate} onChange={updateForm} style={inputStyle} />
          </FormField>
          <FormField label={label("Duration (minutes)", "कालावधी (मिनिटे)")}>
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
            <input type="number" value={totalMarks} readOnly style={{ ...inputStyle, background: "#f1f3f5" }} />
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

      {form.className && form.division && (
        <section style={cardStyle}>
          <h3 style={sectionHeadingStyle}>
            {label("Previous Tests", "मागील चाचण्या")} — {form.className} / {form.division}
          </h3>
          {previousTests.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={tableHeaderStyle}>{label("Test Name", "चाचणीचे नाव")}</th>
                    <th style={tableHeaderStyle}>{label("Subject", "विषय")}</th>
                    <th style={tableHeaderStyle}>{label("Exam Date", "परीक्षेची तारीख")}</th>
                    <th style={tableHeaderStyle}>{label("Total Marks", "एकूण गुण")}</th>
                  </tr>
                </thead>
                <tbody>
                  {previousTests.map((test) => (
                    <tr key={`${test.subject}-${test.storageKey || test.testName}`}>
                      <td style={tableCellStyle}>{test.testName}</td>
                      <td style={tableCellStyle}>{test.subject}</td>
                      <td style={tableCellStyle}>{test.examDate || "-"}</td>
                      <td style={tableCellStyle}>{test.totalMarks ?? test.totalmarks ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: "#6c757d", margin: 0 }}>
              {label(
                "No previous tests found for this class and division.",
                "या वर्ग आणि तुकडीसाठी मागील चाचण्या उपलब्ध नाहीत."
              )}
            </p>
          )}
        </section>
      )}

      <section style={cardStyle}>
        <h3 style={sectionHeadingStyle}>
          {label("Questions", "प्रश्न")}
        </h3>
        <div style={formGridStyle}>
          <FormField label={label("Question Type", "प्रश्नाचा प्रकार")}>
            <select
              name="type"
              value={questionDraft.type || "MCQ"}
              onChange={handleQuestionChange}
              style={inputStyle}
            >
              <option value="MCQ">{label("MCQ", "बहुपर्यायी")}</option>
              <option value="Short Answer">{label("Short Answer", "लघुउत्तरी")}</option>
              <option value="Long Answer">{label("Long Answer", "दीर्घ उत्तरी")}</option>
            </select>
          </FormField>
          <FormField label={label("Question", "प्रश्न")}>
            <textarea
              name="text"
              rows="3"
              value={questionDraft.text}
              onChange={handleQuestionChange}
              style={{ ...inputStyle, height: "auto", resize: "vertical" }}
            />
          </FormField>
          <FormField label={label("Marks", "गुण")}>
            <input
              type="number"
              min="0.5"
              step="0.5"
              name="marks"
              value={questionDraft.marks}
              onChange={handleQuestionChange}
              style={inputStyle}
            />
          </FormField>
        </div>
        {(questionDraft.type || "MCQ") === "MCQ" && (
          <div style={{ color: "#495057", display: "grid", fontWeight: 600, gap: 6, marginBottom: 16 }}>
            <span>{label("Options (all four required)", "पर्याय (चारही आवश्यक)")}</span>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              {(questionDraft.options || emptyOptions).map((option, index) => (
                <input
                  key={index}
                  aria-label={`${label("Option", "पर्याय")} ${String.fromCharCode(65 + index)}`}
                  placeholder={`${label("Option", "पर्याय")} ${String.fromCharCode(65 + index)}`}
                  value={option}
                  onChange={(event) => updateQuestionOption(index, event.target.value)}
                  style={inputStyle}
                />
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={addQuestion}
          className="teacher-question-add-button"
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
                  <th style={tableHeaderStyle}>{label("Type", "प्रकार")}</th>
                  <th style={tableHeaderStyle}>{label("Marks", "गुण")}</th>
                  <th style={tableHeaderStyle}>{label("Action", "कृती")}</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((question, index) => (
                  <tr key={question.id}>
                    <td style={tableCellStyle}>{index + 1}. {question.text}</td>
                    <td style={tableCellStyle}>{question.type}</td>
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
                <tr>
                  <td style={{ ...tableCellStyle, fontWeight: 700, textAlign: "right" }}>
                    {label("Total", "एकूण")}
                  </td>
                  <td style={{ ...tableCellStyle, fontWeight: 700 }}>{totalMarks}</td>
                  <td style={tableCellStyle} />
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {errorMessage && <p role="alert" style={messageStyle.error}>{errorMessage}</p>}
        {successMessage && <p role="status" style={messageStyle.success}>{successMessage}</p>}

        <div
          className="teacher-question-actions"
          style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}
        >
          <button
            type="button"
            onClick={saveTest}
            className="teacher-question-action"
            style={{ ...buttonStyle, backgroundColor: "#218838" }}
          >
            <FaSave /> {label("Save Test", "चाचणी जतन करा")}
          </button>
          <button
            type="button"
            onClick={downloadTest}
            className="teacher-question-action"
            style={buttonStyle}
          >
            <FaDownload /> {label("Download PDF", "PDF डाउनलोड")}
          </button>
          <button
            type="button"
            onClick={clearForm}
            className="teacher-question-action"
            style={{ ...buttonStyle, backgroundColor: "#6c757d" }}
          >
            {label("Clear Form", "फॉर्म पुसून टाका")}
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
  error: { color: "#b02a37", marginBottom: 0 },
  success: { color: "#198754", marginBottom: 0 },
};

export default TeacherAndQuestionForm;
