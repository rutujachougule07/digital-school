import {
  buildHpcRecordDocId,
  fetchHpcRecordsFromFirestore,
  sanitizeDocId,
  sanitizeForFirestore,
  saveSchoolDocument,
  syncHpcRecordToFirestore,
  syncSchoolProfileToFirestore,
  syncUserLoginToFirestore,
} from "./firestoreService";

const mockSetDoc = jest.fn();
const mockGetDoc = jest.fn();
const mockGetDocs = jest.fn();
const mockDeleteDoc = jest.fn();
const mockDoc = jest.fn((_db, ...segments) => ({ path: segments.join("/") }));
const mockCollection = jest.fn((_db, ...segments) => ({
  path: segments.join("/"),
}));
const mockWriteBatch = jest.fn(() => ({
  set: jest.fn(),
  commit: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../firebase", () => ({
  db: { __mockFirestore: true },
}));

jest.mock("firebase/firestore", () => ({
  doc: (...args) => mockDoc(...args),
  collection: (...args) => mockCollection(...args),
  setDoc: (...args) => mockSetDoc(...args),
  getDoc: (...args) => mockGetDoc(...args),
  getDocs: (...args) => mockGetDocs(...args),
  deleteDoc: (...args) => mockDeleteDoc(...args),
  writeBatch: (...args) => mockWriteBatch(...args),
}));

describe("firestoreService", () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NODE_ENV = "production";
    mockDoc.mockImplementation((_db, ...segments) => ({
      path: segments.join("/"),
    }));
    mockCollection.mockImplementation((_db, ...segments) => ({
      path: segments.join("/"),
    }));
    mockWriteBatch.mockImplementation(() => ({
      set: jest.fn(),
      commit: jest.fn().mockResolvedValue(undefined),
    }));
    mockSetDoc.mockResolvedValue(undefined);
    mockGetDoc.mockResolvedValue({ exists: () => false, data: () => null });
    mockGetDocs.mockResolvedValue({ forEach: () => {} });
  });

  afterAll(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it("sanitizes documents and nested arrays cleanly for Firestore", () => {
    expect(sanitizeDocId("2026-2027/class 7")).toBe("2026-2027_class_7");

    const cleaned = sanitizeForFirestore({
      name: "Payal",
      undef: undefined,
      fn: () => "skip",
      nestedMatrix: [[1, 2], [3, 4]],
      created: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(cleaned).toEqual({
      name: "Payal",
      nestedMatrix: ["[1,2]", "[3,4]"],
      created: "2026-06-01T00:00:00.000Z",
    });
    expect("undef" in cleaned).toBe(false);
    expect("fn" in cleaned).toBe(false);
  });

  it("writes school, user login, student, and HPC documents to Standard Firestore paths", async () => {
    await syncSchoolProfileToFirestore("27250100101", {
      schoolName: "Demo School",
    });
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: "schools/27250100101" },
      expect.objectContaining({
        schoolName: "Demo School",
        udiseNumber: "27250100101",
      }),
      { merge: true }
    );

    await syncUserLoginToFirestore({
      mobileNumber: "9876543210",
      udiseNumber: "27250100101",
      role: "admin",
      department: "Primary",
    });
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: "users/9876543210" },
      expect.objectContaining({
        userId: "9876543210",
        udiseNumber: "27250100101",
        role: "admin",
      }),
      { merge: true }
    );

    const hpcRecord = {
      studentKey: "student-7",
      academicYear: "2026-2027",
      classNumber: 7,
      status: "In Progress",
    };
    await syncHpcRecordToFirestore("27250100101", hpcRecord);
    expect(mockSetDoc).toHaveBeenCalledWith(
      {
        path: `schools/27250100101/hpcRecords/${buildHpcRecordDocId(hpcRecord)}`,
      },
      expect.objectContaining({
        studentKey: "student-7",
        academicYear: "2026-2027",
        classNumber: 7,
      }),
      { merge: true }
    );

    await saveSchoolDocument("27250100101", "fees", "fee_1", { amount: 1200 });
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: "schools/27250100101/fees/fee_1" },
      expect.objectContaining({ amount: 1200, udiseNumber: "27250100101" }),
      { merge: true }
    );
  });

  it("filters fetched HPC records by academicYear", async () => {
    mockGetDocs.mockResolvedValue({
      forEach: (cb) => {
        cb({
          data: () => ({ studentKey: "s1", academicYear: "2026-2027" }),
        });
        cb({
          data: () => ({ studentKey: "s2", academicYear: "2025-2026" }),
        });
      },
    });

    const records = await fetchHpcRecordsFromFirestore(
      "27250100101",
      "2026-2027"
    );
    expect(records).toHaveLength(1);
    expect(records[0].studentKey).toBe("s1");
  });
});
