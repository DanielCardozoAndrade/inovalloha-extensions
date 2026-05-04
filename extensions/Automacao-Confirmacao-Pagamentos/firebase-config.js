// Firebase Configuration for Sydle One Invoice Automation
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyABLcKkwC5xxTF_E9nwPKMw71INTPEWNDU",
  authDomain: "inovalloha.firebaseapp.com",
  databaseURL: "https://inovalloha-default-rtdb.firebaseio.com",
  projectId: "inovalloha",
  storageBucket: "inovalloha.firebasestorage.app",
  messagingSenderId: "872796515524",
  appId: "1:872796515524:web:ca6f1ff37e00c9d2a32d91",
  measurementId: "G-XLY30B4VCF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

export { app, auth, database, firebaseConfig };
