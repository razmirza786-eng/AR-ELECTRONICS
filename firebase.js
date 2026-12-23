
// AR Electronics Firebase connection
// Firebase project: ar-electronics-6e592
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD7lrAQemqFZ7pJ3JnlYJPOhz5nuOgoay8",
  authDomain: "ar-electronics-6e592.firebaseapp.com",
  projectId: "ar-electronics-6e592",
  storageBucket: "ar-electronics-6e592.firebasestorage.app",
  messagingSenderId: "654475762656",
  appId: "1:654475762656:web:258d46d812cf3049cbe985",
  measurementId: "G-30ZN8W3N05"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
