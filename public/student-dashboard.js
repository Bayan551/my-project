// student-dashboard.js
import { auth } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const db = getFirestore();

document.addEventListener("DOMContentLoaded", () => {
    const coursesList = document.getElementById("courseList");
    const jobsList = document.getElementById("JobList");
    const applicationsList = document.getElementById("jobApplicationList");
    const achievementsList = document.getElementById("achievementList");
    const logoutLink = document.getElementById("logoutLink");
    const mobileLogoutLink = document.getElementById("mobileLogoutLink");

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "login.html";
            return;
        }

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

        // --- Load Courses ---
        loadCourses(user.uid);

        // --- Load Recommended Jobs ---
        loadRecommendedJobs(user.uid);

        // --- Load Job Applications ---
        loadJobApplications(user.uid);

        // --- Load Achievements ---
        loadAchievements(user.uid);

        // --- Logout handlers ---
        [logoutLink, mobileLogoutLink].forEach((link) => {
            link?.addEventListener("click", async (e) => {
                e.preventDefault();
                await signOut(auth);
                window.location.href = "index.html";
            });
        });
    });

    async function loadCourses(uid) {
        if (!coursesList) return;
        coursesList.innerHTML = "Loading courses...";
        try {
            const coursesCol = collection(db, "users", uid, "courses");
            const coursesSnap = await getDocs(coursesCol);
            const courses = coursesSnap.docs.map(doc => doc.data());

            if (!courses.length) {
                coursesList.innerHTML = "<p>You haven’t enrolled in any courses yet.</p>";
                return;
            }

            coursesList.innerHTML = "";
            courses.forEach(course => {
                const div = document.createElement("div");
                div.innerHTML = `<p>📚 ${course.name || "Unnamed Course"}</p>`;
                coursesList.appendChild(div);
            });

        } catch (err) {
            console.error("Error loading courses:", err.message);
            coursesList.innerHTML = "<p>Could not load courses.</p>";
        }
    }

    async function loadRecommendedJobs(uid) {
        if (!jobsList) return;
        jobsList.innerHTML = "Loading jobs...";
        try {
            const jobsCol = collection(db, "recommendedJobs");
            const jobsSnap = await getDocs(jobsCol);
            const jobs = jobsSnap.docs.map(doc => doc.data());

            if (!jobs.length) {
                jobsList.innerHTML = "<p>No recommended jobs at the moment.</p>";
                return;
            }

            jobsList.innerHTML = "";
            jobs.forEach(job => {
                const div = document.createElement("div");
                div.innerHTML = `
          <h3>${job.title || "Job Title"}</h3>
          <p>🏢 ${job.company || "Unknown Company"}</p>
          <p>📍 ${job.location || "Remote"}</p>
          <a href="${job.applyLink || "#"}" class="student-dash-btn" target="_blank" rel="noopener noreferrer">Apply</a>
        `;
                jobsList.appendChild(div);
            });

        } catch (err) {
            console.error("Error loading jobs:", err.message);
            jobsList.innerHTML = "<p>Could not load jobs.</p>";
        }
    }

    async function loadJobApplications(uid) {
        if (!applicationsList) return;
        applicationsList.innerHTML = "Loading applications...";
        try {
            const appsCol = collection(db, "users", uid, "applications");
            const appsSnap = await getDocs(appsCol);
            const applications = appsSnap.docs.map(doc => doc.data());

            if (!applications.length) {
                applicationsList.innerHTML = "<p>No job applications yet.</p>";
                return;
            }

            applicationsList.innerHTML = "";
            applications.forEach(app => {
                const div = document.createElement("div");
                div.innerHTML = `
          <p>📝 ${app.jobTitle || "Unknown Job"}</p>
          <p>📅 Applied on: ${app.appliedAt?.toDate?.() || "Unknown Date"}</p>
        `;
                applicationsList.appendChild(div);
            });

        } catch (err) {
            console.error("Error loading applications:", err.message);
            applicationsList.innerHTML = "<p>Cannot load applications. Check permissions.</p>";
        }
    }

    async function loadAchievements(uid) {
        if (!achievementsList) return;
        achievementsList.innerHTML = "Loading achievements...";
        try {
            const achievementsCol = collection(db, "users", uid, "achievements");
            const achSnap = await getDocs(achievementsCol);
            const achievements = achSnap.docs.map(doc => doc.data());

            if (!achievements.length) {
                achievementsList.innerHTML = "<p>No achievements yet.</p>";
                return;
            }

            achievementsList.innerHTML = "";
            achievements.forEach(ach => {
                const div = document.createElement("div");
                div.innerHTML = `
          <p>🏅 ${ach.title || "Achievement"}</p>
          <p>${ach.description || ""}</p>
        `;
                achievementsList.appendChild(div);
            });

        } catch (err) {
            console.error("Error loading achievements:", err.message);
            achievementsList.innerHTML = "<p>Cannot load achievements. Check permissions.</p>";
        }
    }
});
