const mockGetAdminConfigStatus = jest.fn();
const mockGetAdminDatabase = jest.fn();
const mockGetAdminFirestore = jest.fn();
const mockVerifyFirebaseBearerToken = jest.fn();
const mockLoadTeacherContext = jest.fn();
const mockBuildFirebaseUid = jest.fn();
const mockSelectMatchingUserRecord = jest.fn();

jest.mock("../../api/_lib/firebaseAdmin", () => ({
  getAdminConfigStatus: (...args) => mockGetAdminConfigStatus(...args),
  getAdminDatabase: (...args) => mockGetAdminDatabase(...args),
  getAdminFirestore: (...args) => mockGetAdminFirestore(...args),
  verifyFirebaseBearerToken: (...args) =>
    mockVerifyFirebaseBearerToken(...args),
}));

jest.mock("../../api/auth/firebase-session", () => ({
  buildFirebaseUid: (...args) => mockBuildFirebaseUid(...args),
  selectMatchingUserRecord: (...args) =>
    mockSelectMatchingUserRecord(...args),
}));

jest.mock("../../api/voice-command", () => ({
  loadTeacherContext: (...args) => mockLoadTeacherContext(...args),
}));

const audioLessonsHandler = require("../../api/audio-lessons");

const SCHOOL = "27250100101";
const TEACHER_MOBILE = "9876543210";
const TEACHER_ASSIGNED_CLASS = {
  "2026-2027": {
    "Class V": {
      division: { A: { "1": "Mathematics" } },
    },
  },
};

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

function validLesson(overrides = {}) {
  return {
    title: "Fractions",
    className: "Class V",
    division: "A",
    subject: "Mathematics",
    academicYear: "2026-2027",
    chapter: "Fractions around us",
    audioType: "full-lesson",
    language: "en-IN",
    script: "Hello learners. Today we will learn about fractions.",
    ...overrides,
  };
}

