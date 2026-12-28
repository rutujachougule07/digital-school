import {
  PermissionAccessError,
  savePermissionAccessUser,
} from "./permissionAccessService";

jest.mock("../firebase", () => ({ auth: null }));

describe("permission access client service", () => {
  const adminUser = { getIdToken: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    adminUser.getIdToken.mockResolvedValue("signed-admin-token");
  });

  it("sends the Firebase ID token to the Admin API, not directly to RTDB", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });

    await savePermissionAccessUser(
      { mobileNo: "9123456789", role: "teacher" },
      { authInstance: { currentUser: adminUser }, fetcher }
    );

    expect(fetcher).toHaveBeenCalledWith(
      "/api/admin/permission-access",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer signed-admin-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user: { mobileNo: "9123456789", role: "teacher" },
        }),
      })
    );
  });

  it("fails closed when no Firebase Auth session exists", async () => {
    const fetcher = jest.fn();

    await expect(
      savePermissionAccessUser(
        { mobileNo: "9123456789" },
        { authInstance: null, fetcher }
      )
    ).rejects.toMatchObject({
      code: "ADMIN_AUTH_REQUIRED",
      status: 401,
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("surfaces sanitized server errors for duplicate numbers", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({
        ok: false,
        code: "MOBILE_NUMBER_IN_USE",
        error: "This mobile number is already registered to another school.",
      }),
    });

    await expect(
      savePermissionAccessUser(
        { mobileNo: "9123456789" },
        { authInstance: { currentUser: adminUser }, fetcher }
      )
    ).rejects.toMatchObject({
      name: "PermissionAccessError",
      code: "MOBILE_NUMBER_IN_USE",
      status: 409,
      message: "This mobile number is already registered to another school.",
    });
  });
});
