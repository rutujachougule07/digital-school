import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import VoiceAssistantWidget, {
  formatReadResponse,
  isEligibleAssistant,
} from "./VoiceAssistantWidget";

const mockOnAuthStateChanged = jest.fn();
const mockGetIdTokenResult = jest.fn();
const mockStartListening = jest.fn();
const mockStopListening = jest.fn();
const mockStopSpeaking = jest.fn();
const mockSpeak = jest.fn();
const mockExecuteVoiceCommand = jest.fn();
const mockConfirmVoiceWrite = jest.fn();
const mockCheckEligibility = jest.fn();
let authStateListener;

jest.mock("firebase/auth", () => ({
  onAuthStateChanged: (...args) => mockOnAuthStateChanged(...args),
  getIdTokenResult: (...args) => mockGetIdTokenResult(...args),
}));

jest.mock("../../firebase", () => ({ auth: { name: "test-auth" } }));
jest.mock("../../hooks/useVoiceRecognition", () => () => ({
  error: "",
  isListening: false,
  setError: jest.fn(),
  setTranscript: jest.fn(),
  startListening: mockStartListening,
  stopListening: mockStopListening,
  transcript: "",
}));
jest.mock("../../hooks/useVoiceSynthesis", () => () => ({
  error: "",
  isSpeaking: false,
  notice: "",
  speak: mockSpeak,
  stopSpeaking: mockStopSpeaking,
}));
jest.mock("../../services/voiceAiService", () => ({
  checkVoiceAssistantEligibility: (...args) => mockCheckEligibility(...args),
}));
jest.mock("../../services/voiceCommandExecutor", () => ({
  executeVoiceCommand: (...args) => mockExecuteVoiceCommand(...args),
  confirmVoiceWrite: (...args) => mockConfirmVoiceWrite(...args),
}));