describe("AI audio lesson API", () => {
  const originalFetch = global.fetch;
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  let teacherRecord;
  let decodedToken;
  let storedLesson;
  let lessonDocuments;
  let lessonReference;
  let lessonCollection;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = "server-only-test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";
    teacherRecord = {
      name: "Teacher One",
      role: "teacher",
      assignedclass: {},
    };
    decodedToken = {
      uid: "teacher-uid",
      udiseNumber: SCHOOL,
      mobileNumber: TEACHER_MOBILE,
      appRole: "teacher",
      role: "teacher",
      voiceAiEligible: true,
    };
    mockGetAdminConfigStatus.mockReturnValue({ configured: true });
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    mockLoadTeacherContext.mockResolvedValue({
      ok: true,
      udiseNumber: SCHOOL,
      mobileNumber: TEACHER_MOBILE,
      userRecord: teacherRecord,
      schoolRecord: { userStatus: "active" },
    });
    mockBuildFirebaseUid.mockReturnValue("student-uid");
    mockSelectMatchingUserRecord.mockReturnValue(null);
    storedLesson = null;
    lessonDocuments = [];
    lessonReference = {
      id: "audio-lesson-1",
      set: jest.fn(async (value) => {
        storedLesson = value;
      }),
      get: jest.fn(async () => ({
        exists: Boolean(storedLesson),
        data: () => storedLesson,
      })),
      update: jest.fn(async (value) => {
        storedLesson = { ...storedLesson, ...value };
      }),
      delete: jest.fn(async () => {
        storedLesson = null;
      }),
    };
    lessonCollection = {
      doc: jest.fn((id) =>
        id
          ? { ...lessonReference, id }
          : { ...lessonReference }
      ),
      where: jest.fn(() => ({
        get: async () => ({
          docs: lessonDocuments.map((lesson, index) => ({
            id: `lesson-${index + 1}`,
            data: () => lesson,
          })),
        }),
      })),
    };
    mockGetAdminFirestore.mockReturnValue({
      collection: jest.fn(() => ({
        doc: jest.fn(() => ({
          collection: jest.fn(() => lessonCollection),
        })),
      })),
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          { content: { parts: [{ text: "A learner-friendly lesson script." }] } },
        ],
      }),
    });
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  });

  it("generates a student-friendly script through the server Gemini key for an assigned lesson", async () => {
    teacherRecord.assignedclass = TEACHER_ASSIGNED_CLASS;
    mockLoadTeacherContext.mockResolvedValue({
      ok: true,
      udiseNumber: SCHOOL,
      userRecord: teacherRecord,
    });
    const req = {
      method: "POST",
      headers: { authorization: "Bearer teacher-token" },
      body: {
        action: "generate",
        lesson: validLesson(),
        sourceContent: "A fraction represents equal parts of a whole.",
      },
    };
    const res = createResponse();

    await audioLessonsHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.script).toBe("A learner-friendly lesson script.");
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining(":generateContent?key=server-only-test-key"),
      expect.objectContaining({ method: "POST" })
    );
    expect(JSON.stringify(res.body)).not.toContain("server-only-test-key");
  });

  it("rejects script generation outside the authenticated Teacher assignment", async () => {
    teacherRecord.assignedclass = TEACHER_ASSIGNED_CLASS;
    const res = createResponse();

    await audioLessonsHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer teacher-token" },
        body: {
          action: "generate",
          lesson: validLesson({ className: "Class VI" }),
          sourceContent: "Lesson source.",
        },
      },
      res
    );

    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("ASSIGNMENT_DENIED");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("saves only approved lesson script metadata and publishes the owned lesson", async () => {
    teacherRecord.assignedclass = TEACHER_ASSIGNED_CLASS;
    mockLoadTeacherContext.mockResolvedValue({
      ok: true,
      udiseNumber: SCHOOL,
      userRecord: teacherRecord,
    });

    const saveRes = createResponse();
    await audioLessonsHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer teacher-token" },
        body: { action: "save", lesson: validLesson() },
      },
      saveRes
    );

    expect(saveRes.statusCode).toBe(200);
    expect(storedLesson).toEqual(
      expect.objectContaining({
        title: "Fractions",
        script: validLesson().script,
        teacherId: TEACHER_MOBILE,
        publicationStatus: "draft",
      })
    );
    expect(storedLesson).not.toHaveProperty("sourceContent");

    const publishRes = createResponse();
    await audioLessonsHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer teacher-token" },
        body: { action: "publish", lessonId: "audio-lesson-1" },
      },
      publishRes
    );
    expect(publishRes.statusCode).toBe(200);
    expect(storedLesson.publicationStatus).toBe("published");
  });

  it("returns only published lessons for a verified student class and division", async () => {
    decodedToken = {
      uid: "student-uid",
      udiseNumber: SCHOOL,
      mobileNumber: "9988776655",
      appRole: "student",
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    mockBuildFirebaseUid.mockReturnValue("student-uid");
    mockSelectMatchingUserRecord.mockReturnValue({
      role: "student",
      currentClass: "Class V",
      division: "A",
    });
    mockGetAdminDatabase.mockReturnValue({
      ref: (path) => ({
        get: async () =>
          makeSnapshot(path === `Admin/${SCHOOL}` ? { userStatus: "active" } : { user: true }),
      }),
    });
    lessonDocuments = [
      { title: "Published", className: "Class V", division: "A", publicationStatus: "published" },
      { title: "Other division", className: "Class V", division: "B", publicationStatus: "published" },
      { title: "Unpublished", className: "Class V", division: "A", publicationStatus: "draft" },
    ];
    const res = createResponse();

    await audioLessonsHandler(
      {
        method: "GET",
        url: "/api/audio-lessons?action=published",
        headers: { authorization: "Bearer student-token" },
      },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.lessons.map((lesson) => lesson.title)).toEqual(["Published"]);
    expect(res.body.lessons[0]).not.toHaveProperty("teacherId");
    expect(lessonCollection.where).toHaveBeenCalledWith(
      "publicationStatus",
      "==",
      "published"
    );
    expect(mockVerifyFirebaseBearerToken).toHaveBeenCalledWith(
      expect.any(Object),
      true
    );
  });

  it("refuses a student request for a different class or division", async () => {
    decodedToken = {
      uid: "student-uid",
      udiseNumber: SCHOOL,
      mobileNumber: "9988776655",
      appRole: "student",
    };
    mockVerifyFirebaseBearerToken.mockResolvedValue({
      ok: true,
      decoded: decodedToken,
    });
    mockBuildFirebaseUid.mockReturnValue("student-uid");
    mockSelectMatchingUserRecord.mockReturnValue({
      role: "student",
      currentClass: "Class V",
      division: "A",
    });
    mockGetAdminDatabase.mockReturnValue({
      ref: (path) => ({
        get: async () =>
          makeSnapshot(path === `Admin/${SCHOOL}` ? { userStatus: "active" } : { user: true }),
      }),
    });
    const res = createResponse();

    await audioLessonsHandler(
      {
        method: "GET",
        url: "/api/audio-lessons?action=published&className=Class%20VI&division=A",
        headers: { authorization: "Bearer student-token" },
      },
      res
    );

    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("STUDENT_CLASS_SCOPE_DENIED");
    expect(lessonCollection.where).not.toHaveBeenCalled();
  });
});
