import React, { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, getIdTokenResult } from "firebase/auth";
import { FaMicrophone, FaMicrophoneSlash, FaRobot, FaVolumeUp, FaTimes } from "react-icons/fa";
import { auth } from "../../firebase";
import useVoiceRecognition from "../../hooks/useVoiceRecognition";
import useVoiceSynthesis from "../../hooks/useVoiceSynthesis";
import {
  checkVoiceAssistantEligibility,
} from "../../services/voiceAiService";
import {
  confirmVoiceWrite,
  executeVoiceCommand,
} from "../../services/voiceCommandExecutor";
import "./VoiceAssistantWidget.css";

const LANGUAGES = [
  { code: "mr-IN", name: "मराठी" },
  { code: "hi-IN", name: "हिन्दी" },
  { code: "en-IN", name: "English" },
];

const INTENT_LABELS = {
  OPEN_MODULE: "Open module request",
  GET_ATTENDANCE_SUMMARY: "Attendance summary request",
  GET_STUDENT_INFORMATION: "Student information request",
  GET_TEACHER_TIMETABLE: "Teacher timetable request",
  PREPARE_ATTENDANCE_DRAFT: "Attendance draft request",
  PREPARE_HOMEWORK_DRAFT: "Homework draft request",
  PREPARE_LESSON_PLAN_DRAFT: "Lesson plan draft request",
};
const WRITE_INTENTS = new Set([
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);
const RESPONSE_COPY = {
  "mr-IN": {
    recognized: "समजले",
    route: "सुचवलेला विभाग मार्ग",
    clarify: "कृपया स्पष्ट करा",
    noChanges: "शाळेच्या डेटामध्ये कोणताही बदल केलेला नाही.",
    unavailable: "विनंतीसाठी प्रत्यक्ष माहिती उपलब्ध नाही.",
    noAttendance: "निवडलेल्या कालावधीसाठी उपस्थितीची नोंद उपलब्ध नाही.",
    studentNotFound: "नियुक्त वर्ग आणि तुकड्यांमध्ये विद्यार्थी आढळला नाही.",
    outsideAcademicYear: "निवडलेला कालावधी नियुक्त शैक्षणिक वर्षाच्या बाहेर आहे.",
    noStudents: "नियुक्त वर्ग आणि तुकडीत विद्यार्थी आढळले नाहीत.",
    severalStudents: "एकापेक्षा जास्त विद्यार्थी जुळले. कृपया पूर्ण नाव किंवा हजेरी क्रमांक स्पष्ट करा.",
    noTimetable: "नियुक्त वर्गांसाठी वेळापत्रक उपलब्ध नाही.",
    studentCount: "विद्यार्थी",
    present: "उपस्थित",
    absent: "अनुपस्थित",
    late: "उशिरा",
    halfDay: "अर्धा दिवस",
    leave: "रजा",
    unmarked: "नोंद नसलेले",
    noStudentStatus: "विद्यार्थ्याची उपस्थिती नोंदलेली नाही",
    periods: "तास",
  },
  "hi-IN": {
    recognized: "समझ गया",
    route: "सुझाया गया मॉड्यूल मार्ग",
    clarify: "कृपया स्पष्ट करें",
    noChanges: "स्कूल के डेटा में कोई बदलाव नहीं किया गया।",
    unavailable: "अनुरोधित अवधि के लिए वास्तविक जानकारी उपलब्ध नहीं है।",
    noAttendance: "चुनी गई अवधि के लिए उपस्थिति रिकॉर्ड उपलब्ध नहीं है।",
    studentNotFound: "निर्धारित कक्षाओं और अनुभागों में विद्यार्थी नहीं मिला।",
    outsideAcademicYear: "चुनी गई अवधि निर्धारित शैक्षणिक वर्ष से बाहर है।",
    noStudents: "निर्धारित कक्षा और अनुभाग में कोई विद्यार्थी नहीं मिला।",
    severalStudents: "एक से अधिक विद्यार्थी मिले। कृपया पूरा नाम या रोल नंबर स्पष्ट करें।",
    noTimetable: "निर्धारित कक्षाओं के लिए समय-सारणी उपलब्ध नहीं है।",
    studentCount: "विद्यार्थी",
    present: "उपस्थित",
    absent: "अनुपस्थित",
    late: "देर से",
    halfDay: "आधा दिन",
    leave: "छुट्टी",
    unmarked: "अंकित नहीं",
    noStudentStatus: "विद्यार्थी की उपस्थिति दर्ज नहीं है",
    periods: "पीरियड",
  },
  "en-IN": {
    recognized: "recognized",
    route: "Suggested module route",
    clarify: "Please clarify",
    noChanges: "No school data was changed.",
    unavailable: "Actual information is unavailable for this request.",
    noAttendance: "No attendance record is available for the selected period.",
    studentNotFound: "No matching student was found in your assigned classes and divisions.",
    outsideAcademicYear: "The selected dates are outside your assigned academic year.",
    noStudents: "No students were found in the assigned class and division.",
    severalStudents: "Several students match. Please clarify using the full name or roll number.",
    noTimetable: "No timetable is available for the assigned classes.",
    studentCount: "students",
    present: "present",
    absent: "absent",
    late: "late",
    halfDay: "half-day",
    leave: "on leave",
    unmarked: "unmarked",
    noStudentStatus: "no attendance status recorded",
    periods: "periods",
  },
};

function isEligibleAssistant(claims) {
  const appRole = String(claims?.appRole || "").toLowerCase();
  const role = String(claims?.role || "").toLowerCase();
  return (
    claims?.voiceAiEligible === true &&
    ((appRole === "teacher" && role === "teacher") ||
      (appRole === "admin" && role === "admin"))
  );
}

function formatIntentResponse(result, language = "en-IN") {
  const copy = RESPONSE_COPY[language] || RESPONSE_COPY["en-IN"];
  const label = INTENT_LABELS[result.intent] || "Command";
  const route = result.route ? ` ${copy.route}: ${result.route}.` : "";
  const clarification = result.clarificationNeeded
    ? ` ${copy.clarify}: ${result.missingFields.join(", ")}.`
    : "";
  return `${label} ${copy.recognized}.${route}${clarification} ${copy.noChanges}`;
}

function formatReadResponse(result, language = "en-IN") {
  const copy = RESPONSE_COPY[language] || RESPONSE_COPY["en-IN"];
  const data = result.data;
  const details = [];
  if (!data) {
    return {
      speech: formatIntentResponse(result, language),
      details,
    };
  }
  if (data.needsClarification) {
    const missing = (result.missingFields || []).join(", ");
    return {
      speech: `${copy.clarify}${missing ? `: ${missing}` : ""}.`,
      details,
    };
  }
  if (data.confirmed) {
    return {
      speech: data.message || "The confirmed action was saved successfully.",
      details: data.recordId ? [`Record: ${data.recordId}`] : [],
    };
  }
  if (data.preview && WRITE_INTENTS.has(result.intent)) {
    const preview = data.preview;
    const details = [
      `Class: ${preview.className}`,
      `Division: ${preview.division}`,
      `Academic year: ${preview.academicYear}`,
      `Subject: ${preview.subject}`,
    ];
    if (preview.type === "attendance") {
      details.push(
        `Student: ${preview.student.name}${
          preview.student.rollNo ? ` (roll ${preview.student.rollNo})` : ""
        }`,
        `Date: ${preview.date}`,
        `Attendance: ${preview.status}`
      );
    } else if (preview.type === "homework") {
      details.push(
        `Title: ${preview.title}`,
        `Description: ${preview.description}`,
        `Assigned date: ${preview.assignedDate}`,
        `Due date: ${preview.dueDate}`,
        `Recipients: all ${preview.studentCount} active students in this class and division`
      );
    } else if (preview.type === "lesson-plan") {
      details.push(
        `Topic: ${preview.topic}`,
        `Objectives: ${preview.objectives}`,
        `Teaching activities: ${preview.activities}`,
        `Lesson date: ${preview.lessonDate}`
      );
    }
    if (result.confirmationExpiresAt) {
      details.push(
        `Confirmation expires: ${new Date(
          result.confirmationExpiresAt
        ).toLocaleString()}`
      );
    }
    return {
      speech: "Preview ready. Do you want to confirm this action?",
      details,
    };
  }
  if (!data.available) {
    if (
      result.intent === "GET_ATTENDANCE_SUMMARY" &&
      data.reasonCode === "OUTSIDE_ACADEMIC_YEAR"
    ) {
      return {
        speech: copy.outsideAcademicYear,
        details: [copy.outsideAcademicYear],
      };
    }
    if (
      result.intent === "GET_ATTENDANCE_SUMMARY" &&
      data.reasonCode === "STUDENT_NOT_FOUND"
    ) {
      return { speech: copy.studentNotFound, details: [copy.studentNotFound] };
    }
    const message =
      result.intent === "GET_ATTENDANCE_SUMMARY"
        ? copy.noAttendance
        : result.intent === "GET_STUDENT_INFORMATION"
          ? copy.noStudents
          : result.intent === "GET_TEACHER_TIMETABLE"
            ? copy.noTimetable
            : copy.unavailable;
    return { speech: message, details: [message] };
  }

  if (result.intent === "GET_ATTENDANCE_SUMMARY") {
    if (data.type === "ambiguous") {
      return {
        speech: copy.severalStudents,
        details: (data.students || []).map(
          (student) =>
            `${student.name} — ${student.className} ${student.division}${
              student.rollNo ? `, roll ${student.rollNo}` : ""
            }`
        ),
      };
    }
    if (data.type === "student") {
      const student = data.student;
      if (data.range === "week") {
        const totals = data.totals || {};
        return {
          speech: `${student.name}: ${totals.present || 0} ${copy.present}, ${totals.absent || 0} ${copy.absent} this week.`,
          details: (data.days || []).map(
            (day) =>
              `${day.weekday} ${day.date}: ${day.counts.present || 0} ${copy.present}, ${day.counts.absent || 0} ${copy.absent}, ${day.unmarked || 0} ${copy.unmarked}.`
          ),
        };
      }
      const day = data.days?.[0];
      if (!day) return { speech: copy.noAttendance, details: [copy.noAttendance] };
      const counts = day.counts || {};
      const status = [
        ["present", copy.present],
        ["absent", copy.absent],
        ["late", copy.late],
        ["half_day", copy.halfDay],
        ["leave", copy.leave],
      ].find(([key]) => counts[key] > 0);
      const statusText = status ? status[1] : copy.noStudentStatus;
      return {
        speech: `${student.name}: ${statusText}.`,
        details: [
          `${student.name} — ${student.className} ${student.division}${student.rollNo ? `, roll ${student.rollNo}` : ""}.`,
          `${day.date}: ${statusText}.`,
        ],
      };
    }
    if (data.range === "week") {
      const totals = data.totals || {};
      const weekLabel =
        language === "mr-IN"
          ? "या आठवड्यात"
          : language === "hi-IN"
            ? "इस सप्ताह"
            : "this week";
      const speech = `${data.className} ${data.division}: ${totals.present || 0} ${copy.present}, ${totals.absent || 0} ${copy.absent} ${weekLabel}.`;
      data.days?.forEach((day) => {
        details.push(
          `${day.weekday} ${day.date}: ${day.counts.present || 0} ${copy.present}, ${day.counts.absent || 0} ${copy.absent}, ${day.counts.late || 0} ${copy.late}, ${day.counts.half_day || 0} ${copy.halfDay}, ${day.counts.leave || 0} ${copy.leave}, ${day.unmarked || 0} ${copy.unmarked}.`
        );
      });
      details.unshift(
        `${totals.present || 0} ${copy.present}; ${totals.absent || 0} ${copy.absent}; ${totals.late || 0} ${copy.late}; ${totals.half_day || 0} ${copy.halfDay}; ${totals.leave || 0} ${copy.leave}; ${data.unmarkedRecords || 0} ${copy.unmarked}.`
      );
      return { speech, details };
    }
    const day = data.days?.[0];
    if (!day) return { speech: copy.noAttendance, details: [copy.noAttendance] };
    const counts = day.counts || {};
    return {
      speech: `${data.className} ${data.division}: ${counts.present || 0} ${copy.present}, ${counts.absent || 0} ${copy.absent}.`,
      details: [
        `${day.date}: ${day.totalStudents} ${copy.studentCount}.`,
        `${counts.present || 0} ${copy.present}; ${counts.absent || 0} ${copy.absent}; ${counts.late || 0} ${copy.late}; ${counts.half_day || 0} ${copy.halfDay}; ${counts.leave || 0} ${copy.leave}; ${day.unmarked} ${copy.unmarked}.`,
      ],
    };
  }

  if (result.intent === "GET_STUDENT_INFORMATION") {
    if (data.type === "ambiguous") {
      return {
        speech: copy.severalStudents,
        details: (data.students || []).map(
          (student) =>
            `${student.name} — ${student.className} ${student.division}${
              student.rollNo ? `, roll ${student.rollNo}` : ""
            }`
        ),
      };
    }
    if (data.type === "not_found" || data.type === "empty") {
      return { speech: data.message || copy.noStudents, details: [] };
    }
    const students = data.students || [];
    if (data.type === "student" && students[0]) {
      const student = students[0];
      return {
        speech: `${student.name}, ${student.className} ${student.division}.`,
        details: [
          `${student.name} — ${student.className} ${student.division}${
            student.rollNo ? `, roll ${student.rollNo}` : ""
          }`,
        ],
      };
    }
    return {
      speech: `${data.totalStudents || students.length} ${copy.studentCount} found in the assigned class and division.`,
      details: students.map(
        (student) =>
          `${student.name} — ${student.className} ${student.division}${
            student.rollNo ? `, roll ${student.rollNo}` : ""
          }`
      ),
    };
  }

  if (result.intent === "GET_TEACHER_TIMETABLE") {
    const periods = data.periods || [];
    if (!periods.length) {
      return {
        speech: data.message || copy.noTimetable,
        details: data.message ? [data.message] : [],
      };
    }
    const first = periods[0];
    const timetableLabel =
      language === "mr-IN"
        ? data.range === "weekday"
          ? `${data.weekday} रोजी ${periods.length} तास आहेत`
          : `${data.range === "tomorrow" ? "उद्या" : "आज"} ${periods.length} तास आहेत`
        : language === "hi-IN"
          ? data.range === "weekday"
            ? `${data.weekday} को ${periods.length} पीरियड हैं`
            : `${data.range === "tomorrow" ? "कल" : "आज"} ${periods.length} पीरियड हैं`
          : `Your timetable for ${data.weekday} has ${periods.length} periods`;
    const firstPeriodLabel =
      language === "mr-IN"
        ? "पुढचा तास"
        : language === "hi-IN"
          ? "अगला पीरियड"
          : "Your next period";
    const firstDayPeriodLabel =
      language === "mr-IN"
        ? data.range === "weekday"
          ? `${data.weekday} चा पहिला तास`
          : data.range === "tomorrow"
          ? "उद्याचा पहिला तास"
          : "आजचा पहिला तास"
        : language === "hi-IN"
          ? data.range === "weekday"
            ? `${data.weekday} का पहला पीरियड`
            : data.range === "tomorrow"
            ? "कल का पहला पीरियड"
            : "आज का पहला पीरियड"
          : `Your first period ${
              data.range === "weekday"
                ? `on ${data.weekday}`
                : data.range === "tomorrow"
                  ? "tomorrow"
                  : "today"
            } (${data.weekday})`;
    const speech =
      data.range === "next_period"
        ? `${firstPeriodLabel} ${first.subject}.`
        : periods.length > 1
          ? `${timetableLabel}. First: ${first.subject}.`
          : `${firstDayPeriodLabel} ${first.subject}.`;
    return {
      speech,
      details: periods.map(
        (period) =>
          `${period.day} · ${period.period}: ${period.subject} — ${period.className} ${period.division}${
            period.startTime
              ? ` (${period.startTime}${period.endTime ? `–${period.endTime}` : ""})`
              : ""
          }`
      ),
    };
  }

  return { speech: formatIntentResponse(result, language), details };
}

export default function VoiceAssistantWidget() {
  const [isEligible, setIsEligible] = useState(false);
  const [sidebarOpened, setSidebarOpened] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState("mr-IN");
  const [input, setInput] = useState("");
  const [responseText, setResponseText] = useState("");
  const [responseDetails, setResponseDetails] = useState([]);
  const [requestError, setRequestError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const aliveRef = useRef(true);
  const authGenerationRef = useRef(0);
  const recognition = useVoiceRecognition(language);
  const synthesis = useVoiceSynthesis();
  const { stopListening } = recognition;
  const { stopSpeaking } = synthesis;

  useEffect(() => {
    const openFromSidebar = () => {
      setSidebarOpened(true);
      setIsOpen(true);
    };
    window.addEventListener("open-ai-software-assistant", openFromSidebar);
    return () => {
      window.removeEventListener("open-ai-software-assistant", openFromSidebar);
    };
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    if (!auth) return () => {
      aliveRef.current = false;
    };

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentGeneration = ++authGenerationRef.current;
      setIsEligible(false);
      setInput("");
      setResponseText("");
      setResponseDetails([]);
      setRequestError("");
      stopListening();
      stopSpeaking();
      if (!user) {
        setSidebarOpened(false);
        setIsOpen(false);
        return;
      }
      try {
        const tokenResult = await getIdTokenResult(user, true);
        if (!isEligibleAssistant(tokenResult.claims)) return;
        const eligible = await checkVoiceAssistantEligibility();
        if (
          aliveRef.current &&
          authGenerationRef.current === currentGeneration
        ) {
          setIsEligible(eligible);
          if (!eligible) {
            stopListening();
            stopSpeaking();
          }
        }
      } catch {
        if (
          aliveRef.current &&
          authGenerationRef.current === currentGeneration
        ) {
          setIsEligible(false);
        }
      }
    });

    return () => {
      aliveRef.current = false;
      authGenerationRef.current += 1;
      unsubscribe();
    };
  }, [stopListening, stopSpeaking]);

  useEffect(() => {
    if (recognition.transcript) setInput(recognition.transcript);
  }, [recognition.transcript]);

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      stopSpeaking();
    }
  }, [isOpen, stopListening, stopSpeaking]);

  if (!isEligible && !sidebarOpened) return null;

  const closeAssistant = () => {
    recognition.stopListening();
    synthesis.stopSpeaking();
    setPendingConfirmation(null);
    setIsOpen(false);
  };

  const submitCommand = async (event) => {
    event.preventDefault();
    const command = input.trim();
    if (!command || isLoading) return;
    setIsLoading(true);
    setRequestError("");
    setResponseText("");
    setResponseDetails([]);
    setPendingConfirmation(null);
    recognition.stopListening();
    synthesis.stopSpeaking();
    try {
      const result = await executeVoiceCommand(command);
      if (!aliveRef.current) return;
      const formatted = formatReadResponse(result, language);
      if (result.execution === "awaiting_confirmation") {
        setPendingConfirmation({
          token: result.confirmationToken,
          expiresAt: result.confirmationExpiresAt,
        });
      }
      setResponseText(formatted.speech);
      setResponseDetails(formatted.details);
      synthesis.speak(formatted.speech, language);
    } catch (error) {
      if (aliveRef.current) {
        setRequestError(
          error?.message ||
            "The AI assistant is temporarily unavailable. Your command has not been submitted to any school records."
        );
      }
    } finally {
      if (aliveRef.current) setIsLoading(false);
    }
  };

  const confirmPendingAction = async () => {
    if (!pendingConfirmation?.token || isLoading) return;
    setIsLoading(true);
    setRequestError("");
    synthesis.stopSpeaking();
    try {
      const result = await confirmVoiceWrite(pendingConfirmation.token);
      if (!aliveRef.current) return;
      const formatted = formatReadResponse(result, language);
      setPendingConfirmation(null);
      setResponseText(formatted.speech);
      setResponseDetails(formatted.details);
      synthesis.speak(formatted.speech, language);
    } catch (error) {
      if (aliveRef.current) {
        setPendingConfirmation(null);
        setRequestError(
          error?.message ||
            "The confirmed action could not be completed. Check the school record before retrying."
        );
      }
    } finally {
      if (aliveRef.current) setIsLoading(false);
    }
  };

  return (
    <div className="voice-assistant-root">
      {isOpen && (
        <section
          aria-label="Voice AI Assistant"
          aria-modal="false"
          className="voice-assistant-panel"
          role="dialog"
        >
          <header className="voice-assistant-header">
            <div className="voice-assistant-heading">
              <span className="voice-assistant-avatar" aria-hidden="true">
                <FaRobot />
              </span>
              <div>
                <h2>Voice AI Assistant</h2>
                <p>Teacher command helper</p>
              </div>
            </div>
            <button
              aria-label="Close assistant"
              className="voice-assistant-icon-button"
              onClick={closeAssistant}
              type="button"
            >
              <FaTimes />
            </button>
          </header>

          <div className="voice-assistant-body" aria-live="polite">
            <p className="voice-assistant-notice">
              The assistant reads authorized school information. Any supported write requires a preview and your explicit confirmation.
            </p>

            <label className="voice-assistant-label" htmlFor="voice-assistant-language">
              Language
            </label>
            <select
              id="voice-assistant-language"
              className="voice-assistant-language"
              onChange={(event) => {
                setLanguage(event.target.value);
                recognition.stopListening();
              }}
              value={language}
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.name}
                </option>
              ))}
            </select>

            <form onSubmit={submitCommand}>
              <label className="voice-assistant-label" htmlFor="voice-assistant-command">
                Your command
              </label>
              <textarea
                autoComplete="off"
                id="voice-assistant-command"
                onChange={(event) => {
                  setInput(event.target.value);
                  if (pendingConfirmation) {
                    setPendingConfirmation(null);
                    setResponseText("");
                    setResponseDetails([]);
                  }
                }}
                placeholder="Speak or type a command…"
                rows={3}
                value={input}
              />
              <div className="voice-assistant-controls">
                {recognition.isListening ? (
                  <button
                    className="voice-assistant-secondary"
                    onClick={recognition.stopListening}
                    type="button"
                  >
                    <FaMicrophoneSlash aria-hidden="true" /> Stop listening
                  </button>
                ) : (
                  <button
                    aria-label="Start microphone"
                    className="voice-assistant-secondary"
                    disabled={Boolean(pendingConfirmation) || isLoading}
                    onClick={recognition.startListening}
                    type="button"
                  >
                    <FaMicrophone aria-hidden="true" /> Microphone
                  </button>
                )}
                <button
                  className="voice-assistant-primary"
                  disabled={!input.trim() || isLoading}
                  type="submit"
                >
                  {isLoading ? "Thinking…" : "Send command"}
                </button>
              </div>
            </form>

            {recognition.isListening && (
              <p className="voice-assistant-listening" role="status">
                <span aria-hidden="true" /> Listening… Speak now.
              </p>
            )}
            {recognition.error && (
              <p className="voice-assistant-error" role="alert">
                {recognition.error}
              </p>
            )}
            {requestError && (
              <p className="voice-assistant-error" role="alert">
                {requestError}
              </p>
            )}
            {responseText && (
              <div className="voice-assistant-response">
                <h3>Assistant response</h3>
                <p>{responseText}</p>
                {responseDetails.length > 0 && (
                  <ul className="voice-assistant-result-list">
                    {responseDetails.map((detail, index) => (
                      <li key={`${index}-${detail}`}>{detail}</li>
                    ))}
                  </ul>
                )}
                {pendingConfirmation && (
                  <div className="voice-assistant-confirmation">
                    <p>Do you want to confirm this action?</p>
                    <div className="voice-assistant-controls">
                      <button
                        className="voice-assistant-primary"
                        disabled={isLoading}
                        onClick={confirmPendingAction}
                        type="button"
                      >
                        {isLoading ? "Confirming…" : "Confirm"}
                      </button>
                      <button
                        className="voice-assistant-secondary"
                        disabled={isLoading}
                        onClick={() => {
                          setPendingConfirmation(null);
                          setResponseText("Action canceled. No school data was changed.");
                          setResponseDetails([]);
                        }}
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                {synthesis.isSpeaking && (
                  <p className="voice-assistant-listening" role="status">
                    Speaking response…
                  </p>
                )}
                {synthesis.notice && (
                  <p className="voice-assistant-muted">{synthesis.notice}</p>
                )}
                {synthesis.error && (
                  <p className="voice-assistant-error" role="alert">
                    {synthesis.error}
                  </p>
                )}
                <button
                  className="voice-assistant-secondary"
                  disabled={!synthesis.isSpeaking}
                  onClick={synthesis.stopSpeaking}
                  type="button"
                >
                  <FaVolumeUp aria-hidden="true" /> Stop speaking
                </button>
              </div>
            )}
          </div>
        </section>
      )}
      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close Voice AI Assistant" : "Open Voice AI Assistant"}
        className={`voice-assistant-launcher${isOpen ? " is-open" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {isOpen ? <FaTimes aria-hidden="true" /> : <FaRobot aria-hidden="true" />}
        <span>{isOpen ? "Close assistant" : "Voice AI"}</span>
      </button>
    </div>
  );
}

export {
  formatIntentResponse,
  formatReadResponse,
  isEligibleAssistant,
};
