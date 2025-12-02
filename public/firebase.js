// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";


// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCKLNRCGu00QZ4OynhRvNGyHvbLKIMXib0",
  authDomain: "skillbridge-8eedc.firebaseapp.com",
  databaseURL: "https://skillbridge-8eedc-default-rtdb.firebaseio.com",
  projectId: "skillbridge-8eedc",
  storageBucket: "skillbridge-8eedc.firebasestorage.app",
  messagingSenderId: "240475842172",
  appId: "1:240475842172:web:b14b1810a1fc1bdf304bf9",
  measurementId: "G-S01KFF6RDP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage };

