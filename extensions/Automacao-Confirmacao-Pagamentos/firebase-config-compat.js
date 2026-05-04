// Firebase Configuration (Compat SDK) - para uso em content scripts sem bundler
const firebaseConfig = {
  apiKey: "AIzaSyABLcKkwC5xxTF_E9nwPKMw71INTPEWNDU",
  authDomain: "inovalloha.firebaseapp.com",
  projectId: "inovalloha",
  storageBucket: "inovalloha.firebasestorage.app",
  messagingSenderId: "872796515524",
  appId: "1:872796515524:web:ca6f1ff37e00c9d2a32d91"
};

// Inicializar Firebase (evitar inicialização dupla)
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Expor instâncias globalmente para uso nos outros scripts
window.firebaseAuth = firebase.auth();
window.firebaseFirestore = firebase.firestore();

console.log('✅ Firebase inicializado (compat SDK)');
