import { auth } from "../firebase";

const API_ENDPOINT = "/api/voice-command";

function getDefaultFetch() {
  return typeof fetch === "function" ? fetch : null;
}

export class VoiceAiServiceError extends Error {
  constructor(message, { code = "VOICE_AI_ERROR", status = 0 } = {}) {
    super(message);
    this.name = "VoiceAiServiceError";
    this.code = code;
    this.status = status;
  }
}

export async function checkVoiceAssistantEligibility(
  authInstance = auth,
  fetcher = getDefaultFetch()
) {
  if (!authInstance?.currentUser) return false;
  if (typeof fetcher !== "function") {
    throw new VoiceAiServiceError("The secure AI connection is unavailable.", {
      code: "FETCH_UNAVAILABLE",
    });
  }

  let token;
  try {
    token = await authInstance.currentUser.getIdToken();
  } catch {
    return false;
  }
  if (!token) return false;

  let response;
  try {
    response = await fetcher(API_ENDPOINT, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new VoiceAiServiceError(
      "Could not verify the active Teacher session. The assistant is unavailable.",
      { code: "NETWORK_ERROR" }
    );
  }

  if (response.status === 401 || response.status === 403) return false;
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    throw new VoiceAiServiceError(
      "The secure Teacher verification returned an invalid response.",
      { code: "INVALID_RESPONSE", status: response.status }
    );
  }
  if (!response.ok) {
    throw new VoiceAiServiceError(
      getFriendlyError(response.status, payload?.code),
      { code: payload?.code || "VOICE_AI_ERROR", status: response.status }
    );
  }
  return payload?.ok === true && payload?.eligible === true;
}

function getFriendlyError(status, code) {
  if (status === 401) {
    return "Your secure session has expired. Sign in again to use the assistant.";
  }
  if (status === 403) {
    return "Your active Teacher account or permissions do not allow this command.";
  }
  if (status === 429 || code === "GEMINI_RATE_LIMITED") {
    return "The AI service is at its request limit and may have reached today's free quota. Please try again later.";
  }
  if (code === "FIREBASE_ADMIN_NOT_CONFIGURED" || code === "TEACHER_PERMISSION_CHECK_UNAVAILABLE") {
    return "The secure school connection is not configured or is temporarily unavailable.";
  }
  if (code === "GEMINI_API_KEY_NOT_CONFIGURED") {
    return "The AI assistant is not configured yet. You can keep editing your command and try again later.";
  }
  if (code === "GEMINI_TIMEOUT") {
    return "The AI service took too long to respond. Please try again later.";
  }
  if (code === "CONFIRMATION_EXPIRED" || code === "CONFIRMATION_REUSED") {
    return "This confirmation is no longer valid. Submit the command again for a fresh preview.";
  }
  if (code === "INVALID_CONFIRMATION") {
    return "The confirmation does not match the preview. No action was confirmed.";
  }
  if (code === "VOICE_WRITE_FAILED") {
    return "The save could not be completed. Check the school record before trying again.";
  }
  if (code === "CONFIRMATION_RESULT_UNKNOWN") {
    return "The confirmation response was not received. Check the school record before submitting again.";
  }
  return "The AI assistant is temporarily unavailable. Your command has not been submitted to any school records.";
}

async function sendAuthenticatedRequest(
  body,
  { authInstance = auth, fetcher = getDefaultFetch() } = {}
) {
  if (!authInstance?.currentUser) {
    throw new VoiceAiServiceError(
      "Sign in with an authenticated Teacher account to use the assistant.",
      { code: "AUTH_REQUIRED", status: 401 }
    );
  }
  if (typeof fetcher !== "function") {
    throw new VoiceAiServiceError("The secure AI connection is unavailable.", {
      code: "FETCH_UNAVAILABLE",
    });
  }

  let token;
  try {
    token = await authInstance.currentUser.getIdToken();
  } catch {
    throw new VoiceAiServiceError(
      "Your secure session could not be refreshed. Sign in again and retry.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }
  if (!token) {
    throw new VoiceAiServiceError(
      "Your secure session has expired. Sign in again to use the assistant.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }

  let response;
  try {
    response = await fetcher(API_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    if (body.confirmationToken) {
      throw new VoiceAiServiceError(
        getFriendlyError(0, "CONFIRMATION_RESULT_UNKNOWN"),
        { code: "CONFIRMATION_RESULT_UNKNOWN" }
      );
    }
    throw new VoiceAiServiceError(
      "Could not connect to the AI assistant. Check your connection and try again.",
      { code: "NETWORK_ERROR" }
    );
  }

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    if (body.confirmationToken) {
      throw new VoiceAiServiceError(
        getFriendlyError(0, "CONFIRMATION_RESULT_UNKNOWN"),
        { code: "CONFIRMATION_RESULT_UNKNOWN" }
      );
    }
    throw new VoiceAiServiceError(
      "The AI assistant returned an invalid response. Please try again later.",
      { code: "INVALID_RESPONSE", status: response.status }
    );
  }
  if (!response.ok || payload?.ok !== true) {
    const code = payload?.code || "VOICE_AI_ERROR";
    throw new VoiceAiServiceError(getFriendlyError(response.status, code), {
      code,
      status: response.status,
    });
  }
  return payload;
}

export async function sendVoiceCommand(instruction, options = {}) {
  return sendAuthenticatedRequest(
    { instruction, academicContext: options.academicContext },
    options
  );
}

export async function confirmVoiceWrite(confirmationToken, options = {}) {
  if (typeof confirmationToken !== "string" || !confirmationToken) {
    throw new VoiceAiServiceError("The confirmation preview is no longer available.", {
      code: "INVALID_CONFIRMATION",
    });
  }
  return sendAuthenticatedRequest({ confirmationToken }, options);
}

export { API_ENDPOINT, getFriendlyError };
