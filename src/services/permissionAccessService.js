import { auth } from "../firebase";

const API_ENDPOINT = "/api/admin/permission-access";

export class PermissionAccessError extends Error {
  constructor(message, { code = "PERMISSION_ACCESS_ERROR", status = 0 } = {}) {
    super(message);
    this.name = "PermissionAccessError";
    this.code = code;
    this.status = status;
  }
}

async function requestPermissionAccess(
  method,
  { body, mobileNo, authInstance = auth, fetcher = fetch } = {}
) {
  if (!authInstance?.currentUser) {
    throw new PermissionAccessError(
      "Sign in again with an authorized Admin account to manage permissions.",
      { code: "ADMIN_AUTH_REQUIRED", status: 401 }
    );
  }
  if (typeof fetcher !== "function") {
    throw new PermissionAccessError(
      "The secure permission service is unavailable.",
      { code: "FETCH_UNAVAILABLE" }
    );
  }

  let token;
  try {
    token = await authInstance.currentUser.getIdToken();
  } catch {
    throw new PermissionAccessError(
      "Your secure Admin session could not be refreshed. Sign in again.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }
  if (!token) {
    throw new PermissionAccessError(
      "Your secure Admin session has expired. Sign in again.",
      { code: "TOKEN_UNAVAILABLE", status: 401 }
    );
  }

  const url =
    method === "GET" && mobileNo
      ? `${API_ENDPOINT}?mobileNo=${encodeURIComponent(mobileNo)}`
      : API_ENDPOINT;
  let response;
  try {
    response = await fetcher(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new PermissionAccessError(
      "Could not connect to the secure permission service. Try again.",
      { code: "NETWORK_ERROR" }
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new PermissionAccessError(
      "The secure permission service returned an invalid response.",
      { code: "INVALID_RESPONSE", status: response.status }
    );
  }
  if (!response.ok || payload?.ok !== true) {
    throw new PermissionAccessError(
      payload?.error || "Permission access could not be completed.",
      {
        code: payload?.code || "PERMISSION_ACCESS_ERROR",
        status: response.status,
      }
    );
  }
  return payload;
}

export async function getPermissionAccessUsers(options) {
  const result = await requestPermissionAccess("GET", options);
  return result.users || [];
}

export async function getPermissionAccessUser(mobileNo, options) {
  const result = await requestPermissionAccess("GET", {
    ...options,
    mobileNo,
  });
  return { exists: result.exists === true, user: result.user || null };
}

export async function savePermissionAccessUser(user, options) {
  return requestPermissionAccess("POST", {
    ...options,
    body: { user },
  });
}

export async function deletePermissionAccessUser(mobileNo, options) {
  return requestPermissionAccess("DELETE", {
    ...options,
    body: { mobileNo },
  });
}

export { API_ENDPOINT };
