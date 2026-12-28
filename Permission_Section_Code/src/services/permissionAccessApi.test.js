const mockGetAdminConfigStatus = jest.fn();
const mockGetAdminDatabase = jest.fn();
const mockVerifyFirebaseBearerToken = jest.fn();

jest.mock("../../api/_lib/firebaseAdmin", () => ({
  getAdminConfigStatus: (...args) => mockGetAdminConfigStatus(...args),
  getAdminDatabase: (...args) => mockGetAdminDatabase(...args),
  verifyFirebaseBearerToken: (...args) =>
    mockVerifyFirebaseBearerToken(...args),
}));

const { buildFirebaseUid } = require("../../api/auth/firebase-session");
const permissionAccessHandler = require("../../api/admin/permission-access");

const UDISE = "27250100101";
const ADMIN_MOBILE = "9876543210";
const TARGET_MOBILE = "9123456789";
const ADMIN_STATUS =
  "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764";
const USER_STATUS =
  "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654";

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createUser(overrides = {}) {
  return {
    mobileNo: TARGET_MOBILE,
    name: "Teacher One",
    password: "pass1234",
    role: "teacher",
    assignedclass: {
      "2026-2027": {
        "Class V": { division: { A: { 1: "Mathematics" } } },
      },
    },
    editable: true,
    selectedPages: ["/PresentySheet"],
    ...overrides,
  };
}

describe("Admin permission-access API", () => {
  let records;
  let transactionSpy;
  let database;
  let req;

  beforeEach(() => {
    jest.clearAllMocks();
    records = {
      [`user/${ADMIN_MOBILE}`]: {
        udiseNumber: UDISE,
        mobileNumber: ADMIN_MOBILE,
        password: "not-used-by-token-check",
        status: ADMIN_STATUS,
      },
      [`Admin/${UDISE}`]: {
        userStatus: "Active",
        deactivationDate: "2099-12-31",
        schoolName: "Example School",
      },
    };
    transactionSpy = jest.fn(async (path, update) => {
      const current = records[path] ?? null;
      const next = update(current);
      if (next === undefined) {
        return { committed: false, snapshot: { val: () => current } };
      }
      records[path] = next;
      return { committed: true, snapshot: { val: () => next } };
    });
    database = {
      ref: (path) => ({
        get: async () => ({
          exists: () => records[path] !== undefined,
          val: () => records[path],
        }),
        transaction: (update) => transactionSpy(path, update),
      }),
    };
    mockGetAdminConfigStatus.mockReturnValue({ configured: true });
    mockGetAdminDatabase.mockReturnValue(database);
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: {
        uid: buildFirebaseUid(UDISE, ADMIN_MOBILE),
        udiseNumber: UDISE,
        mobileNumber: ADMIN_MOBILE,
        role: "admin",
        appRole: "admin",
      },
    });
    req = {
      method: "POST",
      url: "/api/admin/permission-access",
      headers: { authorization: "Bearer signed-admin-token" },
      body: { user: createUser() },
    };
  });

  it("creates a permission record at the fixed mobile path for an authorized Admin", async () => {
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      message: "Permission access saved successfully.",
    });
    expect(mockVerifyFirebaseBearerToken).toHaveBeenCalledWith(req, true);
    expect(transactionSpy).toHaveBeenCalledWith(
      `user/${TARGET_MOBILE}`,
      expect.any(Function)
    );
    expect(records[`user/${TARGET_MOBILE}`]).toEqual(
      expect.objectContaining({
        ...req.body.user,
        udiseNumber: UDISE,
        status: USER_STATUS,
        schoolName: "Example School",
      })
    );
  });

  it("rejects a non-Admin token before reading or writing user records", async () => {
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: {
        uid: buildFirebaseUid(UDISE, ADMIN_MOBILE),
        udiseNumber: UDISE,
        mobileNumber: ADMIN_MOBILE,
        role: "teacher",
        appRole: "teacher",
      },
    });
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("ADMIN_REQUIRED");
    expect(mockGetAdminDatabase).not.toHaveBeenCalled();
    expect(transactionSpy).not.toHaveBeenCalled();
  });

  it("updates a same-school duplicate without dropping unrelated existing fields", async () => {
    records[`user/${TARGET_MOBILE}`] = {
      ...createUser(),
      udiseNumber: UDISE,
      status: USER_STATUS,
      legacyField: "preserve-me",
    };
    req.body.user = createUser({ name: "Updated Teacher" });
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(records[`user/${TARGET_MOBILE}`]).toEqual(
      expect.objectContaining({
        name: "Updated Teacher",
        legacyField: "preserve-me",
        udiseNumber: UDISE,
      })
    );
  });

  it("rejects a mobile number owned by another school without changing its record", async () => {
    const otherSchoolRecord = {
      ...createUser(),
      udiseNumber: "12345678901",
      legacyField: "must-not-change",
    };
    records[`user/${TARGET_MOBILE}`] = otherSchoolRecord;
    req.body.user = createUser();
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(409);
    expect(res.body.code).toBe("MOBILE_NUMBER_IN_USE");
    expect(records[`user/${TARGET_MOBILE}`]).toEqual(otherSchoolRecord);
  });

  it("rejects invalid required fields before attempting a database transaction", async () => {
    req.body.user = createUser({ password: "" });
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe("INVALID_PERMISSION_USER");
    expect(transactionSpy).not.toHaveBeenCalled();
  });

  it("protects the existing school Admin record from replacement", async () => {
    req.body.user.mobileNo = ADMIN_MOBILE;
    const res = createResponse();

    await permissionAccessHandler(req, res);

    expect(res.statusCode).toBe(409);
    expect(res.body.code).toBe("ADMIN_RECORD_PROTECTED");
    expect(records[`user/${ADMIN_MOBILE}`].status).toBe(ADMIN_STATUS);
  });
});
