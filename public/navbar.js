// navbar.js
import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// 1️⃣ Load navbar.html into the placeholder
async function loadNavbar() {
    const placeholder = document.getElementById("navbar-placeholder");
    if (!placeholder) return;

    try {
        const res = await fetch("navbar.html");
        const html = await res.text();
        placeholder.innerHTML = html;
        initNavbarLogic();
    } catch (err) {
        console.error("Failed to load navbar:", err);
    }
}

// 2️⃣ Handle user login state
async function initNavbarLogic() {
    const authButtons = document.querySelectorAll(".logged-out");
    const userMenus = document.querySelectorAll(".logged-in");
    const navJobs = document.querySelectorAll('a[href="jobs.html"]');
    const navSkills = document.querySelectorAll('a[href="skills.html"]');
    const dashboardLink = document.querySelectorAll('a[href="dashboard.html"]');

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            authButtons.forEach(el => el.classList.remove("hidden"));
            userMenus.forEach(el => el.classList.add("hidden"));
            return;
        }

        // Logged in
        authButtons.forEach(el => el.classList.add("hidden"));
        userMenus.forEach(el => el.classList.remove("hidden"));

        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        const role = snap.data()?.role || "student";

        const usernameSpans = document.querySelectorAll(".username");
        usernameSpans.forEach(span => span.textContent = snap.data()?.name || user.email.split("@")[0]);

        // 3️⃣ Show/hide based on role
        if (role === "student") {
            // Full nav (Skills, Jobs visible)
        }
        else if (role === "instructor") {
            navSkills.forEach(el => el.style.display = "none");
            navJobs.forEach(el => el.style.display = "none");
            dashboardLink.forEach(el => el.href = "instructor-dashboard.html");
        }
        else if (role === "recruiter") {
            navSkills.forEach(el => el.style.display = "none");
            dashboardLink.forEach(el => el.href = "recruiter-dashboard.html");
        }
        else if (role === "admin") {
            // Admin can see everything but link to admin dashboard
            dashboardLink.forEach(el => el.href = "admin-dashboard.html");
        }

        // 4️⃣ Logout handler
        document.querySelectorAll("#logoutLink, #mobileLogoutLink").forEach(link => {
            link.addEventListener("click", async (e) => {
                e.preventDefault();
                await signOut(auth);
                window.location.href = "index.html";
            });
        });
    });

    // 5️⃣ Mobile menu toggle
    const mobileToggle = document.getElementById("mobileMenuToggle");
    const mobileMenu = document.getElementById("mobileMenu");
    if (mobileToggle && mobileMenu) {
        mobileToggle.addEventListener("click", () => {
            mobileMenu.classList.toggle("hidden");
        });
    }
}

loadNavbar();
