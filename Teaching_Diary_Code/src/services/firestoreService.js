import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

const SCHOOL_DB_NAME = "SchoolManagementDB";

const STORE_TO_COLLECTION = {
  studentData: "students",
  schoolData: "schoolProfile",
  attendance: "attendance",
  defaultSettings: "settings",
  inventory: "settings",
  kirdWithFeeattach: "fees",
  leavedStd: "certificates",
  bonafideStd: "certificates",
  studentFee: "fees",
  fees: "fees",
  hostel: "fees",
  pendingFees: "fees",
  busStudents: "fees",
  IdFees: "fees",
};

const STORE_KEY_PATHS = {
  studentData: "id",
  schoolData: "udiseNumber",
  attendance: "srNo",
  defaultSettings: "id",
  inventory: "key",
  kirdWithFeeattach: "id",
  leavedStd: "serialNo",
  bonafideStd: "serialNo",
  studentFee: "serialNo",
  fees: "id",
  hostel: "id",
  pendingFees: "id",
  busStudents: "id",
  IdFees: "id",
};

const DOMAIN_STORAGE_PREFIXES = [
  "digitalSchool",
  "classDiv",
  "academicYear",
  "schoolName",
  "department",
  "teacher",
  "staff",
  "exam",
  "result",
  "timetable",
  "homework",
  "attendance",
  "fee",
  "inventory",
  "mdm",
  "selectedPages",
  "role",
];

let bridgeInstalled = false;
let suppressSyncDepth = 0;
let syncState = {
  status: "idle",
  lastSyncedAt: null,
  lastError: null,
  pendingWrites: 0,
};
const syncListeners = new Set();

const notifySyncListeners = () => {
  const snapshot = { ...syncState };
  syncListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Ignore listener errors so sync never breaks UI subscribers.
    }
  });
};

const updateSyncState = (patch) => {
  syncState = { ...syncState, ...patch };
  notifySyncListeners();
};

export const subscribeFirestoreSync = (listener) => {
  syncListeners.add(listener);
  listener({ ...syncState });
  return () => syncListeners.delete(listener);
};

export const getFirestoreSyncStatus = () => ({ ...syncState });

export const isFirestoreReady = () =>
  Boolean(db) &&
  typeof process !== "undefined" &&
  process.env?.NODE_ENV !== "test";

export const sanitizeDocId = (value, fallback = "default") => {
  const raw = String(value ?? "").trim() || fallback;
  return raw.replace(/[/\\#?[\]\s]+/g, "_").slice(0, 180);
};

export const sanitizeForFirestore = (value, depth = 0) => {
  if (depth > 12) return null;
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return Number.isNaN(value) ? null : value;
  }
  if (typeof value === "function" || typeof value === "symbol") {
    return undefined;
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return {
      __binaryType: value.type || "application/octet-stream",
      size: value.size || 0,
      name: value.name || "",
    };
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        const sanitized = sanitizeForFirestore(item, depth + 1);
        // Firestore rejects direct nested arrays; stringify inner arrays when present.
        if (Array.isArray(sanitized)) {
          return JSON.stringify(sanitized);
        }
        return sanitized === undefined ? null : sanitized;
      });
  }
  if (typeof value === "object") {
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      if (!k || v === undefined) return;
      const sanitized = sanitizeForFirestore(v, depth + 1);
      if (sanitized !== undefined) {
        out[String(k)] = sanitized;
      }
    });
    return out;
  }
  return String(value);
};

export const getActiveUdiseNumber = () => {
  if (typeof window === "undefined") return "default";
  return (
    String(window.localStorage?.getItem("udiseNumber") || "").trim() || "default"
  );
};

export const buildHpcRecordDocId = (record) => {
  const year = sanitizeDocId(record?.academicYear || "default");
  const cls = sanitizeDocId(
    record?.classNumber || record?.className || "unknown"
  );
  const student = sanitizeDocId(
    record?.studentKey || record?.studentId || "student"
  );
  return `${year}__class_${cls}__${student}`;
};

