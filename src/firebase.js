import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCC0ufZXc43XD-yWMK6P8DMiGwqIIAo1ag",
  authDomain: "public-chatroom-b33ff.firebaseapp.com",
  projectId: "public-chatroom-b33ff",
  storageBucket: "public-chatroom-b33ff.firebasestorage.app",
  messagingSenderId: "354971238705",
  appId: "1:354971238705:web:3d3de9f1d7150fc7823010",
  measurementId: "G-NY9VENQL2V"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
