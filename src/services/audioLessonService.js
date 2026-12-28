import { auth } from "../firebase";

export const AUDIO_LESSON_API_ENDPOINT = "/api/audio-lessons";

export class AudioLessonServiceError extends Error {
  constructor(message, { code = "AUDIO_LESSON_ERROR", status = 0 } = {}) {
    super(message);
    this.name = "AudioLessonServiceError";
    this.code = code;
    this.status = status;
  }
}

async function sendRequest(
  { method = "GET", action, query = {}, body },
  { authInstance = auth, fetcher = fetch } = {}
) {
  const user = authInstance?.currentUser;
  if (!user) {
    throw new AudioLessonServiceError(
      "Sign in with an authorized school account to access audio lessons.",
      { code: "AUTH_REQUIRED", status: 401 }
    );
  }

  let token;
  try {
    token = await user.getIdToken();
  } catch {
    throw new AudioLessonServiceError(
      "Your secure session could not be refreshed. Sign in again.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }
  if (!token) {
    throw new AudioLessonServiceError(
      "Your secure session has expired. Sign in again.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }
  if (typeof fetcher !== "function") {
    throw new AudioLessonServiceError("The audio lesson service is unavailable.", {
      code: "FETCH_UNAVAILABLE",
    });
  }

  const params = new URLSearchParams({ action, ...query });
  let response;
  try {
    response = await fetcher(`${AUDIO_LESSON_API_ENDPOINT}?${params.toString()}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new AudioLessonServiceError(
      "Could not connect to the audio lesson service. Try again.",
      { code: "NETWORK_ERROR" }
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AudioLessonServiceError(
      "The audio lesson service returned an invalid response.",
      { code: "INVALID_RESPONSE", status: response.status }
    );
  }
  if (!response.ok || payload?.ok !== true) {
    throw new AudioLessonServiceError(
      payload?.error || "The audio lesson request could not be completed.",
      {
        code: payload?.code || "AUDIO_LESSON_ERROR",
        status: response.status,
      }
    );
  }
  return payload;
}

export async function getAudioLessonAssignments(options) {
  const result = await sendRequest({ action: "assignments" }, options);
  return result.assignments || [];
}

export async function listMyAudioLessons(options) {
  const result = await sendRequest({ action: "mine" }, options);
  return result.lessons || [];
}

export async function listPublishedAudioLessons(filters = {}, options) {
  const result = await sendRequest(
    {
      action: "published",
      query: {
        className: filters.className || "",
        division: filters.division || "",
        subject: filters.subject || "",
        chapter: filters.chapter || "",
      },
    },
    options
  );
  return result.lessons || [];
}

export async function generateAudioLessonScript(lesson, sourceContent, options) {
  const result = await sendRequest(
    {
      method: "POST",
      action: "generate",
      body: { action: "generate", lesson, sourceContent },
    },
    options
  );
  return result.script;
}

export async function saveAudioLesson(lesson, lessonId, options) {
  const result = await sendRequest(
    {
      method: "POST",
      action: "save",
      body: { action: "save", lesson, ...(lessonId ? { lessonId } : {}) },
    },
    options
  );
  return result.lesson;
}

export async function publishAudioLesson(lessonId, options) {
  return sendRequest(
    {
      method: "POST",
      action: "publish",
      body: { action: "publish", lessonId },
    },
    options
  );
}

export async function deleteAudioLesson(lessonId, options) {
  return sendRequest(
    {
      method: "POST",
      action: "delete",
      body: { action: "delete", lessonId },
    },
    options
  );
}