const runFirestoreWrite = async (label, fn) => {
  if (!isFirestoreReady()) return false;
  updateSyncState({
    status: "syncing",
    pendingWrites: syncState.pendingWrites + 1,
    lastError: null,
  });
  try {
    await fn();
    updateSyncState({
      status: "synced",
      lastSyncedAt: new Date().toISOString(),
      pendingWrites: Math.max(0, syncState.pendingWrites - 1),
      lastError: null,
    });
    return true;
  } catch (error) {
    console.warn(`Firestore sync skipped (${label}):`, error?.message || error);
    updateSyncState({
      status: "error",
      pendingWrites: Math.max(0, syncState.pendingWrites - 1),
      lastError: error?.message || "Firestore write failed",
    });
    return false;
  }
};

export const saveSchoolDocument = async (
  udiseNumber,
  subcollection,
  docId,
  payload,
  { merge = true } = {}
) => {
  const schoolId = sanitizeDocId(udiseNumber || getActiveUdiseNumber());
  const cleanPayload = sanitizeForFirestore({
    ...(payload && typeof payload === "object" ? payload : { value: payload }),
    udiseNumber: schoolId,
    updatedAt: payload?.updatedAt || new Date().toISOString(),
  });
  return runFirestoreWrite(`${subcollection}/${docId}`, async () => {
    const ref = subcollection
      ? doc(db, "schools", schoolId, subcollection, sanitizeDocId(docId))
      : doc(db, "schools", schoolId);
    await setDoc(ref, cleanPayload, { merge });
  });
};

export const deleteSchoolDocument = async (udiseNumber, subcollection, docId) => {
  const schoolId = sanitizeDocId(udiseNumber || getActiveUdiseNumber());
  return runFirestoreWrite(`delete:${subcollection}/${docId}`, async () => {
    const ref = doc(db, "schools", schoolId, subcollection, sanitizeDocId(docId));
    await deleteDoc(ref);
  });
};

export const syncSchoolProfileToFirestore = async (udiseNumber, schoolData) => {
  const schoolId = sanitizeDocId(udiseNumber || schoolData?.udiseNumber);
  return saveSchoolDocument(schoolId, null, schoolId, schoolData, { merge: true });
};

export const syncUserLoginToFirestore = async ({
  mobileNumber,
  udiseNumber,
  role,
  department,
  userName,
  selectedPages,
}) => {
  const userId = sanitizeDocId(mobileNumber || `${udiseNumber}_${role || "user"}`);
  const schoolId = sanitizeDocId(udiseNumber);
  const payload = sanitizeForFirestore({
    userId,
    mobileNumber: String(mobileNumber || ""),
    udiseNumber: schoolId,
    role: role || "staff",
    department: department || "",
    userName: userName || "",
    selectedPages: Array.isArray(selectedPages) ? selectedPages : [],
    lastLoginAt: new Date().toISOString(),
  });
  return runFirestoreWrite(`users/${userId}`, async () => {
    await setDoc(doc(db, "users", userId), payload, { merge: true });
  });
};

export const syncHpcRecordToFirestore = async (udiseNumber, record) => {
  if (!record?.studentKey || !record?.academicYear) return false;
  const docId = buildHpcRecordDocId(record);
  return saveSchoolDocument(udiseNumber, "hpcRecords", docId, record, {
    merge: true,
  });
};

export const syncHpcRecordsListToFirestore = async (
  udiseNumber,
  academicYear,
  records
) => {
  if (!isFirestoreReady() || !Array.isArray(records) || !records.length) {
    return false;
  }
  const schoolId = sanitizeDocId(udiseNumber || getActiveUdiseNumber());
  return runFirestoreWrite(`hpcRecords/batch(${records.length})`, async () => {
    const batch = writeBatch(db);
    records.forEach((record) => {
      if (!record?.studentKey) return;
      const normalized = {
        ...record,
        academicYear: record.academicYear || academicYear || "default",
        udiseNumber: schoolId,
        updatedAt: record.updatedAt || new Date().toISOString(),
      };
      const ref = doc(
        db,
        "schools",
        schoolId,
        "hpcRecords",
        buildHpcRecordDocId(normalized)
      );
      batch.set(ref, sanitizeForFirestore(normalized), { merge: true });
    });
    await batch.commit();
  });
};

