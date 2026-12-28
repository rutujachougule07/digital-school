const {
  getAdminConfigStatus,
  getAdminDatabase,
  verifyFirebaseBearerToken,
} = require("./_lib/firebaseAdmin");
const { buildFirebaseUid } = require("./auth/firebase-session");
const {
  authorizeVoiceIntent,
  getAssignmentRows,
  isTeacherRecord,
} = require("./_lib/voicePermissions");
const {
  executeVoiceRead,
  extractStudentRollNumber,
  extractStudentSearchName,
} = require("./_lib/voiceReadServices");
const {
  VoiceWriteError,
  confirmVoiceWrite,
  getSigningKey,
  getTodayIsoDate,
  prepareVoiceWrite,
} = require("./_lib/voiceWriteServices");
const {
  buildVoiceIntentPrompt,
  sanitizeAcademicContext,
  sanitizeInstruction,
  validateVoiceIntent,
} = require("./_lib/voicePrompts");

const ADMIN_STATUS_TOKEN =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";
const NORMAL_USER_STATUS_TOKEN =
  "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654";
const BODY_LIMIT_BYTES = 8 * 1024;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash-lite";
const GEMINI_TIMEOUT_MS = 12000;

function respond(res, status, payload) {
  return res.status(status).json(payload);
}

async function getAuthorizedTeacher(req) {
  const firebaseConfig = getAdminConfigStatus();
  if (!firebaseConfig.configured) {
    return {
      ok: false,
      httpStatus: 503,
      code: "FIREBASE_ADMIN_NOT_CONFIGURED",
      error: firebaseConfig.reason,
      missing: firebaseConfig.missing,
    };
  }

  const tokenResult = await verifyFirebaseBearerToken(req, true);
  if (!tokenResult.ok) return tokenResult;

  try {
    return await loadTeacherContext(tokenResult.decoded);
  } catch (error) {
    console.error(
      "Unable to verify voice-command teacher:",
      error?.code || "RTDB_ERROR"
    );
    return {
      ok: false,
      httpStatus: 503,
      code: "TEACHER_PERMISSION_CHECK_UNAVAILABLE",
      error: "Authoritative teacher permissions could not be verified.",
    };
  }
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body, "utf8") > BODY_LIMIT_BYTES) {
      const error = new Error("Payload too large.");
      error.code = "PAYLOAD_TOO_LARGE";
      throw error;
    }
    return JSON.parse(req.body || "{}");
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > BODY_LIMIT_BYTES) {
        tooLarge = true;
        const error = new Error("Payload too large.");
        error.code = "PAYLOAD_TOO_LARGE";
        reject(error);
      }
    });
    req.on("end", () => {
      if (tooLarge) return;
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON request body."));
      }
    });
    req.on("error", reject);
  });
}

function normalizeIdentity(value) {
  return String(value ?? "").trim();
}

function findMatchingTeacherRecord(rawUserNode, udiseNumber) {
  if (!rawUserNode || typeof rawUserNode !== "object") return null;
  const candidates = [];
  if (
    !Array.isArray(rawUserNode) &&
    normalizeIdentity(rawUserNode.udiseNumber) === udiseNumber
  ) {
    candidates.push(rawUserNode);
  } else if (!Array.isArray(rawUserNode)) {
    Object.values(rawUserNode).forEach((value) => {
      if (
        value &&
        typeof value === "object" &&
        normalizeIdentity(value.udiseNumber) === udiseNumber
      ) {
        candidates.push(value);
      }
    });
  }
  return candidates.length === 1 ? candidates[0] : null;
}

