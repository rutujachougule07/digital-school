import React, { useEffect, useMemo, useState } from "react";
import { pdfjs } from "react-pdf";
import useVoiceSynthesis from "../../hooks/useVoiceSynthesis";
import {
  deleteAudioLesson,
  generateAudioLessonScript,
  getAudioLessonAssignments,
  listMyAudioLessons,
  publishAudioLesson,
  saveAudioLesson,
} from "../../services/audioLessonService";
import "../../services/pdfWorker";
import "../AudioLessons.css";

const AUDIO_TYPES = [
  ["full-lesson", "Full Lesson"],
  ["quick-revision", "Quick Revision"],
  ["story-explanation", "Story-based Explanation"],
  ["important-points", "Important Points"],
  ["question-answer", "Question & Answer"],
];
const LANGUAGES = [
  ["mr-IN", "Marathi"],
  ["hi-IN", "Hindi"],
  ["en-IN", "English"],
];
const MAX_PDF_SIZE = 8 * 1024 * 1024;
const MAX_PDF_PAGES = 100;
const MAX_SOURCE_LENGTH = 24000;
const MAX_SCRIPT_LENGTH = 24000;
const MAX_TITLE_LENGTH = 120;

function uniqueValues(rows, field) {
  return [...new Set(rows.map((row) => String(row[field] || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

async function extractPdfText(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isPdf) throw new Error("Please choose a PDF file.");
  if (file.size > MAX_PDF_SIZE) throw new Error("PDF files must be 8 MB or smaller.");

  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  }).promise;
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new Error(`PDFs must contain ${MAX_PDF_PAGES} pages or fewer.`);
  }
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str || "").join(" "));
  }
  const text = pages.join("\n").trim();
  if (!text) {
    throw new Error("No selectable text was found in the PDF. Paste the lesson text instead.");
  }
  if (text.length > MAX_SOURCE_LENGTH) {
    throw new Error("The extracted PDF text is too long. Use a shorter lesson or paste an excerpt.");
  }
  return text;
}

