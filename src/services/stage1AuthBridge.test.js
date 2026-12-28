import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

const mockCert = jest.fn((c) => c);
const mockGetApps = jest.fn(() => []);
const mockInitializeApp = jest.fn((cfg) => ({ cfg }));
const mockGetUser = jest.fn();
const mockCreateUser = jest.fn();
const mockSetCustomUserClaims = jest.fn();
const mockCreateCustomToken = jest.fn();
const mockVerifyIdToken = jest.fn();
const mockAdminDbRef = jest.fn();
const mockFirestoreSet = jest.fn();
const mockFirestoreGet = jest.fn();
const mockFirestoreDoc = jest.fn();
const mockFirestoreCollection = jest.fn();
const mockServerTimestamp = jest.fn(() => "__SERVER_TS__");

jest.mock(
  "firebase-admin/app",
  () => ({
    cert: (...args) => mockCert(...args),
    getApps: (...args) => mockGetApps(...args),
    initializeApp: (...args) => mockInitializeApp(...args),
  }),
  { virtual: true }
);

jest.mock(
  "firebase-admin/auth",
  () => ({
    getAuth: () => ({
      getUser: (...args) => mockGetUser(...args),
      createUser: (...args) => mockCreateUser(...args),
      setCustomUserClaims: (...args) => mockSetCustomUserClaims(...args),
      createCustomToken: (...args) => mockCreateCustomToken(...args),
      verifyIdToken: (...args) => mockVerifyIdToken(...args),
    }),
  }),
  { virtual: true }
);

jest.mock(
  "firebase-admin/database",
  () => ({
    getDatabase: () => ({
      ref: (...args) => mockAdminDbRef(...args),
    }),
  }),
  { virtual: true }
);

jest.mock(
  "firebase-admin/firestore",
  () => ({
    FieldValue: {
      serverTimestamp: () => mockServerTimestamp(),
    },
    getFirestore: () => ({
      collection: (...args) => mockFirestoreCollection(...args),
    }),
  }),
  { virtual: true }
);

const mockSignInWithCustomToken = jest.fn();
const mockSignOut = jest.fn();

jest.mock("../firebase", () => ({
  auth: { currentUser: { uid: "stale-user" } },
  db: null,
  firebaseConfig: {
    projectId: "digital-b1310",
    databaseURL:
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app",
  },
}));

jest.mock("firebase/auth", () => ({
  signInWithCustomToken: (...args) => mockSignInWithCustomToken(...args),
  signOut: (...args) => mockSignOut(...args),
}));

jest.mock("./firestoreService", () => ({
  hydrateSchoolFromFirestore: jest.fn(),
  syncSchoolProfileToFirestore: jest.fn(),
  syncUserLoginToFirestore: jest.fn(),
}));

import { auth as mockAuthInstance } from "../firebase";
import LoginForm from "../pages/LoginForm";
import Navbar from "../components/Navbar";

