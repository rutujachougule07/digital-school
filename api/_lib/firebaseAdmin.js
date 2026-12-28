const { cert, getApps, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");

const FIREBASE_PROJECT_ID = "digital-b1310";
const FIREBASE_ADMIN_APP_NAME = "digital-school-admin";

function parseServiceAccountFromEnv() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && String(rawJson).trim()) {
    const trimmed = String(rawJson).trim();
    const candidates = [trimmed];
    if (!trimmed.startsWith("{")) {
      try {
        candidates.push(Buffer.from(trimmed, "base64").toString("utf8"));
      } catch {
        // Ignore base64 decode errors and report below if JSON parsing fails.
      }
    }

    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate);
        if (parsed && typeof parsed === "object") {
          return normalizeServiceAccount(parsed);
        }
      } catch {
        // Try next candidate.
      }
    }
    return {
      error: "FIREBASE_SERVICE_ACCOUNT_JSON is set but is not valid JSON.",
    };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId || clientEmail || privateKey) {
    return normalizeServiceAccount({
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    });
  }

  return null;
}

function normalizeServiceAccount(raw) {
  const projectId = String(raw.project_id || raw.projectId || "").trim();
  const clientEmail = String(raw.client_email || raw.clientEmail || "").trim();
  const privateKey = String(raw.private_key || raw.privateKey || "")
    .replace(/\\n/g, "\n")
    .trim();

  if (!projectId || !clientEmail || !privateKey) {
    return {
      error:
        "Firebase service account is missing project_id, client_email, or private_key.",
    };
  }

  if (!privateKey.includes("BEGIN") || !privateKey.includes("PRIVATE KEY")) {
    return {
      error: "Firebase service account private_key is malformed.",
    };
  }

  return {
    credential: {
      projectId,
      clientEmail,
      privateKey,
    },
  };
}

function getFirebaseDatabaseUrl() {
  const url = String(
    process.env.FIREBASE_DATABASE_URL ||
      process.env.REACT_APP_FIREBASE_DATABASE_URL ||
      ""
  )
    .trim()
    .replace(/\/+$/, "");
  return url;
}

function getAdminConfigStatus() {
  const missing = [];
  const parsedAccount = parseServiceAccountFromEnv();

  if (!parsedAccount) {
    missing.push("FIREBASE_SERVICE_ACCOUNT_JSON");
  }
  const databaseURL = getFirebaseDatabaseUrl();
  if (!databaseURL) {
    missing.push("FIREBASE_DATABASE_URL");
  }

  if (parsedAccount?.error) {
    return {
      configured: false,
      missing,
      reason: parsedAccount.error,
      databaseURL,
    };
  }

  const configuredProjectId = String(
    process.env.FIREBASE_PROJECT_ID ||
      parsedAccount?.credential?.projectId ||
      ""
  ).trim();
  if (
    configuredProjectId !== FIREBASE_PROJECT_ID ||
    parsedAccount?.credential?.projectId !== FIREBASE_PROJECT_ID
  ) {
    return {
      configured: false,
      missing,
      reason: `Firebase Admin credentials must target project ${FIREBASE_PROJECT_ID}.`,
      databaseURL,
    };
  }

  try {
    const parsedDatabaseUrl = new URL(databaseURL);
    const databaseHost = parsedDatabaseUrl.hostname.toLowerCase();
    const projectId = FIREBASE_PROJECT_ID.toLowerCase();
    const isFirebaseProjectHost =
      databaseHost === `${projectId}.firebaseio.com` ||
      (databaseHost.startsWith(`${projectId}-default-rtdb.`) &&
        databaseHost.endsWith(".firebasedatabase.app"));
    if (parsedDatabaseUrl.protocol !== "https:" || !isFirebaseProjectHost) {
      throw new Error("Database URL project mismatch.");
    }
  } catch {
    return {
      configured: false,
      missing,
      reason: `Firebase Realtime Database URL must target project ${FIREBASE_PROJECT_ID}.`,
      databaseURL,
    };
  }

  if (missing.length > 0) {
    return {
      configured: false,
      missing,
      reason: `Missing required server environment variable(s): ${missing.join(", ")}.`,
      databaseURL,
    };
  }

  return {
    configured: true,
    missing: [],
    reason: "",
    credential: parsedAccount.credential,
    databaseURL,
  };
}

function getFirebaseAdminApp() {
  const status = getAdminConfigStatus();
  if (!status.configured) {
    const err = new Error(status.reason);
    err.code = "FIREBASE_ADMIN_NOT_CONFIGURED";
    err.missing = status.missing;
    throw err;
  }

  const appName = `${FIREBASE_ADMIN_APP_NAME}-${FIREBASE_PROJECT_ID}-${status.credential.clientEmail.replace(
    /[^A-Za-z0-9_-]/g,
    "_"
  )}`;
  const existing = getApps().find((candidate) => candidate.name === appName);
  if (existing) {
    if (existing.options.projectId !== FIREBASE_PROJECT_ID) {
      throw new Error(
        `Firebase Admin app project mismatch: expected ${FIREBASE_PROJECT_ID}.`
      );
    }
    return existing;
  }

  return initializeApp({
    credential: cert(status.credential),
    databaseURL: status.databaseURL,
    projectId: FIREBASE_PROJECT_ID,
  }, appName);
}

function getAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

function getAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}

function getAdminDatabase() {
  return getDatabase(getFirebaseAdminApp());
}

async function verifyFirebaseBearerToken(req, checkRevoked = false) {
  const status = getAdminConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      httpStatus: 503,
      code: "FIREBASE_ADMIN_NOT_CONFIGURED",
      error: status.reason,
    };
  }

  const authHeader = req?.headers?.authorization || req?.headers?.Authorization || "";
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      httpStatus: 401,
      code: "MISSING_BEARER_TOKEN",
      error: "Missing or invalid Authorization Bearer token.",
    };
  }

  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken) {
    return {
      ok: false,
      httpStatus: 401,
      code: "EMPTY_BEARER_TOKEN",
      error: "Bearer token is empty.",
    };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken, checkRevoked);
    return { ok: true, decoded };
  } catch (error) {
    return {
      ok: false,
      httpStatus: 401,
      code: "INVALID_OR_EXPIRED_TOKEN",
      error: error?.message || "Invalid or expired Firebase ID token.",
    };
  }
}

module.exports = {
  FIREBASE_PROJECT_ID,
  FieldValue,
  getAdminAuth,
  getAdminConfigStatus,
  getAdminDatabase,
  getAdminFirestore,
  getFirebaseAdminApp,
  getFirebaseDatabaseUrl,
  verifyFirebaseBearerToken,
};
