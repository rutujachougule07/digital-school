import firebase from "firebase/compat/app";
import { getApp } from "firebase/app";
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
} from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  apiKey: "AIzaSyCK04wWsAhCZT6l3OfGoP2Q8mi6ISqMXIw",
  authDomain: "digital-b1310.firebaseapp.com",
  databaseURL: "https://digital-b1310-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "digital-b1310",
  storageBucket: "digital-b1310.firebasestorage.app",
  messagingSenderId: "584463996081",
  appId: "1:584463996081:web:d61027ef469faf88413e90",
  measurementId: "G-JHVB1875QR"
};

const existingDefaultApp = firebase.apps.find(
  (candidate) => candidate.name === "[DEFAULT]"
);
const compatApp = existingDefaultApp || firebase.initializeApp(firebaseConfig);
export const app = getApp(compatApp.name);
if (app.options.projectId !== firebaseConfig.projectId) {
  throw new Error(
    `Firebase app project mismatch: expected ${firebaseConfig.projectId}.`
  );
}
export const auth = getAuth(app);
export const db = getFirestore(app);
export const realtimeDb = getDatabase(app);
export const storage = getStorage(app);
export let analytics = null;

if (typeof window !== "undefined") {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) analytics = getAnalytics(app);
    })
    .catch((error) => {
      console.warn("Firebase Analytics is unavailable.", error);
    });
}

export default app;