async function loadTeacherContext(decodedToken) {
  const udiseNumber = normalizeIdentity(decodedToken?.udiseNumber);
  const mobileNumber = normalizeIdentity(decodedToken?.mobileNumber);
  const appRole = normalizeIdentity(decodedToken?.appRole).toLowerCase();
  const tokenRole = normalizeIdentity(decodedToken?.role).toLowerCase();

  if (appRole === "admin" || tokenRole === "admin") {
    return {
      ok: false,
      httpStatus: 403,
      code: "ADMIN_IDENTITY_REQUIRED",
      error: "Admin accounts are not permitted for this teacher endpoint.",
    };
  }

  if (
    !udiseNumber ||
    !/^[A-Za-z0-9_-]{4,30}$/.test(udiseNumber) ||
    !mobileNumber ||
    !/^[+0-9\s-]{5,20}$/.test(mobileNumber) ||
    decodedToken?.uid !== buildFirebaseUid(udiseNumber, mobileNumber) ||
    appRole !== "teacher" ||
    tokenRole !== "teacher" ||
    decodedToken?.voiceAiEligible !== true
  ) {
    return {
      ok: false,
      httpStatus: 403,
      code: "TEACHER_IDENTITY_REQUIRED",
      error: "This endpoint is available only to a verified teacher account.",
    };
  }

  const adminDatabase = getAdminDatabase();
  const [userSnapshot, schoolSnapshot] = await Promise.all([
    adminDatabase.ref(`user/${mobileNumber}`).get(),
    adminDatabase.ref(`Admin/${udiseNumber}`).get(),
  ]);
  if (!userSnapshot.exists()) {
    return {
      ok: false,
      httpStatus: 403,
      code: "TEACHER_RECORD_NOT_FOUND",
      error: "The authenticated teacher could not be verified against school permissions.",
    };
  }
  const userRecord = findMatchingTeacherRecord(
    userSnapshot.val(),
    udiseNumber
  );
  if (!userRecord || !isTeacherRecord(userRecord)) {
    return {
      ok: false,
      httpStatus: 403,
      code: "TEACHER_ROLE_REQUIRED",
      error: "The authoritative school record does not grant the Teacher role.",
    };
  }
  if (
    userRecord.status === ADMIN_STATUS_TOKEN ||
    userRecord.status !== NORMAL_USER_STATUS_TOKEN ||
    userRecord.isActive === false
  ) {
    return {
      ok: false,
      httpStatus: 403,
      code: "TEACHER_ACCOUNT_INACTIVE",
      error: "The authenticated account is not eligible for teacher access.",
    };
  }
  if (
    userRecord.mobileNumber &&
    normalizeIdentity(userRecord.mobileNumber) !== mobileNumber
  ) {
    return {
      ok: false,
      httpStatus: 403,
      code: "TEACHER_IDENTITY_MISMATCH",
      error: "The authenticated account identity could not be verified.",
    };
  }
  if (!schoolSnapshot.exists()) {
    return {
      ok: false,
      httpStatus: 403,
      code: "SCHOOL_RECORD_NOT_FOUND",
      error: "The school could not be verified.",
    };
  }
  const schoolRecord = schoolSnapshot.val() || {};
  if (normalizeIdentity(schoolRecord.userStatus).toLowerCase() !== "active") {
    return {
      ok: false,
      httpStatus: 403,
      code: "SCHOOL_INACTIVE",
      error: "The school account is not active.",
    };
  }
  if (schoolRecord.deactivationDate) {
    const deactivationDate = new Date(schoolRecord.deactivationDate);
    if (
      !Number.isNaN(deactivationDate.getTime()) &&
      new Date() > deactivationDate
    ) {
      return {
        ok: false,
        httpStatus: 403,
        code: "SCHOOL_PLAN_EXPIRED",
        error: "The school plan is not active.",
      };
    }
  }
  return {
    ok: true,
    uid: decodedToken.uid,
    udiseNumber,
    mobileNumber,
    userRecord,
    schoolRecord,
  };
}

function getGeminiConfiguration() {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      code: "GEMINI_API_KEY_NOT_CONFIGURED",
      error: "Server configuration is missing GEMINI_API_KEY.",
    };
  }
  const configuredModel = String(
    process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL
  ).trim();
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(configuredModel)) {
    return {
      ok: false,
      status: 503,
      code: "GEMINI_MODEL_INVALID",
      error: "Server configuration has an invalid GEMINI_MODEL.",
    };
  }
  return { ok: true, apiKey, model: configuredModel };
}

