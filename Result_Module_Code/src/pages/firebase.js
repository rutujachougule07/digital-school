import firebase from "firebase/compat/app";
import "firebase/compat/database";
import "firebase/compat/storage";
import {
  app as configuredApp,
  firebaseConfig,
  realtimeDb,
  storage as configuredStorage,
} from "../firebase";
import {
  child,
  get,
  off,
  onValue,
  push,
  ref,
  remove,
  set,
  update,
} from "firebase/database";
import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref as storageRef,
  uploadBytes,
} from "firebase/storage";

const legacyApp = firebase.app(configuredApp.name);

const firebaseCompat = {
  apps: firebase.apps,
  initializeApp: (...args) => firebase.initializeApp(...args),
  database: () => firebase.database(legacyApp),
  storage: () => firebase.storage(legacyApp),
};

export const app = configuredApp;
export const db = realtimeDb;
export const storage = configuredStorage;
export const getDatabase = () => realtimeDb;
export const getStorage = () => configuredStorage;
export { ref, child, get, set, update, push, remove, onValue, off };
export { uploadBytes, getDownloadURL, listAll, deleteObject, storageRef };

export default firebaseCompat;
