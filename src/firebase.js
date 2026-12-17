// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAu9q-ZLHjB06zCDvYsHXzn-LuABcbV3uI",
  authDomain: "d-school-63164.firebaseapp.com",
  projectId: "d-school-63164",
  storageBucket: "d-school-63164.firebasestorage.app",
  messagingSenderId: "254694362946",
  appId: "1:254694362946:web:e429438ba626562f6b82db",
  measurementId: "G-H4786WC6MP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
let analytics = null;
if (
  typeof window !== "undefined" &&
  (typeof process === "undefined" || process.env?.NODE_ENV !== "test")
) {
  try {
    analytics = getAnalytics(app);
  } catch {
    analytics = null;
  }
}

export { app, db, analytics };
export default app;