async function callGemini({
  apiKey,
  model,
  instruction,
  academicContext,
  currentDate,
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: buildVoiceIntentPrompt(
                  instruction,
                  academicContext,
                  currentDate
                ),
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0,
          maxOutputTokens: 700,
        },
      }),
    });
    if (response.status === 429) {
      const error = new Error("Gemini rate limit exceeded.");
      error.code = "GEMINI_RATE_LIMITED";
      error.status = 429;
      throw error;
    }
    if (!response.ok) {
      const error = new Error("Gemini request failed.");
      error.code = "GEMINI_UPSTREAM_ERROR";
      error.status = response.status;
      throw error;
    }
    const payload = await response.json();
    const text = payload?.candidates?.[0]?.content?.parts
      ?.map((part) => part?.text || "")
      .join("")
      .trim();
    if (!text) {
      const error = new Error("Gemini returned no structured response.");
      error.code = "GEMINI_INVALID_RESPONSE";
      throw error;
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const error = new Error("Gemini returned invalid JSON.");
      error.code = "GEMINI_INVALID_RESPONSE";
      throw error;
    }
    try {
      return validateVoiceIntent(parsed);
    } catch {
      const error = new Error("Gemini returned an invalid structured response.");
      error.code = "GEMINI_INVALID_RESPONSE";
      throw error;
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Authorization");

  if (req.method === "GET") {
    const teacherContext = await getAuthorizedTeacher(req);
    if (!teacherContext.ok) {
      return respond(res, teacherContext.httpStatus || 401, {
        ok: false,
        code: teacherContext.code || "TEACHER_IDENTITY_REQUIRED",
        ...(teacherContext.missing ? { missing: teacherContext.missing } : {}),
        error: teacherContext.error || "A verified active Teacher account is required.",
      });
    }
    return respond(res, 200, { ok: true, eligible: true });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return respond(res, 405, {
      ok: false,
      code: "METHOD_NOT_ALLOWED",
      error: "Method not allowed. Use GET or POST.",
    });
  }

  const teacherContext = await getAuthorizedTeacher(req);
  if (!teacherContext.ok) {
    return respond(res, teacherContext.httpStatus || 401, {
      ok: false,
      code: teacherContext.code,
      ...(teacherContext.httpStatus === 503 && teacherContext.missing
        ? { missing: teacherContext.missing }
        : {}),
      error:
        teacherContext.httpStatus === 503
          ? teacherContext.error
          : "A valid Firebase ID token is required.",
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (error) {
    return respond(res, error?.code === "PAYLOAD_TOO_LARGE" ? 413 : 400, {
      ok: false,
      code:
        error?.code === "PAYLOAD_TOO_LARGE"
          ? "PAYLOAD_TOO_LARGE"
          : "INVALID_REQUEST_BODY",
      error:
        error?.code === "PAYLOAD_TOO_LARGE"
          ? "Request body must be 8 KB or smaller."
          : "A valid JSON request body is required.",
    });
  }
  if (Object.prototype.hasOwnProperty.call(body, "confirmationToken")) {
    if (
      Object.keys(body).length !== 1 ||
      typeof body.confirmationToken !== "string"
    ) {
      return respond(res, 400, {
        ok: false,
        code: "INVALID_CONFIRMATION",
        error: "Only a valid confirmation token may be submitted.",
      });
    }
    try {
      const config = getAdminConfigStatus();
      const data = await confirmVoiceWrite({
        database: getAdminDatabase(),
        teacherContext,
        confirmationToken: body.confirmationToken,
        signingKey: getSigningKey(config.credential?.privateKey),
      });
      return respond(res, 200, {
        ok: true,
        intent: data.type,
        route: data.route,
        clarificationNeeded: false,
        missingFields: [],
        execution: "write_completed",
        data,
      });
    } catch (error) {
      if (error instanceof VoiceWriteError) {
        return respond(res, error.status, {
          ok: false,
          code: error.code,
          error: error.message,
        });
      }
      console.error(
        "Voice AI confirmed write failed:",
        error?.code || error?.message || "WRITE_ERROR"
      );
      return respond(res, 503, {
        ok: false,
        code: "VOICE_WRITE_FAILED",
        error: "The confirmed school record could not be saved. Please try again.",
      });
    }
  }

  const allowedBodyFields = new Set(["instruction", "academicContext"]);
  if (Object.keys(body).some((key) => !allowedBodyFields.has(key))) {
    return respond(res, 400, {
      ok: false,
      code: "UNSUPPORTED_REQUEST_FIELDS",
      error: "Only instruction and academicContext are accepted.",
    });
  }

  let instruction;
  let academicContext;
  try {
    instruction = sanitizeInstruction(body.instruction);
    academicContext = sanitizeAcademicContext(body.academicContext);
  } catch (error) {
    return respond(res, 400, {
      ok: false,
      code: "INVALID_INSTRUCTION",
      error: error.message,
    });
  }

  const geminiConfig = getGeminiConfiguration();
  if (!geminiConfig.ok) {
    return respond(res, geminiConfig.status, {
      ok: false,
      configured: false,
      code: geminiConfig.code,
      error: geminiConfig.error,
    });
  }

  let intentResult;
  try {
    intentResult = await callGemini({
      ...geminiConfig,
      instruction,
      academicContext,
      currentDate: getTodayIsoDate(),
    });
  } catch (error) {
    if (error?.code === "GEMINI_RATE_LIMITED") {
      return respond(res, 429, {
        ok: false,
        code: "GEMINI_RATE_LIMITED",
        error: "Gemini is rate limited. Try again later.",
      });
    }
    if (error?.name === "AbortError") {
      return respond(res, 504, {
        ok: false,
        code: "GEMINI_TIMEOUT",
        error: "The intent service timed out. Try again later.",
      });
    }
    if (error?.code === "GEMINI_INVALID_RESPONSE") {
      return respond(res, 502, {
        ok: false,
        code: "GEMINI_INVALID_RESPONSE",
        error: "The intent service returned an invalid response.",
      });
    }
    console.error("Gemini voice-command request failed:", error?.status || "network");
    return respond(res, 502, {
      ok: false,
      code: "GEMINI_UNAVAILABLE",
      error: "The intent service is temporarily unavailable.",
    });
  }

  const studentLookup =
    (intentResult.intent === "GET_STUDENT_INFORMATION" ||
      intentResult.intent === "GET_ATTENDANCE_SUMMARY") &&
    Boolean(
      extractStudentSearchName(body.instruction) ||
        extractStudentRollNumber(body.instruction)
    );
  const permissionResult = authorizeVoiceIntent(
    intentResult,
    teacherContext.userRecord,
    teacherContext.schoolRecord,
    { studentLookup }
  );
  if (!permissionResult.ok) {
    return respond(res, 403, {
      ok: false,
      code: permissionResult.code,
      error: permissionResult.error,
    });
  }

  const readOnlyIntents = new Set([
    "GET_ATTENDANCE_SUMMARY",
    "GET_STUDENT_INFORMATION",
    "GET_TEACHER_TIMETABLE",
  ]);
  const writeIntents = new Set([
    "PREPARE_ATTENDANCE_DRAFT",
    "PREPARE_HOMEWORK_DRAFT",
    "PREPARE_LESSON_PLAN_DRAFT",
  ]);
  if (
    !readOnlyIntents.has(intentResult.intent) &&
    !writeIntents.has(intentResult.intent) &&
    intentResult.intent !== "OPEN_MODULE"
  ) {
    return respond(res, 403, {
      ok: false,
      code: "READ_ONLY_INTENT_REQUIRED",
      error: "Only read-only attendance, student information, and timetable requests are supported.",
    });
  }

  if (permissionResult.clarificationNeeded) {
    return respond(res, 200, {
      ok: true,
      intent: permissionResult.intent,
      arguments: permissionResult.arguments,
      route: permissionResult.route,
      clarificationNeeded: true,
      missingFields: permissionResult.missingFields,
      execution: "not_executed",
      ...(intentResult.intent === "OPEN_MODULE"
        ? {}
        : {
            data: {
              available: false,
              needsClarification: true,
              message: "Please clarify the missing class, division, academic year, or other requested detail.",
            },
          }),
    });
  }

  if (writeIntents.has(intentResult.intent)) {
    try {
      const config = getAdminConfigStatus();
      const writePreview = await prepareVoiceWrite({
        database: getAdminDatabase(),
        udiseNumber: teacherContext.udiseNumber,
        uid: teacherContext.uid,
        intentResult,
        instruction: body.instruction,
        arguments: permissionResult.arguments,
        signingKey: getSigningKey(config.credential?.privateKey),
      });
      if (writePreview.clarificationNeeded) {
        return respond(res, 200, {
          ok: true,
          intent: permissionResult.intent,
          arguments: permissionResult.arguments,
          route: permissionResult.route,
          clarificationNeeded: true,
          missingFields: writePreview.missingFields,
          execution: "not_executed",
          data: {
            available: false,
            needsClarification: true,
            message: "Please clarify the missing details before a write preview can be prepared.",
          },
        });
      }
      return respond(res, 200, {
        ok: true,
        intent: permissionResult.intent,
        arguments: permissionResult.arguments,
        route: permissionResult.route,
        clarificationNeeded: false,
        missingFields: [],
        execution: "awaiting_confirmation",
        confirmationToken: writePreview.confirmationToken,
        confirmationExpiresAt: writePreview.confirmationExpiresAt,
        data: {
          available: true,
          preview: writePreview.preview,
        },
      });
    } catch (error) {
      if (error instanceof VoiceWriteError) {
        return respond(res, error.status, {
          ok: false,
          code: error.code,
          error: error.message,
        });
      }
      console.error(
        "Voice AI write preview failed:",
        error?.code || error?.message || "WRITE_PREVIEW_ERROR"
      );
      return respond(res, 503, {
        ok: false,
        code: "VOICE_WRITE_PREVIEW_FAILED",
        error: "A secure write preview could not be prepared. No school record was changed.",
      });
    }
  }

  let data;
  if (readOnlyIntents.has(intentResult.intent)) {
    try {
      data = await executeVoiceRead({
        database: getAdminDatabase(),
        udiseNumber: teacherContext.udiseNumber,
        userRecord: teacherContext.userRecord,
        intentResult: {
          ...intentResult,
          arguments: permissionResult.arguments,
        },
        instruction: body.instruction,
        assignments: getAssignmentRows(
          teacherContext.userRecord.assignedclass
        ),
      });
    } catch (error) {
      console.error(
        "Voice AI school data read failed:",
        error?.code || error?.message || "DATA_READ_ERROR"
      );
      return respond(res, 503, {
        ok: false,
        code: "SCHOOL_DATA_READ_FAILED",
        error: "School information could not be read securely. Please try again later.",
      });
    }
  }

  return respond(res, 200, {
    ok: true,
    intent: permissionResult.intent,
    arguments: permissionResult.arguments,
    route: permissionResult.route,
    clarificationNeeded: permissionResult.clarificationNeeded,
    missingFields: permissionResult.missingFields,
    ...(data ? { data } : {}),
    execution: readOnlyIntents.has(intentResult.intent)
      ? "read_only"
      : "not_executed",
  });
}

module.exports = handler;
module.exports.callGemini = callGemini;
module.exports.findMatchingTeacherRecord = findMatchingTeacherRecord;
module.exports.getGeminiConfiguration = getGeminiConfiguration;
module.exports.loadTeacherContext = loadTeacherContext;
module.exports.parseJsonBody = parseJsonBody;
