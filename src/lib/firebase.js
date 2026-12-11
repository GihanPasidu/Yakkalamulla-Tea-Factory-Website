import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase web app eka identify karana config eka; data access Firestore rules walin control wenawa.
const firebaseConfig = {
  apiKey: "AIzaSyBiQurSLso3APgBZ04pHXF_l0JlC9D1H5w",
  authDomain: "yakkalamulla-tea-factory.firebaseapp.com",
  projectId: "yakkalamulla-tea-factory",
  storageBucket: "yakkalamulla-tea-factory.firebasestorage.app",
  messagingSenderId: "26619543058",
  appId: "1:26619543058:web:ab658f2b3c0fcf9ddae2cb",
  measurementId: "G-38Z3GJPS9Y",
};

// Dev reload ekedi duplicate Firebase app initialize wena eka nawathwanawa.
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
