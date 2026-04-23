// Firebase configuration
// ==========================================================
// SETUP INSTRUCTIONS:
// 1. Go to https://console.firebase.google.com
// 2. Create a new project → Enable Realtime Database
// 3. In Project Settings → General → "Your apps" → Add Web App
// 4. Copy the firebaseConfig object and paste it below
// 5. In Realtime Database Rules, temporarily set:
//    { "rules": { ".read": true, ".write": true } }
// ==========================================================

import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, push, serverTimestamp } from 'firebase/database';

// ⚠️  Replace with your own Firebase credentials
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

let app, database;
let firebaseAvailable = false;

try {
  app = initializeApp(firebaseConfig);
  database = getDatabase(app);

  // Test connection (don't throw here, just flag)
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey === 'YOUR_API_KEY') {
    console.warn('[Firebase] Using demo mode — configure firebase.js with real credentials');
    firebaseAvailable = false;
  } else {
    firebaseAvailable = true;
  }
} catch (e) {
  console.error('[Firebase] Init failed:', e);
  firebaseAvailable = false;
}

export { database, ref, onValue, set, push, serverTimestamp, firebaseAvailable };
