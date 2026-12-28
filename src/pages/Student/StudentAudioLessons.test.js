import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import StudentAudioLessons from "./StudentAudioLessons";
import { listPublishedAudioLessons } from "../../services/audioLessonService";

const mockSpeak = jest.fn();
const mockStopSpeaking = jest.fn();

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
  listPublishedAudioLessons: jest.fn(),
}));

describe("StudentAudioLessons", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listPublishedAudioLessons.mockResolvedValue([
      {
        id: "lesson-1",
        title: "Fractions",
        className: "Class V",
        division: "A",
        subject: "Mathematics",
        chapter: "Fractions around us",
        audioType: "quick-revision",
        language: "en-IN",
        script: "A fraction is part of a whole.",
      },
    ]);
  });

  it("filters published lessons and plays their script in the selected language", async () => {
    render(<StudentAudioLessons />);

    expect(await screen.findByRole("heading", { name: "Fractions" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Filter by subject"), {
      target: { value: "Mathematics" },
    });
    fireEvent.change(screen.getByLabelText("Filter by chapter"), {
      target: { value: "Fractions around us" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Play / Replay" }));

    expect(mockSpeak).toHaveBeenCalledWith(
      "A fraction is part of a whole.",
      "en-IN",
      1
    );
    expect(listPublishedAudioLessons).toHaveBeenCalledWith();
  });
});
