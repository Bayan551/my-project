import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const postJobForm = document.getElementById("postJobForm");
const statusMsg = document.getElementById("statusMsg");
const backBtn = document.getElementById("backBtn");

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
  } else {
    currentUser = user;
  }
});

postJobForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const company = document.getElementById("company").value.trim();
  const location = document.getElementById("location").value.trim();
  const description = document.getElementById("description").value.trim();

  if (!title || !company || !location || !description) {
    statusMsg.textContent = "⚠️ Please fill in all fields.";
    return;
  }

  try {
    await addDoc(collection(db, "jobs"), {
      title,
      company,
      location,
      description,
      recruiterId: currentUser.uid,
      createdAt: serverTimestamp(),
      status: "open",
    });

    statusMsg.textContent = "✅ Job posted successfully!";
    postJobForm.reset();

    setTimeout(() => {
      window.location.href = "recruiter-dashboard.html";
    }, 1000);
  } catch (error) {
    console.error("Error posting job:", error);
    statusMsg.textContent = "❌ Failed to post job. Try again.";
  }
});

backBtn.addEventListener("click", () => {
  window.location.href = "recruiter-dashboard.html";
});
