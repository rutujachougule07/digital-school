const {
  getAdminConfigStatus,
  getAdminDatabase,
  verifyFirebaseBearerToken,
} = require("../_lib/firebaseAdmin");
const { buildFirebaseUid } = require("../auth/firebase-session");

const ADMIN_STATUS_TOKEN =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";
const NORMAL_USER_STATUS_TOKEN =
  "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654";
const BODY_LIMIT_BYTES = 32 * 1024;
const ALLOWED_ROLES = new Set(["teacher", "admin", "staff"]);

function respond(res, status, payload) {
  return res.status(status).json(payload);
}

function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function findSchoolRecords(rawUserNode, udiseNumber) {
  if (!isRecord(rawUserNode)) return [];
  if (String(rawUserNode.udiseNumber || "") === udiseNumber) {
    return [{ key: null, record: rawUserNode }];
  }
  return Object.entries(rawUserNode)
    .filter(
      ([, value]) =>
        isRecord(value) && String(value.udiseNumber || "") === udiseNumber
    )
    .map(([key, record]) => ({ key, record }));
}

function isAdminRecord(record) {
  const role = String(record?.role || "").trim().toLowerCase();
  return (
    record?.status === ADMIN_STATUS_TOKEN ||
    (role === "admin" &&
      [ADMIN_STATUS_TOKEN, NORMAL_USER_STATUS_TOKEN].includes(record?.status))
  );
}