describe("VoiceAssistantWidget", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOnAuthStateChanged.mockImplementation((auth, listener) => {
      authStateListener = listener;
      Promise.resolve().then(() => listener({ uid: "teacher-uid" }));
      return jest.fn();
    });
    mockGetIdTokenResult.mockResolvedValue({
      claims: {
        appRole: "teacher",
        role: "teacher",
        voiceAiEligible: true,
      },
    });
    mockCheckEligibility.mockResolvedValue(true);
    mockExecuteVoiceCommand.mockResolvedValue({
      ok: true,
      intent: "GET_TEACHER_TIMETABLE",
      arguments: { academicYear: "2025-2026" },
      route: "/attendance-dashboard",
      clarificationNeeded: false,
      missingFields: [],
      data: {
        available: true,
        weekday: "Monday",
        periods: [{ subject: "Mathematics", period: "1", day: "Monday", className: "V", division: "A" }],
      },
    });
    mockConfirmVoiceWrite.mockResolvedValue({
      ok: true,
      intent: "PREPARE_HOMEWORK_DRAFT",
      arguments: {},
      route: "/homework",
      clarificationNeeded: false,
      missingFields: [],
      execution: "write_completed",
      data: {
        available: true,
        confirmed: true,
        message: "Homework was saved successfully.",
        recordId: "hw_voice_123",
      },
    });
  });

  it("shows for authenticated eligible Teachers and Admins, not Demo claims", async () => {
    render(<VoiceAssistantWidget />);
    expect(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    ).toBeTruthy();

    mockGetIdTokenResult.mockResolvedValueOnce({
      claims: {
        appRole: "admin",
        role: "admin",
        voiceAiEligible: true,
      },
    });
    await act(async () => {
      await authStateListener({ uid: "admin-uid" });
    });
    expect(
      screen.getByRole("button", { name: /open voice ai assistant/i })
    ).toBeTruthy();

    await act(async () => {
      await authStateListener(null);
    });
    expect(
      screen.queryByRole("button", { name: /open voice ai assistant/i })
    ).toBeNull();
    expect(isEligibleAssistant({ appRole: "demo-admin", role: "admin" })).toBe(false);
    expect(
      isEligibleAssistant({
        appRole: "headmaster",
        role: "manager",
        voiceAiEligible: false,
      })
    ).toBe(false);
    expect(
      isEligibleAssistant({
        appRole: "Teacher",
        role: "Teacher",
        voiceAiEligible: true,
      })
    ).toBe(true);
    expect(mockCheckEligibility).toHaveBeenCalled();
  });

  it("opens from the sidebar event even while server eligibility is being verified", async () => {
    mockCheckEligibility.mockResolvedValueOnce(false);
    render(<VoiceAssistantWidget />);
    await act(async () => {
      window.dispatchEvent(new Event("open-ai-software-assistant"));
    });
    expect(
      await screen.findByRole("heading", { name: "Voice AI Assistant" })
    ).toBeTruthy();
  });

  it("hides the widget when the server does not confirm an active Teacher", async () => {
    mockCheckEligibility.mockResolvedValueOnce(false);
    render(<VoiceAssistantWidget />);
    await waitFor(() => {
      expect(mockCheckEligibility).toHaveBeenCalled();
    });
    expect(
      screen.queryByRole("button", { name: /open voice ai assistant/i })
    ).toBeNull();
  });

  it("supports typed fallback and displays the authorized server read result", async () => {
    render(<VoiceAssistantWidget />);
    fireEvent.click(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    );
    fireEvent.change(screen.getByLabelText(/your command/i), {
      target: { value: "Show my timetable" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send command/i }));

    expect((await screen.findAllByText(/Mathematics/i)).length).toBeGreaterThan(0);
    expect(mockExecuteVoiceCommand).toHaveBeenCalledWith("Show my timetable");
    expect(mockSpeak).toHaveBeenCalled();
    expect(screen.getByText(/explicit confirmation/i)).toBeTruthy();
  });

  it("shows a complete write preview and waits for the Confirm button", async () => {
    mockExecuteVoiceCommand.mockResolvedValueOnce({
      ok: true,
      intent: "PREPARE_HOMEWORK_DRAFT",
      arguments: {},
      route: "/homework",
      clarificationNeeded: false,
      missingFields: [],
      execution: "awaiting_confirmation",
      confirmationToken: "signed-preview-token",
      confirmationExpiresAt: "2026-03-16T04:35:00.000Z",
      data: {
        available: true,
        preview: {
          type: "homework",
          className: "Class V",
          division: "A",
          academicYear: "2025-2026",
          subject: "Mathematics",
          title: "Fractions",
          description: "Complete exercises 1 to 5.",
          assignedDate: "2026-03-16",
          dueDate: "2026-03-20",
          studentCount: 24,
        },
      },
    });
    render(<VoiceAssistantWidget />);
    fireEvent.click(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    );
    fireEvent.change(screen.getByLabelText(/your command/i), {
      target: { value: "Create fractions homework" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send command/i }));

    expect(
      (await screen.findAllByText("Do you want to confirm this action?")).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Complete exercises 1 to 5/i)).toBeTruthy();
    expect(screen.getByText(/all 24 active students/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /start microphone/i }).disabled).toBe(
      true
    );
    expect(mockConfirmVoiceWrite).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => {
      expect(mockConfirmVoiceWrite).toHaveBeenCalledWith(
        "signed-preview-token"
      );
    });
    expect(await screen.findByText(/Homework was saved successfully/i)).toBeTruthy();
  });

  it("cancels a write preview without sending confirmation", async () => {
    mockExecuteVoiceCommand.mockResolvedValueOnce({
      ok: true,
      intent: "PREPARE_LESSON_PLAN_DRAFT",
      arguments: {},
      route: "/teaching-diary",
      clarificationNeeded: false,
      missingFields: [],
      execution: "awaiting_confirmation",
      confirmationToken: "signed-preview-token",
      data: {
        available: true,
        preview: {
          type: "lesson-plan",
          className: "Class V",
          division: "A",
          academicYear: "2025-2026",
          subject: "Mathematics",
          topic: "Fractions",
          objectives: "Compare fractions.",
          activities: "Pair practice.",
          lessonDate: "2026-03-20",
        },
      },
    });
    render(<VoiceAssistantWidget />);
    fireEvent.click(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    );
    fireEvent.change(screen.getByLabelText(/your command/i), {
      target: { value: "Plan fractions lesson" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send command/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(mockConfirmVoiceWrite).not.toHaveBeenCalled();
    expect(screen.getByText(/Action canceled/i)).toBeTruthy();
  });

  it("handles command errors accessibly and keeps typed text available", async () => {
    mockExecuteVoiceCommand.mockRejectedValueOnce(
      new Error("The AI service is at its request limit and may have reached today's free quota.")
    );
    render(<VoiceAssistantWidget />);
    fireEvent.click(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    );
    const input = screen.getByLabelText(/your command/i);
    fireEvent.change(input, { target: { value: "Open attendance" } });
    fireEvent.click(screen.getByRole("button", { name: /send command/i }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/free quota/i);
    expect(input.value).toBe("Open attendance");
  });

  it("stops listening and speaking when the panel closes", async () => {
    render(<VoiceAssistantWidget />);
    fireEvent.click(
      await screen.findByRole("button", { name: /open voice ai assistant/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /close assistant/i }));
    await waitFor(() => {
      expect(mockStopListening).toHaveBeenCalled();
      expect(mockStopSpeaking).toHaveBeenCalled();
    });
  });

  it("formats real read results into concise speech and visible details", () => {
    const formatted = formatReadResponse(
      {
        intent: "GET_ATTENDANCE_SUMMARY",
        data: {
          available: true,
          range: "today",
          className: "Class V",
          division: "A",
          days: [
            {
              date: "2026-03-16",
              totalStudents: 2,
              unmarked: 1,
              counts: {
                present: 1,
                  absent: 0,
                  late: 1,
                  half_day: 0,
                  leave: 0,
              },
            },
          ],
        },
      },
      "en-IN"
    );

    expect(formatted.speech).toMatch(/1 present, 0 absent/i);
    expect(formatted.details.join(" ")).toMatch(/1 unmarked/i);
    expect(formatted.details.join(" ")).toMatch(/1 late/i);
  });

  it("formats individual attendance and a specifically requested weekday", () => {
    const attendance = formatReadResponse(
      {
        intent: "GET_ATTENDANCE_SUMMARY",
        data: {
          available: true,
          type: "student",
          range: "today",
          student: {
            name: "Ravi Kumar Patil",
            className: "V",
            division: "A",
            rollNo: "4",
          },
          days: [
            {
              date: "2026-03-16",
              unmarked: 0,
              counts: { present: 0, absent: 1 },
            },
          ],
        },
      },
      "en-IN"
    );
    expect(attendance.speech).toMatch(/Ravi Kumar Patil: absent/i);
    expect(attendance.details.join(" ")).toMatch(/roll 4/i);

    const timetable = formatReadResponse(
      {
        intent: "GET_TEACHER_TIMETABLE",
        data: {
          available: true,
          range: "weekday",
          weekday: "Monday",
          periods: [
            { subject: "Mathematics", period: "1", startTime: "09:00" },
          ],
        },
      },
      "en-IN"
    );
    expect(timetable.speech).toMatch(/Monday/);
    expect(timetable.speech).toMatch(/Mathematics/);
  });
});