const firebaseAdmin = require("../../api/_lib/firebaseAdmin");
const firebaseSessionHandler = require("../../api/auth/firebase-session");

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    setHeader(k, v) {
      headers[k] = v;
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

const LocationProbe = () => {
  const { pathname } = useLocation();
  return <div data-testid="location-probe">{pathname}</div>;
};

describe("Stage 1 Firebase Authentication Bridge", () => {
  const origServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const origDbUrl = process.env.FIREBASE_DATABASE_URL;
  const origReactDbUrl = process.env.REACT_APP_FIREBASE_DATABASE_URL;
  const origFetch = global.fetch;
  const origIndexedDb = global.indexedDB;

  let rtdbTree;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockAuthInstance.currentUser = { uid: "stale-user" };

    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
    delete process.env.FIREBASE_DATABASE_URL;
    delete process.env.REACT_APP_FIREBASE_DATABASE_URL;

    rtdbTree = {
      "user/9876543210": {
        key1: {
          udiseNumber: "27250100101",
          password: "secret",
          role: "teacher",
          name: "Meera Joshi",
          mobileNumber: "9876543210",
          selectedPages: ["/home", "/PresentySheet", "/homework"],
          assignedclass: {
            "2026-2027": { "Class V": { division: { A: { 1: "Marathi" } } } },
          },
          editable: true,
          status:
            "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654",
        },
      },
      "user/9999999999": {
        udiseNumber: "27250100101",
        password: "adminpass",
        role: "admin",
        name: "Principal",
        status:
          "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
      },
      "Admin/27250100101": {
        userStatus: "active",
        deactivationDate: "2099-12-31",
      },
    };

    mockCert.mockImplementation((c) => c);
    mockGetApps.mockImplementation(() => []);
    mockInitializeApp.mockImplementation((cfg) => ({ cfg }));
    mockServerTimestamp.mockImplementation(() => "__SERVER_TS__");
    mockGetUser.mockResolvedValue({ uid: "ds_27250100101_9876543210" });
    mockCreateUser.mockResolvedValue({ uid: "ds_27250100101_9876543210" });
    mockSetCustomUserClaims.mockResolvedValue(undefined);
    mockCreateCustomToken.mockResolvedValue("mock.firebase.custom.token");

    mockFirestoreGet.mockResolvedValue({ exists: false });
    mockFirestoreSet.mockResolvedValue(undefined);
    mockFirestoreDoc.mockImplementation(() => ({
      get: (...args) => mockFirestoreGet(...args),
      set: (...args) => mockFirestoreSet(...args),
    }));
    mockFirestoreCollection.mockImplementation(() => ({
      doc: (...args) => mockFirestoreDoc(...args),
    }));

    mockAdminDbRef.mockImplementation((path) => ({
      get: async () => {
        const val = rtdbTree[path];
        return {
          exists: () => val !== undefined && val !== null,
          val: () => val,
        };
      },
    }));

    mockSignInWithCustomToken.mockImplementation(async (_auth, token) => {
      const user = {
        uid:
          token === "teacher.custom.token"
            ? "ds_27250100101_9876543210"
            : "ds_27250100101_9999999999",
        getIdToken: jest.fn().mockResolvedValue("mock-firebase-id-token"),
      };
      mockAuthInstance.currentUser = user;
      return { user };
    });
    mockSignOut.mockImplementation(async () => {
      mockAuthInstance.currentUser = null;
    });
  });

  afterAll(() => {
    if (origServiceAccount !== undefined) {
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON = origServiceAccount;
    } else {
      delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    }
    if (origDbUrl !== undefined) {
      process.env.FIREBASE_DATABASE_URL = origDbUrl;
    } else {
      delete process.env.FIREBASE_DATABASE_URL;
    }
    if (origReactDbUrl !== undefined) {
      process.env.REACT_APP_FIREBASE_DATABASE_URL = origReactDbUrl;
    } else {
      delete process.env.REACT_APP_FIREBASE_DATABASE_URL;
    }
    global.fetch = origFetch;
    global.indexedDB = origIndexedDb;
  });

  it("fails closed with 503 when Firebase Admin credentials are missing", async () => {
    const status = firebaseAdmin.getAdminConfigStatus();
    expect(status.configured).toBe(false);
    expect(status.missing).toEqual([
      "FIREBASE_SERVICE_ACCOUNT_JSON",
      "FIREBASE_DATABASE_URL",
    ]);

    const res = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9876543210",
          udiseNumber: "27250100101",
          password: "secret",
        },
      },
      res
    );

    expect(res.statusCode).toBe(503);
    expect(res.body.ok).toBe(false);
    expect(res.body.configured).toBe(false);
    expect(mockCreateCustomToken).not.toHaveBeenCalled();
  });

  it("rejects Firebase Admin credentials from a different project", async () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      project_id: "another-firebase-project",
      client_email: "test@another-firebase-project.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n",
    });
    process.env.FIREBASE_DATABASE_URL =
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app/";

    const res = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9876543210",
          udiseNumber: "27250100101",
          password: "secret",
        },
      },
      res
    );

    expect(res.statusCode).toBe(503);
    expect(res.body.error).toMatch(/must target project digital-b1310/i);
    expect(mockCreateCustomToken).not.toHaveBeenCalled();
  });

  it("uses a service-account-specific Firebase Admin app when a named app collision exists", () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      project_id: "digital-b1310",
      client_email: "test@digital-b1310.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n",
    });
    process.env.FIREBASE_DATABASE_URL =
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app/";
    mockGetApps.mockReturnValue([
      { name: "[DEFAULT]", options: { projectId: "another-project" } },
      {
        name: "digital-school-admin",
        options: { projectId: "another-project" },
      },
    ]);

    firebaseAdmin.getFirebaseAdminApp();

    expect(mockInitializeApp).toHaveBeenCalledWith(
      expect.objectContaining({
        databaseURL:
          "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "digital-b1310",
      }),
      "digital-school-admin-digital-b1310-test_digital-b1310_iam_gserviceaccount_com"
    );
  });

  it("reuses the Firebase Admin app for the configured project", () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      project_id: "digital-b1310",
      client_email: "test@digital-b1310.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n",
    });
    process.env.FIREBASE_DATABASE_URL =
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app/";
    const existingApp = {
      name: "digital-school-admin-digital-b1310-test_digital-b1310_iam_gserviceaccount_com",
      options: { projectId: "digital-b1310" },
    };
    mockGetApps.mockReturnValue([existingApp]);

    expect(firebaseAdmin.getFirebaseAdminApp()).toBe(existingApp);
    expect(mockInitializeApp).not.toHaveBeenCalled();
  });

  it("issues teacher custom token only for verified Teacher and never gives Teacher claims to Admin or invalid users", async () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      project_id: "digital-b1310",
      client_email: "test@digital-b1310.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n",
    });
    process.env.REACT_APP_FIREBASE_DATABASE_URL =
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app/";

    // Wrong password -> 401
    const badRes = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9876543210",
          udiseNumber: "27250100101",
          password: "wrong",
        },
      },
      badRes
    );
    expect(badRes.statusCode).toBe(401);
    expect(mockCreateCustomToken).not.toHaveBeenCalled();

    // Verified Teacher -> role: teacher, voiceAiEligible: true
    const teacherRes = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9876543210",
          udiseNumber: "27250100101",
          password: "secret",
        },
      },
      teacherRes
    );
    expect(teacherRes.statusCode).toBe(200);
    expect(teacherRes.body.customToken).toBe("mock.firebase.custom.token");
    expect(teacherRes.body.role).toBe("teacher");
    expect(teacherRes.body.voiceAiEligible).toBe(true);
    expect(teacherRes.body.user).toEqual(
      expect.objectContaining({
        udiseNumber: "27250100101",
        mobileNumber: "9876543210",
        role: "teacher",
        name: "Meera Joshi",
      })
    );
    expect(teacherRes.body.user).not.toHaveProperty("password");
    expect(mockSetCustomUserClaims).toHaveBeenCalledWith(
      "ds_27250100101_9876543210",
      expect.objectContaining({
        udiseNumber: "27250100101",
        mobileNumber: "9876543210",
        role: "teacher",
        voiceAiEligible: true,
      })
    );
    expect(mockFirestoreSet).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: "ds_27250100101_9876543210",
        udiseNumber: "27250100101",
        role: "teacher",
        isActive: true,
      }),
      { merge: true }
    );

    // Verified Admin -> role: admin, voiceAiEligible: true
    const adminRes = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9999999999",
          udiseNumber: "27250100101",
          password: "adminpass",
        },
      },
      adminRes
    );
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.role).toBe("admin");
    expect(adminRes.body.voiceAiEligible).toBe(true);
    expect(mockSetCustomUserClaims).toHaveBeenLastCalledWith(
      "ds_27250100101_9999999999",
      expect.objectContaining({
        role: "admin",
        voiceAiEligible: true,
      })
    );

    // Inactive school -> 403
    rtdbTree["Admin/27250100101"].userStatus = "Deactive";
    const inactiveRes = createMockRes();
    await firebaseSessionHandler(
      {
        method: "POST",
        body: {
          mobileNumber: "9876543210",
          udiseNumber: "27250100101",
          password: "secret",
        },
      },
      inactiveRes
    );
    expect(inactiveRes.statusCode).toBe(403);
  });

  it("preserves Demo login without issuing Firebase Auth tokens and clears stale sessions", async () => {
    global.fetch = jest.fn();

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByTestId("location-probe").textContent).toBe("/home");
    });

    expect(localStorage.getItem("role")).toBe("admin");
    expect(localStorage.getItem("userName")).toBe("Demo Admin");
    expect(mockSignOut).toHaveBeenCalledWith(mockAuthInstance);
    expect(mockSignInWithCustomToken).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalledWith(
      "/api/auth/firebase-session",
      expect.anything()
    );
  });

  it("signs out Firebase Auth on Navbar logout while preserving existing cleanup", async () => {
    global.indexedDB = {
      open: jest.fn(() => {
        const req = { onerror: null, onsuccess: null };
        setTimeout(() => {
          if (req.onerror) req.onerror(new Error("skip"));
        }, 0);
        return req;
      }),
      deleteDatabase: jest.fn(),
    };

    localStorage.setItem("udiseNumber", "27250100101");
    localStorage.setItem("language", "English");

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Navbar />} />
          <Route path="/" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("SettingsIcon"));
    fireEvent.click(screen.getByTestId("PowerSettingsNewIcon").closest("button"));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledWith(mockAuthInstance);
      expect(screen.getByTestId("location-probe").textContent).toBe("/");
    });
    expect(localStorage.getItem("udiseNumber")).toBeNull();
  });

  it("preserves live RTDB Teacher login, hydrates IndexedDB, and runs Firebase Auth bridge (failing closed on 503)", async () => {
    process.env.REACT_APP_FIREBASE_DATABASE_URL =
      "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app/";

    const putRecords = [];
    const makeReq = (result) => {
      const r = { onsuccess: null, onerror: null, result };
      setTimeout(() => r.onsuccess && r.onsuccess({ target: r }), 0);
      return r;
    };
    global.indexedDB = {
      open: jest.fn(() => {
        const req = { onerror: null, onsuccess: null, onupgradeneeded: null };
        const fakeStore = {
          clear: jest.fn(() => makeReq(undefined)),
          put: jest.fn((v) => {
            putRecords.push(v);
            return makeReq(undefined);
          }),
          getAll: jest.fn(() => makeReq(putRecords)),
        };
        const fakeTx = {
          oncomplete: null,
          onerror: null,
          objectStore: jest.fn(() => fakeStore),
        };
        const fakeDb = {
          version: 1,
          objectStoreNames: {
            contains: () => true,
          },
          transaction: jest.fn(() => {
            setTimeout(() => fakeTx.oncomplete && fakeTx.oncomplete(), 0);
            return fakeTx;
          }),
          close: jest.fn(),
        };
        setTimeout(() => {
          req.result = fakeDb;
          if (req.onsuccess) req.onsuccess({ target: req });
        }, 0);
        return req;
      }),
      deleteDatabase: jest.fn(),
    };

    let bridgeStatus = 200;
    let bridgeCode = "FIREBASE_ADMIN_NOT_CONFIGURED";
    let bridgeError =
      "Firebase Admin credentials must target project digital-b1310.";
    global.fetch = jest.fn(async (url) => {
      const target = String(url);
      if (target === "/api/auth/firebase-session") {
        if (bridgeStatus !== 200) {
          return {
            ok: false,
            status: bridgeStatus,
            json: async () => ({
              ok: false,
              code: bridgeCode,
              error: bridgeError,
            }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            customToken: "teacher.custom.token",
            uid: "ds_27250100101_9876543210",
            role: "teacher",
            voiceAiEligible: true,
            user: {
              udiseNumber: "27250100101",
              mobileNumber: "9876543210",
              role: "teacher",
              status: "teacher-user",
              name: "Meera Joshi",
              selectedPages: ["/home", "/PresentySheet", "/homework"],
              editable: true,
              assignedclass: {
                "2026-2027": { "Class V": { division: { A: { 1: "Marathi" } } } },
              },
            },
          }),
        };
      }
      if (target.includes("/user/9876543210.json")) {
        const clientUserData = JSON.parse(
          JSON.stringify(rtdbTree["user/9876543210"])
        );
        clientUserData.key1.password = "different-password";
        return { ok: true, json: async () => clientUserData };
      }
      if (target.includes("/Admin/27250100101.json")) {
        return { ok: true, json: async () => rtdbTree["Admin/27250100101"] };
      }
      if (target.includes("/studentData.json")) {
        return {
          ok: true,
          json: async () => ({
            s1: { id: "s1", stdName: "Aarav", currentClass: "5", division: "A" },
          }),
        };
      }
      return { ok: true, json: async () => null };
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "9876543210" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/password/i)).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByTestId("location-probe").textContent).toBe("/home");
    });
    expect(localStorage.getItem("role")).toBe("teacher");
    expect(localStorage.getItem("udiseNumber")).toBe("27250100101");
    expect(putRecords.length).toBeGreaterThan(0);
    expect(mockSignInWithCustomToken).toHaveBeenCalledWith(
      mockAuthInstance,
      "teacher.custom.token"
    );
    expect(mockAuthInstance.currentUser.getIdToken).toHaveBeenCalled();
    expect(
      global.fetch.mock.calls.filter(([url]) =>
        String(url).includes("/user/9876543210.json")
      )
    ).toHaveLength(1);

    unmount();
    jest.clearAllMocks();
    bridgeStatus = 503;

    const failedBridgeRender = render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "9876543210" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/password/i)).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret" },
    });
    localStorage.setItem("udiseNumber", "stale-school");
    localStorage.setItem("hu", "stale-hash");
    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/must target project digital-b1310/i)
      ).toBeTruthy();
    });
    expect(screen.queryByTestId("location-probe")).toBeNull();
    expect(localStorage.getItem("udiseNumber")).toBeNull();
    expect(mockSignInWithCustomToken).not.toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalledWith(mockAuthInstance);

    failedBridgeRender.unmount();
    jest.clearAllMocks();
    bridgeStatus = 403;
    bridgeCode = "SCHOOL_ADMIN_NOT_FOUND";
    bridgeError = "School status could not be verified.";
    const schoolRecordFailureRender = render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "9876543210" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/password/i)).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/school record was not found for this udise number/i)
      ).toBeTruthy();
    });
    expect(screen.queryByTestId("location-probe")).toBeNull();
    schoolRecordFailureRender.unmount();

    jest.clearAllMocks();
    bridgeStatus = 200;
    mockSignInWithCustomToken.mockRejectedValue(
      new Error("Invalid custom token")
    );
    const customTokenFailureRender = render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "9876543210" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/password/i)).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/secure sign-in could not be completed/i)
      ).toBeTruthy();
    });
    expect(screen.queryByTestId("location-probe")).toBeNull();

    customTokenFailureRender.unmount();
    jest.clearAllMocks();
    mockSignInWithCustomToken.mockImplementation(async () => ({
      user: {
        uid: "ds_27250100101_9876543210",
        getIdToken: jest.fn().mockResolvedValue("mock-firebase-id-token"),
      },
    }));
    mockAuthInstance.currentUser = null;
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/home" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "9876543210" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/password/i)).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /login/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/secure sign-in could not be completed/i)
      ).toBeTruthy();
    });
    expect(screen.queryByTestId("location-probe")).toBeNull();
  });
});