export const fetchHpcRecordsFromFirestore = async (
  udiseNumber,
  academicYear
) => {
  if (!isFirestoreReady()) return [];
  const schoolId = sanitizeDocId(udiseNumber || getActiveUdiseNumber());
  try {
    const snap = await getDocs(collection(db, "schools", schoolId, "hpcRecords"));
    const records = [];
    snap.forEach((d) => {
      const data = d.data();
      if (
        !academicYear ||
        !data?.academicYear ||
        String(data.academicYear).trim() === String(academicYear).trim()
      ) {
        records.push(data);
      }
    });
    return records;
  } catch (error) {
    console.warn("Unable to fetch HPC records from Firestore:", error?.message || error);
    return [];
  }
};

export const syncStudentRecordToFirestore = async (udiseNumber, student) => {
  if (!student) return false;
  const docId = sanitizeDocId(
    student.id || student.srNo || student.registerNo || student.serialNo
  );
  return saveSchoolDocument(udiseNumber, "students", docId, student, {
    merge: true,
  });
};

export const syncAttendanceRecordToFirestore = async (udiseNumber, record) => {
  if (!record) return false;
  const docId = sanitizeDocId(record.srNo || record.id);
  return saveSchoolDocument(udiseNumber, "attendance", docId, record, {
    merge: true,
  });
};

export const syncExamResultToFirestore = async (udiseNumber, examId, payload) =>
  saveSchoolDocument(udiseNumber, "exams", examId, payload, { merge: true });

const deriveStoreDocInfo = (storeName, value, explicitKey) => {
  const keyPath = STORE_KEY_PATHS[storeName];
  const rawKey =
    explicitKey ??
    (value && typeof value === "object"
      ? (keyPath && value[keyPath]) ??
        value.id ??
        value.srNo ??
        value.serialNo ??
        value.udiseNumber ??
        value.key
      : undefined);
  const collectionName = STORE_TO_COLLECTION[storeName] || "settings";
  const prefixNeeded =
    collectionName === "fees" ||
    collectionName === "certificates" ||
    collectionName === "settings";
  const safeKey = sanitizeDocId(rawKey, `${storeName}_entry`);
  return {
    collectionName,
    docId: prefixNeeded ? `${storeName}__${safeKey}` : safeKey,
  };
};

const shouldSyncStorageKey = (key) => {
  if (!key || typeof key !== "string") return false;
  return DOMAIN_STORAGE_PREFIXES.some(
    (prefix) => key === prefix || key.startsWith(prefix)
  );
};

const syncLocalStorageEntry = (key, rawValue) => {
  if (suppressSyncDepth > 0 || !isFirestoreReady() || !shouldSyncStorageKey(key)) {
    return;
  }
  const udiseNumber = getActiveUdiseNumber();
  if (key.startsWith("digitalSchoolHPCRecords:")) {
    const [, recUdise, recYear] = key.split(":");
    try {
      const parsed = JSON.parse(rawValue);
      if (Array.isArray(parsed)) {
        syncHpcRecordsListToFirestore(recUdise || udiseNumber, recYear, parsed);
      }
    } catch {
      // Ignore malformed JSON during sync.
    }
    return;
  }
  let parsedValue = rawValue;
  try {
    parsedValue = JSON.parse(rawValue);
  } catch {
    parsedValue = rawValue;
  }
  const targetCollection =
    key.startsWith("exam") || key.startsWith("result") ? "exams" : "appStorage";
  saveSchoolDocument(
    udiseNumber,
    targetCollection,
    sanitizeDocId(key),
    {
      storageKey: key,
      value: parsedValue,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
};

const openSchoolDbSafe = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(SCHOOL_DB_NAME);
    req.onerror = () => reject(req.error || new Error("Unable to open SchoolManagementDB"));
    req.onsuccess = () => resolve(req.result);
  });

