import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";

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

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
