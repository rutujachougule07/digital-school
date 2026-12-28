import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaSave, FaTable } from "react-icons/fa";
import {
  DEFAULT_DIVISIONS,
  fetchStudentsByClassDivision,
  formatStudentName,
  getClassDivData,
  getDivisionOptions,
} from "../Attendance/attendanceService";
import {
  getExamResults,
  getExamTestsForClassDivision,
  saveExamResults,
} from "./testStorage";

const getStudentKey = (student) =>
  String(
    student.id ||
      student.registerNo ||
      student.srNo ||
      student.serialNo ||
      student.rollNo ||
      ""
  );

const getStudentName = (student) =>
  formatStudentName(student) ||
  student.fullName ||
  student.name ||
  student.studentName ||
  "Unnamed student";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";

const getTotalMarks = (test) =>
  Number(
    test.totalMarks ||
      test.totalmarks ||
      (test.questions || []).reduce(
        (total, question) => total + (Number(question.marks) || 0),
        0
      )
  );

const getTestSelectionKey = (test) =>
  `${test.subject}|||${test.storageKey || test.testName}`;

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
  backgroundColor: "#218838",
  border: 0,
  borderRadius: 6,
  color: "#fff",
  cursor: "pointer",
  display: "inline-flex",
  gap: 7,
  justifyContent: "center",
  padding: "10px 14px",
};