const writeStoreItemsLocally = async (dbInstance, storeName, items) => {
  if (!dbInstance || !dbInstance.objectStoreNames.contains(storeName) || !items.length) {
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = dbInstance.transaction([storeName], "readwrite");
      const store = tx.objectStore(storeName);
      items.forEach(({ storePayload, rawKey }) => {
        try {
          if (store.keyPath) {
            store.put(storePayload);
          } else if (rawKey !== undefined) {
            store.put(storePayload, rawKey);
          } else {
            store.put(storePayload);
          }
        } catch {
          // Ignore individual malformed record when hydrating.
        }
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
};

export const hydrateSchoolFromFirestore = async (udiseNumber) => {
  if (!isFirestoreReady()) return { hydrated: false };
  const schoolId = sanitizeDocId(udiseNumber || getActiveUdiseNumber());
  if (!schoolId || schoolId === "default") return { hydrated: false };

  suppressSyncDepth += 1;
  try {
    const schoolSnap = await getDoc(doc(db, "schools", schoolId));
    const dbInstance = await openSchoolDbSafe().catch(() => null);
    if (schoolSnap.exists() && dbInstance) {
      await writeStoreItemsLocally(dbInstance, "schoolData", [
        { storePayload: { ...schoolSnap.data(), udiseNumber: schoolId } },
      ]);
    }

    const subcollections = [
      "students",
      "attendance",
      "fees",
      "certificates",
      "settings",
      "hpcRecords",
      "appStorage",
      "exams",
    ];
    const snapshots = await Promise.all(
      subcollections.map((sub) =>
        getDocs(collection(db, "schools", schoolId, sub)).catch(() => null)
      )
    );

    const storeBuckets = new Map();
    const hpcBuckets = new Map();

    snapshots.forEach((snap, idx) => {
      if (!snap) return;
      const sub = subcollections[idx];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data) return;

        if (sub === "hpcRecords") {
          const year = data.academicYear || "default";
          const storageKey = `digitalSchoolHPCRecords:${schoolId}:${year}`;
          if (!hpcBuckets.has(storageKey)) hpcBuckets.set(storageKey, []);
          hpcBuckets.get(storageKey).push(data);
          return;
        }

        if (sub === "appStorage" || (sub === "exams" && data.storageKey)) {
          if (typeof window !== "undefined" && data.storageKey) {
            const existing = window.localStorage.getItem(data.storageKey);
            if (!existing && data.value !== undefined) {
              const serialized =
                typeof data.value === "string"
                  ? data.value
                  : JSON.stringify(data.value);
              window.localStorage.setItem(data.storageKey, serialized);
            }
          }
          return;
        }

        const targetStore =
          data.__storeName ||
          (sub === "students"
            ? "studentData"
            : sub === "attendance"
              ? "attendance"
              : sub === "fees"
                ? "fees"
                : sub === "certificates"
                  ? "leavedStd"
                  : "defaultSettings");
        const cleanPayload = { ...data };
        delete cleanPayload.__storeName;
        if (!storeBuckets.has(targetStore)) storeBuckets.set(targetStore, []);
        storeBuckets.get(targetStore).push({
          storePayload: cleanPayload,
          rawKey: cleanPayload[STORE_KEY_PATHS[targetStore]] || docSnap.id,
        });
      });
    });

    if (dbInstance) {
      for (const [storeName, items] of storeBuckets.entries()) {
        await writeStoreItemsLocally(dbInstance, storeName, items);
      }
      dbInstance.close();
    }

    if (typeof window !== "undefined") {
      hpcBuckets.forEach((remoteRecords, storageKey) => {
        let existing = [];
        try {
          existing = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
        } catch {
          existing = [];
        }
        const mergedMap = new Map();
        (Array.isArray(existing) ? existing : []).forEach((rec) => {
          mergedMap.set(buildHpcRecordDocId(rec), rec);
        });
        remoteRecords.forEach((rec) => {
          const id = buildHpcRecordDocId(rec);
          const localRec = mergedMap.get(id);
          if (
            !localRec ||
            new Date(rec.updatedAt || 0).getTime() >=
              new Date(localRec.updatedAt || 0).getTime()
          ) {
            mergedMap.set(id, rec);
          }
        });
        window.localStorage.setItem(
          storageKey,
          JSON.stringify(Array.from(mergedMap.values()))
        );
      });
    }

    updateSyncState({
      status: "synced",
      lastSyncedAt: new Date().toISOString(),
      lastError: null,
    });
    return { hydrated: true };
  } catch (error) {
    console.warn("Firestore hydration skipped:", error?.message || error);
    return { hydrated: false, error };
  } finally {
    suppressSyncDepth = Math.max(0, suppressSyncDepth - 1);
  }
};

