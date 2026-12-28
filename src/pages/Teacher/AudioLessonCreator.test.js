import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { pdfjs } from "react-pdf";
import AudioLessonCreator, { extractPdfText } from "./AudioLessonCreator";
import {
  deleteAudioLesson,
  generateAudioLessonScript,
  getAudioLessonAssignments,
  listMyAudioLessons,
  publishAudioLesson,
  saveAudioLesson,
} from "../../services/audioLessonService";

const mockSpeak = jest.fn();
const mockStopSpeaking = jest.fn();

jest.mock("react-pdf", () => ({
  pdfjs: {
    GlobalWorkerOptions: {},
    getDocument: jest.fn(),
  },
}));

jest.mock("../../services/pdfWorker", () => ({}));

jest.mock("../../hooks/useVoiceSynthesis", () => () => ({
  error: "",
  isPaused: false,
  isSpeaking: false,
  notice: "",
  pauseSpeaking: jest.fn(),
  resumeSpeaking: jest.fn(),
  speak: (...args) => mockSpeak(...args),
  stopSpeaking: mockStopSpeaking,
}));

jest.mock("../../services/audioLessonService", () => ({
  deleteAudioLesson: jest.fn(),
  generateAudioLessonScript: jest.fn(),
  getAudioLessonAssignments: jest.fn(),
  listMyAudioLessons: jest.fn(),
  publishAudioLesson: jest.fn(),
  saveAudioLesson: jest.fn(),
}));

describe("AudioLessonCreator", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAudioLessonAssignments.mockResolvedValue([
      {
        academicYear: "2026-2027",
        className: "Class V",
        division: "A",
        subject: "Mathematics",
      },
    ]);
    listMyAudioLessons.mockResolvedValue([]);
    generateAudioLessonScript
      .mockResolvedValueOnce("First generated script.")
      .mockResolvedValue("Improved generated script.");
    saveAudioLesson.mockResolvedValue({ id: "lesson-1" });
    publishAudioLesson.mockResolvedValue({ ok: true });
    deleteAudioLesson.mockResolvedValue({ ok: true });
  });

  it("supports generating, editing, regenerating, approving, playback, and saving the final script", async () => {
    render(<AudioLessonCreator />);

    await screen.findByLabelText("Lesson title");
    fireEvent.change(screen.getByLabelText("Lesson title"), {
      target: { value: "Fractions" },
    });
    fireEvent.change(screen.getByLabelText("Chapter"), {
      target: { value: "Fractions around us" },
    });
    fireEvent.change(screen.getByLabelText(/Lesson content/), {
      target: { value: "A fraction represents equal parts of a whole." },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Generate Script" }));

    const scriptEditor = await screen.findByLabelText("Review and edit generated script");
    expect(scriptEditor.value).toBe("First generated script.");
    fireEvent.change(scriptEditor, { target: { value: "Teacher-edited script." } });
    expect(screen.getByRole("button", { name: "Play" }).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Regenerate Script" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Review and edit generated script").value).toBe(
        "Improved generated script."
      );
    });
    fireEvent.change(screen.getByLabelText("Review and edit generated script"), {
      target: { value: "Approved final script." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve final script" }));
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(mockSpeak).toHaveBeenCalledWith("Approved final script.", "mr-IN", 1);

    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    await waitFor(() => {
      expect(saveAudioLesson).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Fractions",
          chapter: "Fractions around us",
          script: "Approved final script.",
        }),
        undefined
      );
    });
  });

  it("extracts only text from size-limited PDF files without persisting the PDF", async () => {
    pdfjs.getDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => ({
          getTextContent: async () => ({
            items: [{ str: "Lesson" }, { str: "text" }],
          }),
        }),
      }),
    });
    const file = {
      type: "application/pdf",
      name: "lesson.pdf",
      size: 12,
      arrayBuffer: async () => new ArrayBuffer(4),
    };

    await expect(extractPdfText(file)).resolves.toBe("Lesson text");
    expect(pdfjs.getDocument).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.any(Uint8Array) })
    );
  });
});
