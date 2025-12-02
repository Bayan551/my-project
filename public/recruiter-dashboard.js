// recruiter-dashboard.js
import { auth } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const db = getFirestore();

document.addEventListener("DOMContentLoaded", () => {
  const jobsList = document.getElementById("jobsList");
  const applicantsList = document.getElementById("applicantsList");
  const logoutLink = document.getElementById("logoutLink");
  const mobileLogoutLink = document.getElementById("mobileLogoutLink");

  // --- Auth listener ---
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      // Redirect to login if not logged in
      window.location.href = "login.html";
      return;
    }

    // Only recruiters can access this page
    const userRef = doc(db, "users", user.uid);
    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (err) {
      console.error("Firestore error:", err.message);
      return;
    }

    if (!userSnap.exists()) {
      console.error("User document not found");
      return;
    }

    const profile = userSnap.data();
    if ((profile.role || "student").toLowerCase() !== "recruiter") {
      alert("Access denied. Recruiters only.");
      window.location.href = "index.html";
      return;
    }

    // --- Load posted jobs ---
    loadPostedJobs(user.uid);

    // --- Logout handlers ---
    [logoutLink, mobileLogoutLink].forEach((link) => {
      link?.addEventListener("click", async (e) => {
        e.preventDefault();
        await signOut(auth);
        window.location.href = "index.html";
      });
    });
  });

  // --- Load recruiter posted jobs ---
  async function loadPostedJobs(uid) {
    if (!jobsList) return;

    jobsList.innerHTML = "Loading jobs...";
    try {
      const jobsCol = collection(db, "jobs");
      const jobsSnapshot = await getDocs(jobsCol);
      const jobs = jobsSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(job => job.recruiterId === uid); // Only recruiter’s jobs

      if (!jobs.length) {
        jobsList.innerHTML = "<p>No jobs posted yet.</p>";
        return;
      }

      jobsList.innerHTML = ""; // clear placeholder
      jobs.forEach(job => {
        const jobDiv = document.createElement("div");
        jobDiv.innerHTML = `
          <h3>${job.title || "Untitled Job"}</h3>
          <p>🏢 ${job.company || "Unknown Company"}</p>
          <p>📍 ${job.location || "Remote"}</p>
          <a href="jobs.html?id=${job.id}" target="_blank" rel="noopener noreferrer">View Details ➔</a>
        `;
        jobsList.appendChild(jobDiv);
      });

    } catch (err) {
      console.error("Error loading jobs:", err.message);
      jobsList.innerHTML = "<p>Could not load jobs. Please try again later.</p>";
    }
  }

  // --- Load applicants when a job is clicked ---
  async function loadApplicants(jobId) {
    if (!applicantsList) return;

    applicantsList.innerHTML = "Loading applicants...";
    try {
      const applicantsCol = collection(db, "jobs", jobId, "applicants");
      const applicantsSnap = await getDocs(applicantsCol);
      const applicants = applicantsSnap.docs.map(doc => doc.data());

      if (!applicants.length) {
        applicantsList.innerHTML = "<p>No applicants for this job yet.</p>";
        return;
      }

      applicantsList.innerHTML = "";
      applicants.forEach(app => {
        const appDiv = document.createElement("div");
        appDiv.innerHTML = `
          <p>👤 ${app.name || "Unknown Applicant"}</p>
          <p>📧 ${app.email || "No Email"}</p>
        `;
        applicantsList.appendChild(appDiv);
      });

    } catch (err) {
      console.error("Error loading applicants:", err.message);
      applicantsList.innerHTML = "<p>Cannot load applicants. Check permissions.</p>";
    }
  }

  // Optional: click handler to load applicants
  jobsList?.addEventListener("click", (e) => {
    const jobCard = e.target.closest("div");
    if (jobCard) {
      const jobId = jobCard.querySelector("a")?.href.split("id=")[1];
      if (jobId) loadApplicants(jobId);
    }
  });
});