export default function AudioLessonCreator() {
  const [section, setSection] = useState("create");
  const [assignments, setAssignments] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [className, setClassName] = useState("");
  const [division, setDivision] = useState("");
  const [subject, setSubject] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [chapter, setChapter] = useState("");
  const [audioType, setAudioType] = useState("full-lesson");
  const [language, setLanguage] = useState("mr-IN");
  const [sourceContent, setSourceContent] = useState("");
  const [script, setScript] = useState("");
  const [scriptApproved, setScriptApproved] = useState(false);
  const [lessonId, setLessonId] = useState("");
  const [speed, setSpeed] = useState(1);
  const [expandedLesson, setExpandedLesson] = useState("");
  const synthesis = useVoiceSynthesis();

  const classOptions = useMemo(() => uniqueValues(assignments, "className"), [assignments]);
  const divisionOptions = useMemo(
    () =>
      uniqueValues(
        assignments.filter((row) => row.className === className),
        "division"
      ),
    [assignments, className]
  );
  const subjectOptions = useMemo(
    () =>
      uniqueValues(
        assignments.filter(
          (row) => row.className === className && row.division === division
        ),
        "subject"
      ),
    [assignments, className, division]
  );
  const yearOptions = useMemo(
    () =>
      uniqueValues(
        assignments.filter(
          (row) =>
            row.className === className &&
            row.division === division &&
            row.subject === subject
        ),
        "academicYear"
      ),
    [assignments, className, division, subject]
  );
  const selectedAssignment = assignments.find(
    (row) =>
      row.className === className &&
      row.division === division &&
      row.subject === subject &&
      row.academicYear === academicYear
  );

  useEffect(() => {
    let active = true;
    getAudioLessonAssignments()
      .then((items) => {
        if (!active) return;
        setAssignments(items);
        const first = items[0];
        if (first) {
          setClassName(first.className);
          setDivision(first.division);
          setSubject(first.subject);
          setAcademicYear(first.academicYear);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      synthesis.stopSpeaking();
    };
  }, [synthesis.stopSpeaking]);

  useEffect(() => {
    if (section !== "lessons") return;
    let active = true;
    setLoading(true);
    listMyAudioLessons()
      .then((items) => {
        if (active) setLessons(items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section]);

  const currentLesson = () => ({
    title: title.trim(),
    className,
    division,
    subject,
    academicYear,
    chapter: chapter.trim(),
    audioType,
    language,
  });

  const handlePdfUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const text = await extractPdfText(file);
      setSourceContent(text);
      setNotice(`Extracted lesson text from ${file.name}.`);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      event.target.value = "";
      setBusy(false);
    }
  };

  const handleGenerate = async () => {
    setError("");
    setNotice("");
    setScript("");
    setScriptApproved(false);
    if (
      !title.trim() ||
      !selectedAssignment ||
      !chapter.trim() ||
      !sourceContent.trim()
    ) {
      setError("Enter a title, choose an assigned class/subject, add a chapter, and provide lesson content.");
      return;
    }
    if (sourceContent.length > MAX_SOURCE_LENGTH) {
      setError("Lesson content must be 24,000 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      const generated = await generateAudioLessonScript(
        currentLesson(),
        sourceContent
      );
      setScript(generated);
      setNotice("Script generated. Review and edit it before approving.");
    } catch (generationError) {
      setError(generationError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    setError("");
    setNotice("");
    if (!script.trim() || !scriptApproved) {
      setError("Approve the final script before saving it as a lesson.");
      return;
    }
    setBusy(true);
    try {
      const saved = await saveAudioLesson(
        { ...currentLesson(), script },
        lessonId || undefined
      );
      setLessonId(saved.id);
      setNotice("Lesson script saved as a draft. No audio file was created or uploaded.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (lesson) => {
    if (!window.confirm(`Publish "${lesson.title}" for ${lesson.className} - ${lesson.division}?`)) {
      return;
    }
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await publishAudioLesson(lesson.id);
      setLessons((items) =>
        items.map((item) =>
          item.id === lesson.id
            ? { ...item, publicationStatus: "published", publishedAt: new Date().toISOString() }
            : item
        )
      );
      setNotice("Audio lesson published for its assigned class and division.");
    } catch (publishError) {
      setError(publishError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (lesson) => {
    if (!window.confirm(`Delete "${lesson.title}"? This cannot be undone.`)) return;
    setError("");
    setBusy(true);
    try {
      await deleteAudioLesson(lesson.id);
      setLessons((items) => items.filter((item) => item.id !== lesson.id));
      setNotice("Audio lesson deleted.");
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePlay = (text, speechLanguage) => {
    setError("");
    synthesis.speak(text, speechLanguage, speed);
  };

  if (loading && assignments.length === 0) {
    return <main className="audio-lessons-page"><p role="status">Loading assigned classes…</p></main>;
  }

  return (
    <main className="audio-lessons-page">
      <header className="audio-lessons-header">
        <div>
          <p className="audio-lessons-eyebrow">Teaching tools</p>
          <h1>AI Audio Lesson Creator</h1>
          <p>Create a lesson script with Gemini, review it, then play it with your browser’s voice.</p>
        </div>
      </header>

      <nav className="audio-lessons-tabs" aria-label="Audio lesson sections">
        {[
          ["create", "Create Audio Lesson"],
          ["lessons", "My Audio Lessons"],
          ["report", "Student Listening Report"],
        ].map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={section === key ? "active" : ""}
            aria-current={section === key ? "page" : undefined}
            onClick={() => {
              setSection(key);
              setError("");
              setNotice("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {error && <div className="audio-lessons-alert error" role="alert">{error}</div>}
      {notice && <div className="audio-lessons-alert success" role="status">{notice}</div>}
      {synthesis.error && <div className="audio-lessons-alert error" role="alert">{synthesis.error}</div>}
      {synthesis.notice && <div className="audio-lessons-alert info" role="status">{synthesis.notice}</div>}

      {section === "create" && (
        <section className="audio-lessons-card">
          {assignments.length === 0 ? (
            <p className="audio-lessons-empty">No assigned class, division, and subject combinations were found for this Teacher account.</p>
          ) : (
            <>
              <div className="audio-form-grid">
                <label>
                  Lesson title
                  <input value={title} maxLength={MAX_TITLE_LENGTH} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Fractions in everyday life" />
                </label>
                <label>
                  Class
                  <select value={className} onChange={(event) => {
                    const nextClass = event.target.value;
                    const first = assignments.find((row) => row.className === nextClass);
                    setClassName(nextClass);
                    setDivision(first?.division || "");
                    setSubject(first?.subject || "");
                    setAcademicYear(first?.academicYear || "");
                  }}>
                    {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  Division
                  <select value={division} onChange={(event) => {
                    const nextDivision = event.target.value;
                    const first = assignments.find((row) => row.className === className && row.division === nextDivision);
                    setDivision(nextDivision);
                    setSubject(first?.subject || "");
                    setAcademicYear(first?.academicYear || "");
                  }}>
                    {divisionOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  Subject
                  <select value={subject} onChange={(event) => {
                    const nextSubject = event.target.value;
                    const first = assignments.find((row) => row.className === className && row.division === division && row.subject === nextSubject);
                    setSubject(nextSubject);
                    setAcademicYear(first?.academicYear || "");
                  }}>
                    {subjectOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  Chapter
                  <input value={chapter} maxLength={160} onChange={(event) => setChapter(event.target.value)} placeholder="Chapter name or number" />
                </label>
                {yearOptions.length > 1 && (
                  <label>
                    Academic year
                    <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)}>
                      {yearOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>
                )}
                <label>
                  Audio type
                  <select value={audioType} onChange={(event) => setAudioType(event.target.value)}>
                    {AUDIO_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label>
                  Language
                  <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                    {LANGUAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              </div>

              <label className="audio-source-field">
                Lesson content
                <textarea
                  value={sourceContent}
                  maxLength={MAX_SOURCE_LENGTH}
                  onChange={(event) => setSourceContent(event.target.value)}
                  rows={7}
                  placeholder="Paste lesson notes or textbook content here. Gemini will stay within this material."
                />
                <span>{sourceContent.length.toLocaleString()} / {MAX_SOURCE_LENGTH.toLocaleString()} characters</span>
              </label>
              <label className="audio-upload">
                Or upload a text-based PDF (up to 8 MB, 100 pages)
                <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} disabled={busy} />
              </label>

              <div className="audio-action-row">
                <button type="button" className="audio-primary-button" onClick={handleGenerate} disabled={busy || assignments.length === 0}>
                  {busy ? "Working…" : script ? "Regenerate Script" : "Generate Script"}
                </button>
                {busy && <span role="status" className="audio-loading">Please wait while the lesson is processed.</span>}
              </div>

              {script && (
                <div className="audio-script-panel">
                  <label>
                    Review and edit generated script
                    <textarea
                      value={script}
                      maxLength={MAX_SCRIPT_LENGTH}
                      onChange={(event) => {
                        setScript(event.target.value);
                        setScriptApproved(false);
                      }}
                      rows={12}
                    />
                  </label>
                  <div className="audio-action-row">
                    <button
                      type="button"
                      className={scriptApproved ? "audio-secondary-button approved" : "audio-secondary-button"}
                      onClick={() => setScriptApproved((approved) => !approved)}
                    >
                      {scriptApproved ? "Script approved" : "Approve final script"}
                    </button>
                    <button
                      type="button"
                      className="audio-primary-button"
                      onClick={() => handlePlay(script, language)}
                      disabled={!scriptApproved}
                    >
                      Play
                    </button>
                    <button type="button" className="audio-secondary-button" onClick={synthesis.pauseSpeaking} disabled={!synthesis.isSpeaking || synthesis.isPaused}>Pause</button>
                    <button type="button" className="audio-secondary-button" onClick={synthesis.resumeSpeaking} disabled={!synthesis.isPaused}>Resume</button>
                    <button type="button" className="audio-secondary-button" onClick={synthesis.stopSpeaking} disabled={!synthesis.isSpeaking && !synthesis.isPaused}>Stop</button>
                    <label className="audio-speed-control">
                      Speech speed: {speed.toFixed(1)}×
                      <input type="range" min="0.6" max="1.5" step="0.1" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
                    </label>
                    <button type="button" className="audio-secondary-button" onClick={handleSaveDraft} disabled={busy || !scriptApproved}>Save Draft</button>
                  </div>
                  <p className="audio-disclaimer">Playback uses the voices installed in this browser/device. It does not create or save an MP3.</p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {section === "lessons" && (
        <section className="audio-lessons-card">
          <div className="audio-section-heading">
            <div><h2>My Audio Lessons</h2><p>Draft and published scripts for your assigned classes.</p></div>
            <button type="button" className="audio-secondary-button" onClick={() => {
              setLoading(true);
              listMyAudioLessons()
                .then((items) => setLessons(items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))))
                .catch((requestError) => setError(requestError.message))
                .finally(() => setLoading(false));
            }}>Refresh</button>
          </div>
          {loading ? <p role="status">Loading lessons…</p> : lessons.length === 0 ? (
            <p className="audio-lessons-empty">No lessons saved yet. Generate and approve a script, then save it as a draft.</p>
          ) : (
            <div className="audio-lesson-list">
              {lessons.map((lesson) => (
                <article className="audio-lesson-item" key={lesson.id}>
                  <div className="audio-lesson-summary">
                    <div>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.className} · {lesson.division} · {lesson.subject} · {lesson.chapter}</p>
                      <span className={`audio-status ${lesson.publicationStatus === "published" ? "published" : ""}`}>
                        {lesson.publicationStatus === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    <div className="audio-action-row">
                      <button type="button" className="audio-secondary-button" onClick={() => setExpandedLesson(expandedLesson === lesson.id ? "" : lesson.id)}>
                        {expandedLesson === lesson.id ? "Hide script" : "View script"}
                      </button>
                      {lesson.publicationStatus !== "published" && (
                        <button type="button" className="audio-primary-button" onClick={() => handlePublish(lesson)} disabled={busy}>Publish</button>
                      )}
                      <button type="button" className="audio-danger-button" onClick={() => handleDelete(lesson)} disabled={busy}>Delete</button>
                    </div>
                  </div>
                  {expandedLesson === lesson.id && (
                    <div className="audio-lesson-script">
                      <p>{lesson.audioType.replace(/-/g, " ")} · {lesson.language}</p>
                      <pre>{lesson.script}</pre>
                      <button type="button" className="audio-secondary-button" onClick={() => handlePlay(lesson.script, lesson.language)}>Play script</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {section === "report" && (
        <section className="audio-lessons-card">
          <h2>Student Listening Report</h2>
          <div className="audio-report-note">
            <strong>No verified listening activity is available.</strong>
            <p>Lessons use browser speech playback. Playback is not uploaded or reliably recorded, so this report does not show estimated listening time or completion counts.</p>
          </div>
        </section>
      )}
    </main>
  );
}

export { extractPdfText };
