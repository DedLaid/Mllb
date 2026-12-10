const CDN = "https://www.gstatic.com" + "/firebasejs/13.4.0/";

const { initializeApp } = await import(CDN + "firebase-app.js");
const { getAuth } = await import(CDN + "firebase-auth.js");
const { getFirestore } = await import(CDN + "firebase-firestore.js");

const firebaseConfig = {
  apiKey: "AIzaSyCmJgX4nkMGDTpXw_dLXBsdBW8HYDfyNuQ",
  authDomain: "mlbb-codex" + ".firebaseapp.com",
  projectId: "mlbb-codex",
  storageBucket: "mlbb-codex.firebasestorage.app",
  messagingSenderId: "404722833362",
  appId: "1:404722833362:web:d0562e095eb70281229a0b"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