const StudentResult = () => {
  const language = localStorage.getItem("language") || "English";
  const label = useCallback(
    (english, marathi) => (language === "English" ? english : marathi),
    [language]
  );
  const udiseNumber = localStorage.getItem("udiseNumber");
  const classData = useMemo(() => getClassDivData(), []);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [availableTests, setAvailableTests] = useState([]);
  const [selectedTestKey, setSelectedTestKey] = useState("");
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const divisions = getDivisionOptions(
    selectedClass,
    classData.divisions,
    DEFAULT_DIVISIONS
  );
  const selectedTest = useMemo(
    () =>
      availableTests.find(
        (test) => getTestSelectionKey(test) === selectedTestKey
      ) || null,
    [availableTests, selectedTestKey]
  );
  const totalMarks = selectedTest ? getTotalMarks(selectedTest) : 0;

  useEffect(() => {
    if (!selectedClass || !selectedDivision) {
      setAvailableTests([]);
      setSelectedTestKey("");
      return;
    }

    try {
      const tests = getExamTestsForClassDivision(
        udiseNumber,
        selectedClass,
        selectedDivision
      );
      setAvailableTests(tests);
      setSelectedTestKey(tests.length ? getTestSelectionKey(tests[0]) : "");
      setErrorMessage("");
    } catch (error) {
      console.error("Unable to load saved tests for result entry:", error);
      setAvailableTests([]);
      setSelectedTestKey("");
      setErrorMessage(label(
        "Saved tests could not be read from this browser.",
        "या ब्राउझरमधील जतन केलेल्या चाचण्या वाचता आल्या नाहीत."
      ));
    }
  }, [label, selectedClass, selectedDivision, udiseNumber]);

  useEffect(() => {
    if (!selectedClass || !selectedDivision) {
      setStudents([]);
      setMarks({});
      return undefined;
    }

    let cancelled = false;
    setIsLoadingStudents(true);
    setStudents([]);
    setMarks({});
    fetchStudentsByClassDivision(selectedClass, selectedDivision)
      .then((records) => {
        if (!cancelled) {
          setStudents(records);
          setIsLoadingStudents(false);
        }
      })
      .catch((error) => {
        console.error("Unable to load students for exam result entry:", error);
        if (!cancelled) {
          setErrorMessage(label(
            "Student records could not be loaded from this device.",
            "या उपकरणावरील विद्यार्थी नोंदी लोड करता आल्या नाहीत."
          ));
          setStudents([]);
          setIsLoadingStudents(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [label, selectedClass, selectedDivision]);

  useEffect(() => {
    if (!selectedTest) {
      setMarks({});
      return;
    }

    try {
      const savedResults = getExamResults(
        udiseNumber,
        selectedTest.className,
        selectedTest.division,
        selectedTest.subject,
        selectedTest.testName
      );
      const savedMarks = {};
      students.forEach((student) => {
        const key = getStudentKey(student);
        savedMarks[key] =
          savedResults[key] && savedResults[key].obtainedMarks !== undefined
            ? String(savedResults[key].obtainedMarks)
            : "";
      });
      setMarks(savedMarks);
      setErrorMessage("");
    } catch (error) {
      console.error("Unable to load saved student marks:", error);
      setMarks({});
      setErrorMessage(label(
        "Saved marks could not be read from this browser.",
        "या ब्राउझरमधील जतन केलेले गुण वाचता आले नाहीत."
      ));
    }
  }, [label, selectedTest, students, udiseNumber]);

  const updateMarks = (studentKey, value) => {
    setMarks((current) => ({ ...current, [studentKey]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleClassChange = (event) => {
    setSelectedClass(event.target.value);
    setSelectedDivision("");
    setAvailableTests([]);
    setSelectedTestKey("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleDivisionChange = (event) => {
    setSelectedDivision(event.target.value);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const saveResults = () => {
    if (!selectedTest || students.length === 0) {
      setErrorMessage(label(
        "Select a saved test and load its students before saving marks.",
        "गुण जतन करण्यापूर्वी जतन केलेली चाचणी निवडा आणि विद्यार्थी लोड करा."
      ));
      return;
    }

    const resultRecords = {};
    for (const student of students) {
      const key = getStudentKey(student);
      const value = marks[key];
      if (value === undefined || value === "") continue;

      const obtainedMarks = Number(value);
      if (
        !Number.isFinite(obtainedMarks) ||
        obtainedMarks < 0 ||
        obtainedMarks > totalMarks
      ) {
        setErrorMessage(
          `${getStudentName(student)}: ${label(
            `marks must be between 0 and ${totalMarks}.`,
            `गुण ० ते ${totalMarks} दरम्यान असावेत.`
          )}`
        );
        return;
      }

      resultRecords[key] = {
        studentKey: key,
        rollNumber: getRollNumber(student),
        studentName: getStudentName(student),
        totalMarks,
        obtainedMarks,
        savedAt: new Date().toISOString(),
      };
    }

    try {
      saveExamResults(
        udiseNumber,
        selectedTest.className,
        selectedTest.division,
        selectedTest.subject,
        selectedTest.testName,
        resultRecords
      );
      setErrorMessage("");
      setSuccessMessage(label("Marks saved successfully.", "गुण यशस्वीरित्या जतन केले."));
    } catch (error) {
      console.error("Unable to save examination marks:", error);
      setErrorMessage(label(
        "Marks could not be saved in this browser.",
        "या ब्राउझरमध्ये गुण जतन करता आले नाहीत."
      ));
    }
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
        <FaTable /> {label("Enter Test Results", "चाचणीचे गुण नोंदवा")}
      </h2>

      <section style={cardStyle}>
        <h3 style={sectionHeadingStyle}>
          {label("Select Test", "चाचणी निवडा")}
        </h3>
        <div style={formGridStyle}>
          <FormField label={label("Class", "वर्ग")}>
            <select value={selectedClass} onChange={handleClassChange} style={inputStyle}>
              <option value="">{label("Select class", "वर्ग निवडा")}</option>
              {classData.classes.map((className) => (
                <option key={className} value={className}>{className}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Division", "तुकडी")}>
            <select
              value={selectedDivision}
              onChange={handleDivisionChange}
              disabled={!selectedClass}
              style={inputStyle}
            >
              <option value="">{label("Select division", "तुकडी निवडा")}</option>
              {divisions.map((division) => (
                <option key={division} value={division}>{division}</option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Test", "चाचणी")}>
            <select
              value={selectedTestKey}
              onChange={(event) => {
                setSelectedTestKey(event.target.value);
                setErrorMessage("");
                setSuccessMessage("");
              }}
              disabled={!selectedDivision}
              style={inputStyle}
            >
              <option value="">{label("Select test", "चाचणी निवडा")}</option>
              {availableTests.map((test) => (
                <option
                  key={getTestSelectionKey(test)}
                  value={getTestSelectionKey(test)}
                >
                  {test.testName} — {test.subject}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={label("Total Marks", "एकूण गुण")}>
            <input readOnly value={selectedTest ? totalMarks : ""} style={{ ...inputStyle, background: "#f1f3f5" }} />
          </FormField>
        </div>
        {selectedDivision && availableTests.length === 0 && (
          <p style={{ color: "#6c757d", marginBottom: 0 }}>
            {label(
              "No saved tests were found for this class and division. Create and save a test first.",
              "या वर्ग आणि तुकडीसाठी चाचणी सापडली नाही. आधी चाचणी तयार करून जतन करा."
            )}
          </p>
        )}
      </section>

      {selectedClass && selectedDivision && (
        <section style={{ ...cardStyle, marginTop: 18 }}>
          <h3 style={sectionHeadingStyle}>
            {label("Student Marks", "विद्यार्थ्यांचे गुण")}
          </h3>
          {!selectedTest && (
            <p style={{ color: "#6c757d" }}>
              {label(
                "Save and select a test to enable marks entry.",
                "गुण नोंदणी सुरू करण्यासाठी चाचणी जतन करून निवडा."
              )}
            </p>
          )}
          {isLoadingStudents ? (
            <p>{label("Loading students...", "विद्यार्थी लोड होत आहेत...")}</p>
          ) : students.length === 0 ? (
            <p style={{ color: "#6c757d" }}>
              {label(
                "No students were found for this class and division on this device.",
                "या उपकरणावर या वर्ग आणि तुकडीचे विद्यार्थी आढळले नाहीत."
              )}
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={headingCellStyle}>{label("Roll Number", "हजेरी क्रमांक")}</th>
                    <th style={headingCellStyle}>{label("Student Name", "विद्यार्थ्याचे नाव")}</th>
                    <th style={headingCellStyle}>{label("Total Marks", "एकूण गुण")}</th>
                    <th style={headingCellStyle}>{label("Marks Achieved", "मिळालेले गुण")}</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const key = getStudentKey(student);
                    return (
                      <tr key={key}>
                        <td style={cellStyle}>{getRollNumber(student)}</td>
                        <td style={cellStyle}>{getStudentName(student)}</td>
                        <td style={cellStyle}>{selectedTest ? totalMarks : "-"}</td>
                        <td style={cellStyle}>
                          <input
                            type="number"
                            min="0"
                            max={totalMarks}
                            step="0.5"
                            value={marks[key] ?? ""}
                            onChange={(event) => updateMarks(key, event.target.value)}
                            disabled={!selectedTest || isLoadingStudents}
                            aria-label={`${label("Marks for", "गुण")} ${getStudentName(student)}`}
                            style={{
                              ...inputStyle,
                              minHeight: 36,
                              maxWidth: 180,
                              background: !selectedTest ? "#f1f3f5" : "#fff",
                            }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {errorMessage && <p role="alert" style={messageStyle.error}>{errorMessage}</p>}
          {successMessage && <p role="status" style={messageStyle.success}>{successMessage}</p>}
          <button
            type="button"
            onClick={saveResults}
            disabled={!selectedTest || isLoadingStudents || students.length === 0}
            style={{
              ...buttonStyle,
              marginTop: 14,
              opacity: !selectedTest || isLoadingStudents || students.length === 0 ? 0.6 : 1,
            }}
          >
            <FaSave /> {label("Save Marks", "गुण जतन करा")}
          </button>
        </section>
      )}
    </main>
  );
};

const FormField = ({ label, children }) => (
  <label style={{ color: "#495057", display: "grid", fontWeight: 600, gap: 6 }}>
    <span>{label}</span>
    {children}
  </label>
);

const cardStyle = {
  backgroundColor: "#fff",
  borderRadius: 12,
  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  padding: 20,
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
};
const tableStyle = {
  borderCollapse: "collapse",
  minWidth: 650,
  width: "100%",
};
const cellStyle = {
  border: "1px solid #d5dce1",
  padding: 8,
  textAlign: "left",
};
const headingCellStyle = {
  ...cellStyle,
  backgroundColor: "#eaf2f8",
  color: "#164f85",
  fontWeight: 700,
};
const messageStyle = {
  error: { color: "#b02a37", marginBottom: 0, marginTop: 12 },
  success: { color: "#198754", marginBottom: 0, marginTop: 12 },
};

export default StudentResult;
