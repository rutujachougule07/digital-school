const crypto = require("crypto");
const {
  FieldValue,
  getAdminAuth,
  getAdminConfigStatus,
  getAdminDatabase,
  getAdminFirestore,
} = require("../_lib/firebaseAdmin");

const ADMIN_STATUS_TOKEN =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";

const FIRESTORE_ALLOWED_ROLES = new Set([
  "admin",
  "Admin",
  "manager",
  "Manager",
  "teacher",
  "Teacher",
  "staff",
  "Staff",
]);

function normalizeUdise(value) {
  return String(value ?? "").trim();
}

function normalizeMobile(value) {
  return String(value ?? "").trim();
}

function safePasswordMatches(expectedPassword, providedPassword) {
  if (
    typeof expectedPassword !== "string" ||
    typeof providedPassword !== "string" ||
    !expectedPassword.length
  ) {
    return false;
  }
  const a = Buffer.from(expectedPassword, "utf8");
  const b = Buffer.from(providedPassword, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function sanitizeUidSegment(value, fallback = "user") {
  const cleaned = String(value ?? "")
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "_");
  return cleaned || fallback;
}

function buildFirebaseUid(udiseNumber, mobileNumber) {
  const udisePart = sanitizeUidSegment(udiseNumber, "school").slice(0, 40);
  const mobilePart = sanitizeUidSegment(mobileNumber, "user").slice(0, 40);
  return `ds_${udisePart}_${mobilePart}`.slice(0, 128);
}

function resolveUserRoles(userRecord) {
  const rawRole = String(userRecord?.role || "").trim();
  const isAdminUser =
    userRecord?.status === ADMIN_STATUS_TOKEN ||
    rawRole.toLowerCase() === "admin";

  if (isAdminUser) {
    return {
      appRole: "admin",
      firestoreRole: "admin",
      voiceAiEligible: true,
    };
  }

  const effectiveAppRole = rawRole || "teacher";
  const lower = effectiveAppRole.toLowerCase();
  const isTeacher = lower === "teacher";

  let firestoreRole = "staff";
  if (FIRESTORE_ALLOWED_ROLES.has(effectiveAppRole)) {
    firestoreRole = effectiveAppRole;
  } else if (["headmaster", "principal", "hm"].includes(lower)) {
    firestoreRole = "manager";
  }

  return {
    appRole: effectiveAppRole,
    firestoreRole,
    voiceAiEligible: isTeacher,
  };
}

function selectMatchingUserRecord(rawUserNode, normalizedUdise) {
  if (!rawUserNode || typeof rawUserNode !== "object") {
    return null;
  }

  if (
    "udiseNumber" in rawUserNode &&
    normalizeUdise(rawUserNode.udiseNumber) === normalizedUdise
  ) {
    return rawUserNode;
  }

  const candidates = Object.values(rawUserNode);
  for (const candidate of candidates) {
    if (
      candidate &&
      typeof candidate === "object" &&
      normalizeUdise(candidate.udiseNumber) === normalizedUdise
    ) {
      return candidate;
    }
  }
  return null;
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    return JSON.parse(req.body || "{}");
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 32 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      ok: false,
      error: "Method not allowed. Use POST.",
    });
  }

  const configStatus = getAdminConfigStatus();
  if (!configStatus.configured) {
    return res.status(503).json({
      ok: false,
      configured: false,
      code: "FIREBASE_ADMIN_NOT_CONFIGURED",
      missing: configStatus.missing,
      error: configStatus.reason,
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch {
    return res.status(400).json({
      ok: false,
      error: "Invalid JSON request body.",
    });
  }

  const mobileNumber = normalizeMobile(body?.mobileNumber);
  const udiseNumber = normalizeUdise(body?.udiseNumber);
  const password = typeof body?.password === "string" ? body.password : "";

  if (
    !mobileNumber ||
    !udiseNumber ||
    !password ||
    mobileNumber.length > 20 ||
    udiseNumber.length > 30 ||
    password.length > 128 ||
    !/^[+0-9\s-]{5,20}$/.test(mobileNumber) ||
    !/^[A-Za-z0-9_-]{4,30}$/.test(udiseNumber)
  ) {
    return res.status(400).json({
      ok: false,
      error: "Valid mobileNumber, udiseNumber, and password are required.",
    });
  }

  try {
    const adminDb = getAdminDatabase();
    const adminAuth = getAdminAuth();
    const adminFirestore = getAdminFirestore();

    const userSnap = await adminDb.ref(`user/${mobileNumber}`).get();
    if (!userSnap.exists()) {
      return res.status(401).json({
        ok: false,
        code: "INVALID_CREDENTIALS",
        error: "Invalid credentials.",
      });
    }

    const matchedUser = selectMatchingUserRecord(userSnap.val(), udiseNumber);
    if (!matchedUser || !safePasswordMatches(matchedUser.password, password)) {
      return res.status(401).json({
        ok: false,
        code: "INVALID_CREDENTIALS",
        error: "Invalid credentials.",
      });
    }

    if (matchedUser.isActive === false) {
      return res.status(403).json({
        ok: false,
        code: "USER_INACTIVE",
        error: "User account is inactive.",
      });
    }

    const adminSnap = await adminDb.ref(`Admin/${udiseNumber}`).get();
    if (!adminSnap.exists()) {
      return res.status(403).json({
        ok: false,
        code: "SCHOOL_ADMIN_NOT_FOUND",
        error: "School status could not be verified.",
      });
    }

    const adminData = adminSnap.val() || {};
    if (String(adminData.userStatus || "").toLowerCase() !== "active") {
      return res.status(403).json({
        ok: false,
        code: "SCHOOL_INACTIVE",
        error: "School account is not active.",
      });
    }

    if (adminData.deactivationDate) {
      const deactivationDate = new Date(adminData.deactivationDate);
      if (!Number.isNaN(deactivationDate.getTime()) && new Date() > deactivationDate) {
        return res.status(403).json({
          ok: false,
          code: "PLAN_EXPIRED",
          error: "School plan has expired.",
        });
      }
    }

    const { appRole, firestoreRole, voiceAiEligible } =
      resolveUserRoles(matchedUser);
    const uid = buildFirebaseUid(udiseNumber, mobileNumber);
    const displayName = String(matchedUser.name || "").trim().slice(0, 120);

    try {
      await adminAuth.getUser(uid);
    } catch (lookupError) {
      if (lookupError?.code === "auth/user-not-found") {
        await adminAuth.createUser({
          uid,
          ...(displayName ? { displayName } : {}),
        });
      } else {
        throw lookupError;
      }
    }

    const customClaims = {
      udiseNumber,
      mobileNumber,
      role: firestoreRole,
      appRole,
      voiceAiEligible,
    };

    await adminAuth.setCustomUserClaims(uid, customClaims);

    const userDocRef = adminFirestore.collection("users").doc(uid);
    const existingDoc = await userDocRef.get();
    const userPayload = {
      uid,
      udiseNumber,
      role: firestoreRole,
      mobileNumber,
      isActive: true,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (displayName) {
      userPayload.displayName = displayName;
    }
    if (!existingDoc.exists) {
      userPayload.createdAt = FieldValue.serverTimestamp();
    }

    await userDocRef.set(userPayload, { merge: true });

    const customToken = await adminAuth.createCustomToken(uid, customClaims);

    return res.status(200).json({
      ok: true,
      customToken,
      uid,
      udiseNumber,
      role: appRole,
      firestoreRole,
      voiceAiEligible,
      user: {
        udiseNumber,
        mobileNumber,
        role: appRole,
        status: typeof matchedUser.status === "string" ? matchedUser.status : "",
        name: String(matchedUser.name || "").trim().slice(0, 120),
        selectedPages: Array.isArray(matchedUser.selectedPages)
          ? matchedUser.selectedPages
          : [],
        editable: Boolean(matchedUser.editable),
        assignedclass:
          matchedUser.assignedclass &&
          typeof matchedUser.assignedclass === "object" &&
          !Array.isArray(matchedUser.assignedclass)
            ? matchedUser.assignedclass
            : {},
        ...(typeof matchedUser.schoolName === "string"
          ? { schoolName: matchedUser.schoolName }
          : {}),
        ...(typeof matchedUser.superAdminNumber === "string"
          ? { superAdminNumber: matchedUser.superAdminNumber }
          : {}),
      },
    });
  } catch (error) {
    console.error("Firebase session bridge error:", error?.message || error);
    return res.status(500).json({
      ok: false,
      code: "FIREBASE_SESSION_ERROR",
      error: "Unable to establish verified Firebase session.",
    });
  }
}

module.exports = handler;
module.exports.buildFirebaseUid = buildFirebaseUid;
module.exports.resolveUserRoles = resolveUserRoles;
module.exports.selectMatchingUserRecord = selectMatchingUserRecord;
module.exports.safePasswordMatches = safePasswordMatches;