async function getAuthorizedAdmin(req) {
  const config = getAdminConfigStatus();
  if (!config.configured) {
    return {
      ok: false,
      status: 503,
      code: "FIREBASE_ADMIN_NOT_CONFIGURED",
      error: "Secure Admin permission access is not configured on the server.",
    };
  }

  const tokenResult = await verifyFirebaseBearerToken(req, true);
  if (!tokenResult.ok) {
    return {
      ok: false,
      status: tokenResult.httpStatus || 401,
      code: tokenResult.code || "ADMIN_AUTH_REQUIRED",
      error: "Sign in again with an authorized Admin account.",
    };
  }

  const claims = tokenResult.decoded || {};
  const udiseNumber = String(claims.udiseNumber || "").trim();
  const mobileNumber = String(claims.mobileNumber || "").trim();
  if (
    String(claims.appRole || "").toLowerCase() !== "admin" ||
    String(claims.role || "").toLowerCase() !== "admin" ||
    !/^[A-Za-z0-9_-]{4,30}$/.test(udiseNumber) ||
    !/^\d{10}$/.test(mobileNumber) ||
    claims.uid !== buildFirebaseUid(udiseNumber, mobileNumber)
  ) {
    return {
      ok: false,
      status: 403,
      code: "ADMIN_REQUIRED",
      error: "Only an authorized Admin can manage permission access.",
    };
  }

  try {
    const database = getAdminDatabase();
    const [userSnapshot, schoolSnapshot] = await Promise.all([
      database.ref(`user/${mobileNumber}`).get(),
      database.ref(`Admin/${udiseNumber}`).get(),
    ]);
    const adminRecords = userSnapshot.exists()
      ? findSchoolRecords(userSnapshot.val(), udiseNumber)
      : [];
    if (
      adminRecords.length !== 1 ||
      !isAdminRecord(adminRecords[0].record) ||
      adminRecords[0].record.isActive === false
    ) {
      return {
        ok: false,
        status: 403,
        code: "ADMIN_RECORD_REQUIRED",
        error: "The Admin account could not be verified against school records.",
      };
    }

    if (!schoolSnapshot.exists()) {
      return {
        ok: false,
        status: 403,
        code: "SCHOOL_NOT_FOUND",
        error: "The school could not be verified.",
      };
    }
    const schoolRecord = schoolSnapshot.val() || {};
    if (String(schoolRecord.userStatus || "").toLowerCase() !== "active") {
      return {
        ok: false,
        status: 403,
        code: "SCHOOL_INACTIVE",
        error: "The school account is not active.",
      };
    }
    if (schoolRecord.deactivationDate) {
      const expiry = new Date(schoolRecord.deactivationDate);
      if (!Number.isNaN(expiry.getTime()) && new Date() > expiry) {
        return {
          ok: false,
          status: 403,
          code: "SCHOOL_PLAN_EXPIRED",
          error: "The school plan is not active.",
        };
      }
    }

    return {
      ok: true,
      database,
      udiseNumber,
      mobileNumber,
      schoolRecord,
    };
  } catch (error) {
    console.error(
      "Unable to verify permission-access Admin:",
      error?.code || "RTDB_ERROR"
    );
    return {
      ok: false,
      status: 503,
      code: "ADMIN_PERMISSION_CHECK_UNAVAILABLE",
      error: "Admin permissions could not be verified right now.",
    };
  }
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body), "utf8") > BODY_LIMIT_BYTES) {
      const error = new Error("Payload too large.");
      error.status = 413;
      throw error;
    }
    return req.body;
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body, "utf8") > BODY_LIMIT_BYTES) {
      const error = new Error("Payload too large.");
      error.status = 413;
      throw error;
    }
    try {
      return JSON.parse(req.body || "{}");
    } catch {
      const error = new Error("A valid JSON request body is required.");
      error.status = 400;
      throw error;
    }
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > BODY_LIMIT_BYTES) {
        const error = new Error("Payload too large.");
        error.status = 413;
        reject(error);
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const error = new Error("A valid JSON request body is required.");
        error.status = 400;
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function isSafeDatabaseObject(value, depth = 0) {
  if (depth > 10) return false;
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    return value.every((entry) => isSafeDatabaseObject(entry, depth + 1));
  }
  if (!isRecord(value)) return false;
  return Object.entries(value).every(
    ([key, entry]) =>
      key.length > 0 &&
      !/[.#$\/\[\]\u0000-\u001f\u007f]/.test(key) &&
      isSafeDatabaseObject(entry, depth + 1)
  );
}

function validatePermissionUser(input, adminContext) {
  if (!isRecord(input)) {
    return { error: "Permission user data is required." };
  }
  const mobileNo = String(input.mobileNo || "").trim();
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const password = input.password;
  const role = String(input.role || "teacher").trim().toLowerCase();
  const schoolName =
    typeof input.schoolName === "string" && input.schoolName.trim()
      ? input.schoolName.trim()
      : String(adminContext.schoolRecord.schoolName || "").trim();

  if (!/^\d{10}$/.test(mobileNo)) {
    return { error: "Enter a valid 10-digit mobile number." };
  }
  if (!name || name.length > 120) {
    return { error: "Teacher name is required and must be 120 characters or fewer." };
  }
  if (typeof password !== "string" || !password.length || password.length > 128) {
    return { error: "A password of 1 to 128 characters is required." };
  }
  if (!ALLOWED_ROLES.has(role)) {
    return { error: "Select a supported user role." };
  }
  if (input.udiseNumber && String(input.udiseNumber) !== adminContext.udiseNumber) {
    return { error: "The requested school does not match the signed-in Admin." };
  }
  if (typeof input.editable !== "boolean") {
    return { error: "Editable permission must be selected." };
  }
  if (!Array.isArray(input.selectedPages) ||
      input.selectedPages.length > 200 ||
      input.selectedPages.some(
        (page) => typeof page !== "string" || !page.trim() || page.length > 160
      )
  ) {
    return { error: "Page permissions are invalid." };
  }
  if (!isRecord(input.assignedclass) || !isSafeDatabaseObject(input.assignedclass)) {
    return { error: "Class and subject assignments are invalid." };
  }
  if (schoolName.length > 200) {
    return { error: "School name must be 200 characters or fewer." };
  }

  return {
    user: {
      mobileNo,
      name,
      password,
      role,
      assignedclass: input.assignedclass,
      editable: input.editable,
      selectedPages: input.selectedPages,
      schoolName,
      udiseNumber: adminContext.udiseNumber,
      status: NORMAL_USER_STATUS_TOKEN,
    },
  };
}

function getQueryMobileNo(req) {
  const queryValue =
    req.query?.mobileNo ||
    new URL(req.url || "/", "http://localhost").searchParams.get("mobileNo");
  return typeof queryValue === "string" ? queryValue.trim() : "";
}

async function getPermissionUsers(req, res, adminContext) {
  const mobileNo = getQueryMobileNo(req);
  if (mobileNo && !/^\d{10}$/.test(mobileNo)) {
    return respond(res, 400, {
      ok: false,
      code: "INVALID_MOBILE_NUMBER",
      error: "Enter a valid 10-digit mobile number.",
    });
  }

  if (mobileNo) {
    const snapshot = await adminContext.database
      .ref(`user/${mobileNo}`)
      .get();
    if (!snapshot.exists()) {
      return respond(res, 200, { ok: true, exists: false, user: null });
    }
    const matches = findSchoolRecords(snapshot.val(), adminContext.udiseNumber);
    if (matches.length !== 1) {
      return respond(res, 200, {
        ok: true,
        exists: true,
        user: null,
      });
    }
    return respond(res, 200, {
      ok: true,
      exists: true,
      user: matches[0].record,
    });
  }

  const snapshot = await adminContext.database.ref("user").get();
  const rawUsers = snapshot.exists() ? snapshot.val() : {};
  const users = Object.entries(isRecord(rawUsers) ? rawUsers : {})
    .flatMap(([mobile, rawRecord]) => {
      const matches = findSchoolRecords(rawRecord, adminContext.udiseNumber);
      if (matches.length !== 1) return [];
      const record = matches[0].record;
      if (record.status === ADMIN_STATUS_TOKEN) return [];
      return [{ mobileNo: mobile, ...record }];
    });
  return respond(res, 200, { ok: true, users });
}

async function savePermissionUser(req, res, adminContext) {
  let body;
  try {
    body = await parseJsonBody(req);
  } catch (error) {
    return respond(res, error.status || 400, {
      ok: false,
      code: error.status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_REQUEST_BODY",
      error: error.message,
    });
  }
  if (
    !isRecord(body) ||
    Object.keys(body).length !== 1 ||
    !Object.prototype.hasOwnProperty.call(body, "user")
  ) {
    return respond(res, 400, {
      ok: false,
      code: "INVALID_PERMISSION_USER",
      error: "A single user permission record is required.",
    });
  }

  const validated = validatePermissionUser(body.user, adminContext);
  if (validated.error) {
    return respond(res, 400, {
      ok: false,
      code: "INVALID_PERMISSION_USER",
      error: validated.error,
    });
  }

  const user = validated.user;
  let conflict = "MOBILE_NUMBER_IN_USE";
  const result = await adminContext.database
    .ref(`user/${user.mobileNo}`)
    .transaction((current) => {
      if (current === null) {
        conflict = "";
        return user;
      }
      const matches = findSchoolRecords(current, adminContext.udiseNumber);
      if (matches.length !== 1) {
        conflict = matches.length > 1
          ? "MOBILE_RECORD_AMBIGUOUS"
          : "MOBILE_NUMBER_IN_USE";
        return undefined;
      }
      const existing = matches[0];
      if (existing.record.status === ADMIN_STATUS_TOKEN) {
        conflict = "ADMIN_RECORD_PROTECTED";
        return undefined;
      }
      const updatedRecord = { ...existing.record, ...user };
      conflict = "";
      if (existing.key === null) return updatedRecord;
      return { ...current, [existing.key]: updatedRecord };
    });

  if (!result?.committed) {
    const error =
      conflict === "ADMIN_RECORD_PROTECTED"
        ? "The school Admin account cannot be replaced from Permission Access."
        : conflict === "MOBILE_RECORD_AMBIGUOUS"
          ? "More than one account matches this mobile number and school. Existing data was not changed."
          : "This mobile number is already registered to another school. Existing data was not changed.";
    return respond(res, 409, {
      ok: false,
      code: conflict || "PERMISSION_SAVE_CONFLICT",
      error,
    });
  }

  return respond(res, 200, {
    ok: true,
    message: "Permission access saved successfully.",
  });
}

async function deletePermissionUser(req, res, adminContext) {
  let body;
  try {
    body = await parseJsonBody(req);
  } catch (error) {
    return respond(res, error.status || 400, {
      ok: false,
      code: error.status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_REQUEST_BODY",
      error: error.message,
    });
  }
  const mobileNo = String(body.mobileNo || "").trim();
  if (!/^\d{10}$/.test(mobileNo)) {
    return respond(res, 400, {
      ok: false,
      code: "INVALID_MOBILE_NUMBER",
      error: "Enter a valid 10-digit mobile number.",
    });
  }

  let conflict = "USER_NOT_FOUND";
  const result = await adminContext.database
    .ref(`user/${mobileNo}`)
    .transaction((current) => {
      const matches = findSchoolRecords(current, adminContext.udiseNumber);
      if (matches.length !== 1) {
        conflict = matches.length ? "MOBILE_RECORD_AMBIGUOUS" : "USER_NOT_FOUND";
        return undefined;
      }
      const match = matches[0];
      if (match.record.status === ADMIN_STATUS_TOKEN) {
        conflict = "ADMIN_RECORD_PROTECTED";
        return undefined;
      }
      conflict = "";
      if (match.key === null) return null;
      const next = { ...current };
      delete next[match.key];
      return Object.keys(next).length ? next : null;
    });

  if (!result?.committed) {
    const status = conflict === "USER_NOT_FOUND" ? 404 : 409;
    return respond(res, status, {
      ok: false,
      code: conflict,
      error:
        conflict === "ADMIN_RECORD_PROTECTED"
          ? "The school Admin account cannot be deleted from Permission Access."
          : conflict === "MOBILE_RECORD_AMBIGUOUS"
            ? "More than one account matches this mobile number and school."
            : "No permission record was found for this school and mobile number.",
    });
  }
  return respond(res, 200, { ok: true });
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Authorization");

  if (!["GET", "POST", "DELETE"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST, DELETE");
    return respond(res, 405, {
      ok: false,
      code: "METHOD_NOT_ALLOWED",
      error: "Method not allowed.",
    });
  }

  const adminContext = await getAuthorizedAdmin(req);
  if (!adminContext.ok) {
    return respond(res, adminContext.status, {
      ok: false,
      code: adminContext.code,
      error: adminContext.error,
    });
  }

  try {
    if (req.method === "GET") {
      return await getPermissionUsers(req, res, adminContext);
    }
    if (req.method === "POST") {
      return await savePermissionUser(req, res, adminContext);
    }
    return await deletePermissionUser(req, res, adminContext);
  } catch (error) {
    console.error(
      "Permission-access operation failed:",
      error?.code || "RTDB_ERROR"
    );
    return respond(res, 503, {
      ok: false,
      code: "PERMISSION_ACCESS_UNAVAILABLE",
      error: "Permission access could not be completed. Please try again.",
    });
  }
}

module.exports = handler;
module.exports.findSchoolRecords = findSchoolRecords;
module.exports.validatePermissionUser = validatePermissionUser;
