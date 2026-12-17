
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC17vzjPtmmmsHH6gzVdS7bGqXfP_-EB6U",
  authDomain: "agro-ai-eb394.firebaseapp.com",
  projectId: "agro-ai-eb394",
  storageBucket: "agro-ai-eb394.firebasestorage.app",
  messagingSenderId: "375117502917",
  appId: "1:375117502917:web:03843a76bd495c471fd3ac"
};

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
