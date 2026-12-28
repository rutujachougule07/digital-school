import React, { useEffect, useMemo, useState } from "react";
import useVoiceSynthesis from "../../hooks/useVoiceSynthesis";
import { listPublishedAudioLessons } from "../../services/audioLessonService";
import "../AudioLessons.css";

export default function StudentAudioLessons() {
  const [lessons, setLessons] = useState([]);
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [activeLessonId, setActiveLessonId] = useState("");
  const [speed, setSpeed] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const synthesis = useVoiceSynthesis();

  useEffect(() => {
    let active = true;
    listPublishedAudioLessons()
      .then((items) => {
        if (active) setLessons(items);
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

  const subjects = useMemo(
    () => [...new Set(lessons.map((lesson) => lesson.subject).filter(Boolean))].sort(),
    [lessons]
  );
  const chapters = useMemo(
    () =>
      [...new Set(
        lessons
          .filter((lesson) => !subject || lesson.subject === subject)
          .map((lesson) => lesson.chapter)
          .filter(Boolean)
      )].sort(),
    [lessons, subject]
  );
  const visibleLessons = lessons.filter(
    (lesson) =>
      (!subject || lesson.subject === subject) &&
      (!chapter || lesson.chapter === chapter)
  );

  return (
    <main className="audio-lessons-page">
      <header className="audio-lessons-header">
        <div>
          <p className="audio-lessons-eyebrow">Learning library</p>
          <h1>Student Audio Lessons</h1>
          <p>Listen to lessons published for your verified class and division.</p>
        </div>
      </header>

      {error && <div className="audio-lessons-alert error" role="alert">{error}</div>}
      {synthesis.error && <div className="audio-lessons-alert error" role="alert">{synthesis.error}</div>}
      {synthesis.notice && <div className="audio-lessons-alert info" role="status">{synthesis.notice}</div>}

      <section className="audio-lessons-card">
        <div className="audio-student-filters">
          <label>
            Filter by subject
            <select value={subject} onChange={(event) => {
              setSubject(event.target.value);
              setChapter("");
            }}>
              <option value="">All subjects</option>
              {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Filter by chapter
            <select value={chapter} onChange={(event) => setChapter(event.target.value)}>
              <option value="">All chapters</option>
              {chapters.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="audio-speed-control">
            Speech speed: {speed.toFixed(1)}×
            <input type="range" min="0.6" max="1.5" step="0.1" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
          </label>
        </div>

        {loading ? (
          <p role="status">Loading published lessons…</p>
        ) : visibleLessons.length === 0 ? (
          <p className="audio-lessons-empty">No published audio lessons are available for this class and division yet.</p>
        ) : (
          <div className="audio-lesson-list">
            {visibleLessons.map((lesson) => (
              <article className="audio-lesson-item" key={lesson.id}>
                <div className="audio-lesson-summary">
                  <div>
                    <h2>{lesson.title}</h2>
                    <p>{lesson.subject} · {lesson.chapter} · {lesson.className} - {lesson.division}</p>
                    <span className="audio-status published">{lesson.audioType.replace(/-/g, " ")}</span>
                  </div>
                  <div className="audio-action-row">
                    <button type="button" className="audio-primary-button" onClick={() => {
                      setError("");
                      setActiveLessonId(lesson.id);
                      synthesis.speak(lesson.script, lesson.language, speed);
                    }}>Play / Replay</button>
                    {activeLessonId === lesson.id && (
                      <>
                        <button type="button" className="audio-secondary-button" onClick={synthesis.pauseSpeaking} disabled={!synthesis.isSpeaking || synthesis.isPaused}>Pause</button>
                        <button type="button" className="audio-secondary-button" onClick={synthesis.resumeSpeaking} disabled={!synthesis.isPaused}>Resume</button>
                        <button type="button" className="audio-secondary-button" onClick={synthesis.stopSpeaking} disabled={!synthesis.isSpeaking && !synthesis.isPaused}>Stop</button>
                      </>
                    )}
                  </div>
                </div>
                <details className="audio-student-script">
                  <summary>View lesson description and script</summary>
                  <p>{lesson.audioType.replace(/-/g, " ")} · {lesson.language}</p>
                  <pre>{lesson.script}</pre>
                </details>
              </article>
            ))}
          </div>
        )}
        <p className="audio-disclaimer">Audio is played by your browser/device and is not saved as an MP3.</p>
      </section>
    </main>
  );
}
