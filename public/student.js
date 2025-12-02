import { auth, db } from "../firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", async () => {
  if (!auth.currentUser) return;

  const uid = auth.currentUser.uid;
  const courseList = document.getElementById("coursesList");
  const jobList = document.getElementById("jobsList");

  // Fetch enrolled courses
  const coursesRef = collection(db, "enrollments");
  const enrolled = query(coursesRef, where("studentId", "==", uid));
  const snap = await getDocs(enrolled);
  courseList.innerHTML = "";
  snap.forEach(doc => {
    const c = doc.data();
    courseList.innerHTML += `<p>${c.courseTitle}</p>`;
  });

  // Fetch jobs (mock or Firestore "jobs")
  const jobsRef = collection(db, "jobs");
  const jobsSnap = await getDocs(jobsRef);
  jobList.innerHTML = "";
  jobsSnap.forEach(doc => {
    const j = doc.data();
    jobList.innerHTML += `<p><strong>${j.title}</strong> - ${j.company}</p>`;
  });
});
