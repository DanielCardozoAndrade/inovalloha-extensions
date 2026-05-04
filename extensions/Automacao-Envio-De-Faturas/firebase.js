const firebaseConfig = {
  apiKey: "AIzaSyABLcKkwC5xxTF_E9nwPKMw71INTPEWNDU",
  authDomain: "inovalloha.firebaseapp.com",
  projectId: "inovalloha",
  storageBucket: "inovalloha.firebasestorage.app",
  messagingSenderId: "872796515524",
  appId: "1:872796515524:web:ca6f1ff37e00c9d2a32d91",
  measurementId: "G-XLY30B4VCF"
};

// Inicializa Firebase v8 global
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
