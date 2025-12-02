// role-redirect.js
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (!snap.exists()) return;

    const { role } = snap.data();

    // Dashboard mapping
    const dashboards = {
      student: "student-dashboard.html",
      instructor: "instructor-dashboard.html",
      recruiter: "recruiter-dashboard.html",
      admin: "admin-dashboard.html",
    };

    const target = dashboards[role] || "student-dashboard.html";
    const current = window.location.pathname.split("/").pop();

    // Redirect if not already on that dashboard
    if (current !== target) {
      window.location.href = target;
    }
  } catch (err) {
    console.error("Redirect error:", err);
  }
});
