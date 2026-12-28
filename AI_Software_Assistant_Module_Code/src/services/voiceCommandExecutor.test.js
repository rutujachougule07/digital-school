import {
  executeVoiceCommand,
  validateVoiceCommandResult,
} from "./voiceCommandExecutor";
import { sendVoiceCommand, VoiceAiServiceError } from "./voiceAiService";

jest.mock("./voiceAiService", () => {
  const actual = jest.requireActual("./voiceAiService");
  return {
    ...actual,
    sendVoiceCommand: jest.fn(),
  };
});

describe("voiceCommandExecutor", () => {
  it("uses the authenticated endpoint and returns a validated read result", async () => {
    const result = {
      ok: true,
      intent: "GET_ATTENDANCE_SUMMARY",
      arguments: { className: "Class V", division: "A" },
      route: "/attendance-dashboard",
      clarificationNeeded: false,
      missingFields: [],
      data: { available: true, days: [] },
    };
    sendVoiceCommand.mockResolvedValue(result);

    await expect(executeVoiceCommand("Show today's attendance")).resolves.toBe(
      result
    );
    expect(sendVoiceCommand).toHaveBeenCalledWith(
      "Show today's attendance",
      undefined
    );
  });

  it("rejects unknown intents and read results without returned data", () => {
    const base = {
      ok: true,
      arguments: {},
      route: "/attendance-dashboard",
      clarificationNeeded: false,
      missingFields: [],
    };
    expect(() =>
      validateVoiceCommandResult({ ...base, intent: "RUN_QUERY" })
    ).toThrow(VoiceAiServiceError);
    expect(() =>
      validateVoiceCommandResult({
        ...base,
        intent: "GET_ATTENDANCE_SUMMARY",
      })
    ).toThrow(VoiceAiServiceError);
  });
});
