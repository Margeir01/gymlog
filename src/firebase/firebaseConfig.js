// src/firebase/firebaseConfig.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { initializeFirestore } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

// Replace this with your own Firebase config
export const firebaseConfig = {
    apiKey: "AIzaSyDQJ5d5vtB3ujwjLSTl1USQP_GWPWdBZMQ",
    authDomain: "gymlog-d9253.firebaseapp.com",
    projectId: "gymlog-d9253",
    storageBucket: "gymlog-d9253.firebasestorage.app",
    messagingSenderId: "94697542220",
    appId: "1:94697542220:web:371fa23cd8ce8c224c1ae9",
    measurementId: "G-VTZG6P7HXQ"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firebase services
const auth = getAuth(app);
const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
  useFetchStreams: false
});

// Export so other files can use them
export { app, auth, db };
