import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

/**
 * Firebase Configuration
 * Ganti nilai-nilai ini dengan config dari Firebase Console
 * 
 * Cara mendapatkan config:
 * 1. Buka Firebase Console (https://console.firebase.google.com)
 * 2. Pilih project kamu
 * 3. Project Settings > General > Your apps
 * 4. Copy firebaseConfig object
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyExample123",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "your-app.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "your-project-id",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "your-project.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abc123"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Google Auth Provider untuk login dengan Google
export const googleProvider = new GoogleAuthProvider();

// Set custom parameters (opsional)
googleProvider.setCustomParameters({
  prompt: 'select_account' // Selalu tampilkan pemilihan akun
});