/**
 * Installs an app-wide non-blocking sync bridge so every IndexedDB (SchoolManagementDB)
 * and domain localStorage write across Login, School, Students, Attendance, Fee, Exam,
 * Certificates, Inventory, Timetable, Homework, and HPC automatically persists to Cloud Firestore.
 */
export const installFirestoreSyncBridge = () => {
  if (
    bridgeInstalled ||
    typeof window === "undefined" ||
    !isFirestoreReady()
  ) {
    return false;
  }
  bridgeInstalled = true;

  if (typeof IDBObjectStore !== "undefined") {
    const origPut = IDBObjectStore.prototype.put;
    const origAdd = IDBObjectStore.prototype.add;
    const origDelete = IDBObjectStore.prototype.delete;

    const handleWrite = function (origFn, value, key) {
      const req = key !== undefined ? origFn.call(this, value, key) : origFn.call(this, value);
      if (suppressSyncDepth === 0 && this.transaction?.db?.name === SCHOOL_DB_NAME) {
        const storeName = this.name;
        const { collectionName, docId } = deriveStoreDocInfo(storeName, value, key);
        const udiseNumber =
          (value && typeof value === "object" && value.udiseNumber) ||
          getActiveUdiseNumber();
        const payload =
          value && typeof value === "object"
            ? { ...value, __storeName: storeName }
            : { value, __storeName: storeName };
        if (storeName === "schoolData") {
          syncSchoolProfileToFirestore(udiseNumber, payload);
        } else {
          saveSchoolDocument(udiseNumber, collectionName, docId, payload, {
            merge: true,
          });
        }
      }
      return req;
    };

    IDBObjectStore.prototype.put = function (value, key) {
      return handleWrite.call(this, origPut, value, key);
    };
    IDBObjectStore.prototype.add = function (value, key) {
      return handleWrite.call(this, origAdd, value, key);
    };
    IDBObjectStore.prototype.delete = function (key) {
      const req = origDelete.call(this, key);
      if (suppressSyncDepth === 0 && this.transaction?.db?.name === SCHOOL_DB_NAME) {
        const storeName = this.name;
        const { collectionName, docId } = deriveStoreDocInfo(storeName, null, key);
        if (storeName !== "schoolData") {
          deleteSchoolDocument(getActiveUdiseNumber(), collectionName, docId);
        }
      }
      return req;
    };
  }

  if (typeof Storage !== "undefined") {
    const origSetItem = Storage.prototype.setItem;
    const origRemoveItem = Storage.prototype.removeItem;

    Storage.prototype.setItem = function (key, value) {
      origSetItem.call(this, key, value);
      if (this === window.localStorage) {
        syncLocalStorageEntry(key, String(value));
      }
    };

    Storage.prototype.removeItem = function (key) {
      origRemoveItem.call(this, key);
      if (
        suppressSyncDepth === 0 &&
        this === window.localStorage &&
        isFirestoreReady() &&
        shouldSyncStorageKey(key) &&
        !key.startsWith("digitalSchoolHPCRecords:")
      ) {
        const targetCollection =
          key.startsWith("exam") || key.startsWith("result") ? "exams" : "appStorage";
        deleteSchoolDocument(getActiveUdiseNumber(), targetCollection, sanitizeDocId(key));
      }
    };
  }

  return true;
};

const firestoreService = {
  buildHpcRecordDocId,
  deleteSchoolDocument,
  fetchHpcRecordsFromFirestore,
  getFirestoreSyncStatus,
  hydrateSchoolFromFirestore,
  installFirestoreSyncBridge,
  isFirestoreReady,
  sanitizeDocId,
  sanitizeForFirestore,
  saveSchoolDocument,
  subscribeFirestoreSync,
  syncAttendanceRecordToFirestore,
  syncExamResultToFirestore,
  syncHpcRecordToFirestore,
  syncHpcRecordsListToFirestore,
  syncSchoolProfileToFirestore,
  syncStudentRecordToFirestore,
  syncUserLoginToFirestore,
};

export default firestoreService;
