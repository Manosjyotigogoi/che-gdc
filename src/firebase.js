// Firebase configuration - Replace with your own credentials from Firebase Console
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAnfi5_XgfGfycCdGJ4YNVNmjGe0nzedHI",
  authDomain: "chegdc-8c849.firebaseapp.com",
  projectId: "chegdc-8c849",
  storageBucket: "chegdc-8c849.firebasestorage.app",
  messagingSenderId: "520261478048",
  appId: "1:520261478048:web:067dcf68862cb65e59cbc5",
  measurementId: "G-W98JF3Z6QX"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
