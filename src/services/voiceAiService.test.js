import {
  checkVoiceAssistantEligibility,
  sendVoiceCommand,
  VoiceAiServiceError,
} from "./voiceAiService";

const authInstance = {
  currentUser: {
    getIdToken: jest.fn(),
  },
};

describe("voiceAiService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authInstance.currentUser.getIdToken.mockResolvedValue("verified-id-token");
  });

  it("sends the Firebase ID token to the existing Stage 2 endpoint", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        intent: "OPEN_MODULE",
        arguments: { module: "attendance" },
        route: "/attendance-dashboard",
        clarificationNeeded: false,
        missingFields: [],
        execution: "not_executed",
      }),
    });

    const result = await sendVoiceCommand("Open attendance", {
      authInstance,
      fetcher,
      academicContext: { className: "Class V" },
    });

    expect(fetcher).toHaveBeenCalledWith(
      "/api/voice-command",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer verified-id-token",
        }),
      })
    );
    expect(result.execution).toBe("not_executed");
  });

  it("checks active Teacher eligibility through the existing endpoint without Gemini", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, eligible: true }),
    });

    await expect(
      checkVoiceAssistantEligibility(authInstance, fetcher)
    ).resolves.toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      "/api/voice-command",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer verified-id-token" },
      })
    );
  });

  it("hides assistant eligibility for rejected or expired sessions", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ ok: false }),
    });
    await expect(
      checkVoiceAssistantEligibility(authInstance, fetcher)
    ).resolves.toBe(false);
  });

  it("fails closed when no Firebase user or ID token is available", async () => {
    await expect(
      sendVoiceCommand("command", {
        authInstance: { currentUser: null },
        fetcher: jest.fn(),
      })
    ).rejects.toMatchObject({ code: "AUTH_REQUIRED", status: 401 });

    authInstance.currentUser.getIdToken.mockRejectedValueOnce(
      new Error("expired")
    );
    await expect(
      sendVoiceCommand("command", {
        authInstance,
        fetcher: jest.fn(),
      })
    ).rejects.toMatchObject({ code: "TOKEN_UNAVAILABLE", status: 401 });
  });

  it("handles expired sessions without retrying and quota exhaustion without model fallback", async () => {
    const expiredFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ ok: false, code: "INVALID_OR_EXPIRED_TOKEN" }),
    });
    await expect(
      sendVoiceCommand("command", { authInstance, fetcher: expiredFetch })
    ).rejects.toMatchObject({ status: 401 });
    expect(expiredFetch).toHaveBeenCalledTimes(1);

    const limitedFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ ok: false, code: "GEMINI_RATE_LIMITED" }),
    });
    let quotaError;
    try {
      await sendVoiceCommand("command", {
        authInstance,
        fetcher: limitedFetch,
      });
    } catch (error) {
      quotaError = error;
    }
    expect(quotaError).toBeInstanceOf(VoiceAiServiceError);
    expect(quotaError.message).toMatch(/free quota/i);
    expect(limitedFetch).toHaveBeenCalledTimes(1);
    expect(limitedFetch.mock.calls[0][1].body).not.toMatch(/model|apiKey/i);
  });
});
