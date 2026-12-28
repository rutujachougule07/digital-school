const mockGetAdminConfigStatus = jest.fn();
const mockGetAdminDatabase = jest.fn();
const mockVerifyFirebaseBearerToken = jest.fn();
const mockBuildFirebaseUid = jest.fn();

jest.mock("../../api/_lib/firebaseAdmin", () => ({
  getAdminConfigStatus: (...args) => mockGetAdminConfigStatus(...args),
  getAdminDatabase: (...args) => mockGetAdminDatabase(...args),
  verifyFirebaseBearerToken: (...args) =>
    mockVerifyFirebaseBearerToken(...args),
}));

jest.mock("../../api/auth/firebase-session", () => ({
  buildFirebaseUid: (...args) => mockBuildFirebaseUid(...args),
}));

const voiceCommandHandler = require("../../api/voice-command");
const {
  authorizeVoiceIntent,
  normalizeRoute,
} = require("../../api/_lib/voicePermissions");
const {
  sanitizeAcademicContext,
  sanitizeInstruction,
  validateVoiceIntent,
} = require("../../api/_lib/voicePrompts");
const { getTodayIsoDate } = require("../../api/_lib/voiceWriteServices");

const UDISE = "27250100101";
const MOBILE = "9876543210";
const CURRENT_ACADEMIC_YEAR = (() => {
  const now = new Date();
  const startYear =
    now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${startYear}-${startYear + 1}`;
})();
const NORMAL_STATUS =
  "FFJGHKUMGFFJGHUG5376845344DD5435454FF54sdgfasfgasgfssdfbisygfsbsgbkhldfg54574654fgdfsgAFYFGYGHBVFHH54654";

const assignment = {
  [CURRENT_ACADEMIC_YEAR]: {
    "Class V": {
      division: {
        A: { "1": "Marathi" },
      },
    },
  },
};

function createTeacherRecord(overrides = {}) {
  return {
    udiseNumber: UDISE,
    mobileNumber: MOBILE,
    role: "teacher",
    status: NORMAL_STATUS,
    isActive: true,
    selectedPages: ["/PresentySheet"],
    assignedclass: assignment,
    editable: true,
    ...overrides,
  };
}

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

function makeSnapshot(value) {
  return {
    exists: () => value !== null && value !== undefined,
    val: () => value,
  };
}

function makeRequest(body = { instruction: "Show my attendance" }) {
  return { method: "POST", headers: { authorization: "Bearer valid-token" }, body };
}

function makeGeminiResponse(value, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () =>
      typeof value === "string"
        ? { candidates: [{ content: { parts: [{ text: value }] } }] }
        : {
            candidates: [
              { content: { parts: [{ text: JSON.stringify(value) }] } },
            ],
          },
  };
}

describe("Gemini voice command API and teacher permission guard", () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  const databaseReads = [];
  const databaseWrites = [];
  let databaseValues;
  let teacherRecord;
  let schoolRecord;
  let decodedToken;
  let geminiResult;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = "server-test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash";
    teacherRecord = createTeacherRecord();
    teacherRecord.name = "Teacher One";
    schoolRecord = { userStatus: "active", lockedModule: {} };
    decodedToken = {
      uid: "teacher-uid",
      udiseNumber: UDISE,
      mobileNumber: MOBILE,
      role: "teacher",
      appRole: "teacher",
      voiceAiEligible: true,
    };
    geminiResult = {
      intent: "GET_ATTENDANCE_SUMMARY",
      arguments: {
        academicYear: CURRENT_ACADEMIC_YEAR,
        className: "Class V",
        division: "A",
      },
      clarificationNeeded: false,
      missingFields: [],
    };
    mockBuildFirebaseUid.mockReturnValue("teacher-uid");
    mockGetAdminConfigStatus.mockReturnValue({
      configured: true,
      missing: [],
      reason: "",
      credential: { privateKey: "test-only-firebase-private-key" },
    });
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    databaseValues = new Map();
    const studentRecords = {
      "Class V-A-1": {
        srNo: "1",
        currentClass: "Class V",
        division: "A",
        stdName: "Ravi",
        stdFather: "Kumar",
        stdSurname: "Patil",
        rollNo: "1",
        aadhaar: "123456789012",
      },
    };
    const mockDatabase = {
      ref: (path) => {
        databaseReads.push(path);
        return {
          orderByChild: (field) => ({
            equalTo: (value) => ({
              get: async () => {
                if (
                  path !== `schoolRegister/${UDISE}/studentData` ||
                  field !== "currentClass"
                ) {
                  return makeSnapshot(null);
                }
                const filtered = Object.fromEntries(
                  Object.entries(studentRecords).filter(
                    ([, student]) => student.currentClass === value
                  )
                );
                return makeSnapshot(filtered);
              },
            }),
          }),
          get: async () => {
            if (path === `schoolRegister/${UDISE}/studentData`) {
              return makeSnapshot(studentRecords);
            }
            if (path === `user/${MOBILE}`) {
              return makeSnapshot({ identity: teacherRecord });
            }
            if (path === `Admin/${UDISE}`) return makeSnapshot(schoolRecord);
            if (path === `schoolRegister/${UDISE}/schoolData`) {
              return makeSnapshot("icse");
            }
            if (path.startsWith(`schoolRegister/${UDISE}/Attendance/`)) {
              return makeSnapshot({ present: "present" });
            }
            if (
              path ===
              `schoolRegister/${UDISE}/periodAssign/Class V/A/Teacher One/Monday`
            ) {
              return makeSnapshot({
                "1": {
                  subject: "Marathi",
                  startTime: "09:00",
                  endTime: "09:45",
                },
              });
            }
            return makeSnapshot(databaseValues.get(path) ?? null);
          },
          transaction: async (update) => {
            databaseWrites.push({ method: "transaction", path });
            const current = databaseValues.has(path)
              ? databaseValues.get(path)
              : null;
            const next = update(current);
            if (next === undefined) {
              return { committed: false, snapshot: makeSnapshot(current) };
            }
            databaseValues.set(path, next);
            return { committed: true, snapshot: makeSnapshot(next) };
          },
          update: async (updates) => {
            databaseWrites.push({ method: "update", path, updates });
            Object.entries(updates).forEach(([childPath, value]) => {
              databaseValues.set(`${path}/${childPath}`, value);
            });
          },
        };
      },
    };
    mockGetAdminDatabase.mockReturnValue(mockDatabase);
    databaseReads.length = 0;
    databaseWrites.length = 0;
    global.fetch = jest.fn(async () => makeGeminiResponse(geminiResult));
  });

  afterAll(() => {
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalApiKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
    global.fetch = originalFetch;
  });

  it("authenticates an actual teacher and reads attendance without writing", async () => {
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);

    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      ok: true,
      intent: "GET_ATTENDANCE_SUMMARY",
      arguments: {
        academicYear: CURRENT_ACADEMIC_YEAR,
        className: "Class V",
        division: "A",
      },
      route: "/attendance-dashboard",
      clarificationNeeded: false,
      missingFields: [],
      execution: "read_only",
      data: {
        available: true,
        range: "today",
        className: "Class V",
        division: "A",
        totalStudents: 1,
        days: [
          {
            counts: expect.objectContaining({ present: 1 }),
          },
        ],
      },
    });

    expect(
      databaseReads.every((path) => path.startsWith(`schoolRegister/${UDISE}/`) || path === `user/${MOBILE}` || path === `Admin/${UDISE}`)
    ).toBe(true);
    expect(mockVerifyFirebaseBearerToken).toHaveBeenCalledWith(
      expect.any(Object),
      true
    );
    expect(mockGetAdminDatabase).toHaveBeenCalled();
  });

  it("returns an attendance preview without writing until a confirmation request", async () => {
    geminiResult = {
      intent: "PREPARE_ATTENDANCE_DRAFT",
      arguments: {
        academicYear: CURRENT_ACADEMIC_YEAR,
        className: "Class V",
        division: "A",
        date: getTodayIsoDate(),
        status: "absent",
      },
      clarificationNeeded: false,
      missingFields: [],
    };
    const previewResponse = createResponse();
    await voiceCommandHandler(
      makeRequest({
        instruction: "Mark roll number 1 absent today for Class V A.",
      }),
      previewResponse
    );

    expect(previewResponse.statusCode).toBe(200);
    expect(previewResponse.body).toMatchObject({
      execution: "awaiting_confirmation",
      data: {
        available: true,
        preview: {
          type: "attendance",
          status: "absent",
          student: { name: "Ravi Kumar Patil", rollNo: "1" },
        },
      },
    });
    expect(previewResponse.body.confirmationToken).toEqual(expect.any(String));
    expect(databaseWrites).toHaveLength(0);
    const prompt = JSON.parse(global.fetch.mock.calls[0][1].body)
      .contents[0].parts[0].text;
    expect(prompt).not.toContain("roll number 1");
    expect(prompt).not.toContain("Ravi");

    const confirmationResponse = createResponse();
    await voiceCommandHandler(
      makeRequest({
        confirmationToken: previewResponse.body.confirmationToken,
      }),
      confirmationResponse
    );
    expect(confirmationResponse.statusCode).toBe(200);
    expect(confirmationResponse.body).toMatchObject({
      execution: "write_completed",
      data: { confirmed: true, student: { name: "Ravi Kumar Patil" } },
    });
    expect(databaseWrites.some((write) => write.method === "transaction")).toBe(
      true
    );
  });

  it("rejects unassigned and non-editable write previews without database writes", async () => {
    geminiResult = {
      intent: "PREPARE_HOMEWORK_DRAFT",
      arguments: {
        academicYear: CURRENT_ACADEMIC_YEAR,
        className: "Class VI",
        division: "A",
        subject: "Mathematics",
        title: "Fractions",
        description: "Complete the assigned exercises.",
        dueDate: "2026-03-20",
      },
      clarificationNeeded: false,
      missingFields: [],
    };
    let response = createResponse();
    await voiceCommandHandler(
      makeRequest({ instruction: "Create homework for Class VI A" }),
      response
    );
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("ASSIGNMENT_DENIED");
    expect(databaseWrites).toHaveLength(0);

    teacherRecord.editable = false;
    geminiResult.arguments.className = "Class V";
    response = createResponse();
    await voiceCommandHandler(
      makeRequest({ instruction: "Create homework for Class V A" }),
      response
    );
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("EDIT_PERMISSION_REQUIRED");
    expect(databaseWrites).toHaveLength(0);
  });

  it("preflights the active Teacher account without calling Gemini", async () => {
    const response = createResponse();
    await voiceCommandHandler(
      { method: "GET", headers: { authorization: "Bearer valid-token" } },
      response
    );

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ ok: true, eligible: true });
    expect(mockVerifyFirebaseBearerToken).toHaveBeenCalledWith(
      expect.any(Object),
      true
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects uneligible Admin, Demo Admin, and non-eligible identities before Gemini", async () => {
    decodedToken = {
      ...decodedToken,
      role: "admin",
      appRole: "admin",
      voiceAiEligible: false,
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    let response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("ADMIN_IDENTITY_REQUIRED");

    decodedToken = {
      ...decodedToken,
      role: "demo-admin",
      appRole: "demo-admin",
      voiceAiEligible: false,
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("TEACHER_IDENTITY_REQUIRED");

    decodedToken = {
      ...decodedToken,
      role: "teacher",
      appRole: "teacher",
      voiceAiEligible: true,
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    teacherRecord = createTeacherRecord({ role: "admin" });
    response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("TEACHER_ROLE_REQUIRED");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects non-teacher Firebase claims and Admin status in authoritative records", async () => {
    decodedToken = { ...decodedToken, appRole: "staff", role: "staff" };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    let response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);

    decodedToken = {
      uid: "teacher-uid",
      udiseNumber: UDISE,
      mobileNumber: MOBILE,
      role: "teacher",
      appRole: "teacher",
      voiceAiEligible: true,
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    teacherRecord = createTeacherRecord({
      status:
        "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
    });
    response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("TEACHER_ACCOUNT_INACTIVE");
  });

  it("rejects missing, invalid, and expired Firebase tokens", async () => {
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: false,
      httpStatus: 401,
      code: "MISSING_BEARER_TOKEN",
      error: "Missing token",
    });
    const missingResponse = createResponse();
    await voiceCommandHandler(makeRequest(), missingResponse);
    expect(missingResponse.statusCode).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();

    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: false,
      httpStatus: 401,
      code: "INVALID_OR_EXPIRED_TOKEN",
      error: "Invalid",
    });
    const invalidResponse = createResponse();
    await voiceCommandHandler(makeRequest(), invalidResponse);
    expect(invalidResponse.statusCode).toBe(401);

    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: false,
      httpStatus: 401,
      code: "INVALID_OR_EXPIRED_TOKEN",
      error: "Expired",
    });
    const expiredResponse = createResponse();
    await voiceCommandHandler(makeRequest(), expiredResponse);
    expect(expiredResponse.statusCode).toBe(401);
    expect(expiredResponse.body.error).toContain("valid Firebase ID token");
  });

  it("denies missing selectedPages access and safely normalizes configured route casing", async () => {
    const denied = authorizeVoiceIntent(
      {
        intent: "GET_ATTENDANCE_SUMMARY",
        arguments: geminiResult.arguments,
        clarificationNeeded: false,
        missingFields: [],
      },
      createTeacherRecord({ selectedPages: ["/stdpersonaldata"] }),
      schoolRecord
    );
    expect(denied.ok).toBe(false);
    expect(denied.code).toBe("PAGE_PERMISSION_DENIED");
    expect(normalizeRoute("/PresentySheet/")).toBe("/presentysheet");

    teacherRecord = createTeacherRecord({
      selectedPages: ["/PRESENTYSHEET/"],
    });
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(200);
  });

  it("denies unassigned class, division, academic year, and subject combinations", async () => {
    geminiResult.arguments = {
      academicYear: "2026-2027",
      className: "Class VI",
      division: "A",
    };
    let response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("ASSIGNMENT_DENIED");

    geminiResult = {
      intent: "PREPARE_HOMEWORK_DRAFT",
      arguments: {
        academicYear: "2026-2027",
        className: "Class V",
        division: "A",
        subject: "Mathematics",
      },
      clarificationNeeded: false,
      missingFields: [],
    };
    response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("ASSIGNMENT_DENIED");
  });

  it("denies locked modules recorded in either existing lock field", async () => {
    teacherRecord = createTeacherRecord({
      selectedPages: ["/progresssheet"],
    });
    schoolRecord.lockedModules = { Result: "locked" };
    geminiResult = {
      intent: "OPEN_MODULE",
      arguments: { module: "results" },
      clarificationNeeded: false,
      missingFields: [],
    };
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("MODULE_LOCKED");
  });

  it("denies draft preparation when editable is false", async () => {
    teacherRecord = createTeacherRecord({ editable: false });
    geminiResult = {
      intent: "PREPARE_ATTENDANCE_DRAFT",
      arguments: geminiResult.arguments,
      clarificationNeeded: false,
      missingFields: [],
    };
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(403);
    expect(response.body.code).toBe("EDIT_PERMISSION_REQUIRED");
  });

  it("rejects unknown Gemini intents and unexpected fields", async () => {
    geminiResult = {
      intent: "DELETE_STUDENTS",
      arguments: {},
      clarificationNeeded: false,
      missingFields: [],
    };
    let response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(502);
    expect(response.body.code).toBe("GEMINI_INVALID_RESPONSE");

    expect(() =>
      validateVoiceIntent({
        intent: "OPEN_MODULE",
        arguments: { module: "homework", arbitrarySql: "DROP TABLE" },
        clarificationNeeded: false,
        missingFields: [],
      })
    ).toThrow("unsupported intent arguments");
    expect(() =>
      validateVoiceIntent({
        intent: "GET_TEACHER_TIMETABLE",
        arguments: { academicYear: CURRENT_ACADEMIC_YEAR, weekday: "Funday" },
        clarificationNeeded: false,
        missingFields: [],
      })
    ).toThrow("invalid weekday");
    expect(
      validateVoiceIntent({
        intent: "GET_TEACHER_TIMETABLE",
        arguments: { academicYear: CURRENT_ACADEMIC_YEAR, weekday: "monday" },
        clarificationNeeded: false,
        missingFields: [],
      }).arguments.weekday
    ).toBe("Monday");
  });

  it("fails safely when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);

    expect(response.statusCode).toBe(503);
    expect(response.body.code).toBe("GEMINI_API_KEY_NOT_CONFIGURED");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("handles Gemini API failures and rate limits without leaking upstream details", async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: { message: "private upstream detail" } }),
    });
    let response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(502);
    expect(response.body.error).not.toContain("private upstream");

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({}),
    });
    response = createResponse();
    await voiceCommandHandler(makeRequest(), response);
    expect(response.statusCode).toBe(429);
    expect(response.body.code).toBe("GEMINI_RATE_LIMITED");
  });

  it("redacts sensitive values and sends only bounded instruction and academic context", async () => {
    const instruction =
      "Attendance summary for class V; student named Ravi Patil; parent mobile: 9876543210; Aadhaar: 1234 5678 9012";
    const safeInstruction = sanitizeInstruction(instruction);
    expect(safeInstruction).not.toContain("Ravi Patil");
    const marathiSafeInstruction = sanitizeInstruction(
      "Ravi chi information dakhva"
    );
    expect(marathiSafeInstruction).not.toContain("Ravi");
    expect(marathiSafeInstruction).toMatch(/information dakhva/i);
    expect(sanitizeInstruction("Find student Rahul")).not.toContain("Rahul");
    expect(sanitizeInstruction("Is Rahul present today?")).not.toContain("Rahul");
    expect(sanitizeInstruction("Find student Rahul in Class V")).toBe(
      "Find student [redacted] in Class V"
    );
    expect(safeInstruction).not.toContain("9876543210");
    expect(safeInstruction).not.toContain("1234 5678 9012");
    expect(
      sanitizeInstruction("My address is 15 Main Road; password is secret")
    ).not.toContain("15 Main Road");
    expect(
      sanitizeInstruction("My address is 15 Main Road; password is secret")
    ).not.toContain("secret");
    expect(
      sanitizeAcademicContext({
        subject: "Student named Ravi Patil",
      }).subject
    ).not.toContain("Ravi Patil");
    expect(() =>
      sanitizeAcademicContext({ address: "private" })
    ).toThrow("unsupported fields");

    const response = createResponse();
    await voiceCommandHandler(
      makeRequest({
        instruction,
        academicContext: {
          className: "Class V",
          division: "A",
          academicYear: "2026-2027",
          subject: "Marathi",
        },
      }),
      response
    );
    expect(response.statusCode).toBe(200);
    const sentPrompt = JSON.parse(global.fetch.mock.calls[0][1].body)
      .contents[0].parts[0].text;
    expect(sentPrompt).not.toContain("9876543210");
    expect(sentPrompt).not.toContain("1234 5678 9012");
    expect(sentPrompt).not.toContain("Ravi Patil");
    expect(sentPrompt).toContain('"academicYear":"2026-2027"');
  });

  it("keeps a requested student name out of Gemini and returns only projected student details", async () => {
    teacherRecord.selectedPages = ["/stdpersonaldata"];
    geminiResult = {
      intent: "GET_STUDENT_INFORMATION",
      arguments: {
        academicYear: CURRENT_ACADEMIC_YEAR,
        className: "Class V",
        division: "A",
      },
      clarificationNeeded: false,
      missingFields: [],
    };
    const response = createResponse();
    await voiceCommandHandler(
      makeRequest({
        instruction: "Show student information for Ravi",
      }),
      response
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.data).toMatchObject({
      available: true,
      type: "student",
      students: [
        {
          name: "Ravi Kumar Patil",
          className: "Class V",
          division: "A",
          rollNo: "1",
        },
      ],
    });
    expect(JSON.stringify(response.body.data)).not.toMatch(/123456789012|aadhaar/i);
    const sentPrompt = JSON.parse(global.fetch.mock.calls[0][1].body)
      .contents[0].parts[0].text;
    expect(sentPrompt).not.toContain("Ravi");
  });

  it("searches a named student across only the authenticated Teacher's assignments", async () => {
    teacherRecord.selectedPages = ["/stdpersonaldata"];
    geminiResult = {
      intent: "GET_STUDENT_INFORMATION",
      arguments: {},
      clarificationNeeded: false,
      missingFields: [],
    };
    const response = createResponse();
    await voiceCommandHandler(
      makeRequest({ instruction: "Find student Ravi" }),
      response
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.arguments).toMatchObject({
      academicYear: CURRENT_ACADEMIC_YEAR,
    });
    expect(response.body.data).toMatchObject({
      available: true,
      type: "student",
      students: [
        {
          name: "Ravi Kumar Patil",
          className: "Class V",
          division: "A",
        },
      ],
    });
    const schoolDataReads = databaseReads.filter((path) =>
      path.startsWith("schoolRegister/")
    );
    expect(schoolDataReads).toEqual([
      `schoolRegister/${UDISE}/studentData`,
    ]);
    const sentPrompt = JSON.parse(global.fetch.mock.calls[0][1].body)
      .contents[0].parts[0].text;
    expect(sentPrompt).not.toContain("Ravi");
  });

  it("uses the optional model setting only on the server-side Gemini request", async () => {
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);

    expect(global.fetch.mock.calls[0][0]).toContain("gemini-2.5-flash");
    expect(global.fetch.mock.calls[0][0]).toContain("server-test-key");
  });

  it("defaults to Flash Lite and does not retry with another model", async () => {
    delete process.env.GEMINI_MODEL;
    const response = createResponse();
    await voiceCommandHandler(makeRequest(), response);

    expect(response.statusCode).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toContain("gemini-2.5-flash-lite");
  });
});
