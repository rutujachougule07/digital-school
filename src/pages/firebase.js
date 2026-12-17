// Temporary no-op stub so the frontend compiles and runs without any database.
// Replace with your real Firebase / Firestore config when ready.

const noopRef = () => ({
  once: async () => ({ exists: () => false, val: () => null }),
  on: () => {},
  off: () => {},
  set: async () => {},
  update: async () => {},
  remove: async () => {},
  push: () => ({ key: '' }),
  child: noopRef,
  put: () => ({ on: () => {}, then: async () => ({}) }),
  getDownloadURL: async () => '',
});

const firebaseStub = {
  apps: [],
  initializeApp: () => ({}),
  database: () => ({ ref: noopRef }),
  storage: () => ({ ref: noopRef }),
};

export const app = null;
export const db = null;
export const storage = null;

export const getDatabase = () => ({});
export const getStorage = () => ({});
export const getFunctions = () => ({});
export const httpsCallable = () => async () => ({ data: null });

export const ref = () => ({});
export const child = () => ({});
export const get = async () => ({ exists: () => false, val: () => null });
export const set = async () => {};
export const update = async () => {};
export const push = async () => ({ key: '' });
export const remove = async () => {};
export const onValue = () => () => {};
export const off = () => {};

export const uploadBytes = async () => ({ ref: {} });
export const getDownloadURL = async () => '';
export const listAll = async () => ({ items: [], prefixes: [] });
export const deleteObject = async () => {};

export default firebaseStub;
