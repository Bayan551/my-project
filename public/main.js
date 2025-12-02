
import { auth } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const db = getFirestore();


async function fetchFeaturedJobs() {
  const jobList = document.getElementById("featured-jobs-list");
  if (!jobList) return; // Only run on pages that have the featured jobs element

  try {
    const url = new URL("https://skillbridge-omega.vercel.app/api/jobs");
    url.searchParams.append("query", "remote software developer");
    url.searchParams.append("num_pages", "1");

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API response error (status: ${response.status})`);
    }

    const result = await response.json();

    if (result.status === "OK" && result.data?.length > 0) {
      // Display the first 4 jobs as features
      displayFeaturedJobs(result.data.slice(0, 4));
    } else {
      throw new Error("No featured jobs found.");
    }
  } catch (error) {
    console.error("Failed to fetch featured jobs:", error);
    jobList.innerHTML = `<p class="error-text">Could not load featured jobs at the moment.</p>`;
  }
}

/**
 * @param {Array} jobs - An array of job objects from the JSearch API.
 */
function displayFeaturedJobs(jobs) {
  const jobList = document.getElementById("featured-jobs-list");
  jobList.innerHTML = ""; // Clear loading text

  jobs.forEach((job) => {
    const jobItem = document.createElement("div");
    jobItem.className = "job-item-featured"; // Use a specific class for homepage styling

    const title = document.createElement("h3");
    title.textContent = job.job_title || "No Title";

    const company = document.createElement("p");
    company.className = "job-company";
    company.textContent = `🏢 ${job.employer_name || "Unknown Company"}`;

    const locationText = `${job.job_city || ""} ${job.job_state || ""}, ${job.job_country || ""}`.replace(/ ,/g, "").trim();
    const location = document.createElement("p");
    location.className = "job-location";
    location.textContent = `📍 ${locationText || "Remote"}`;

    // In a real app, this link would go to a job details page
    const detailsLink = document.createElement("a");
    detailsLink.className = "job-apply-link-featured";
    detailsLink.href = job.job_apply_link || "#"; // Link to apply page
    detailsLink.textContent = "View Details ➔";
    detailsLink.target = "_blank";
    detailsLink.rel = "noopener noreferrer";

    jobItem.append(title, company, location, detailsLink);
    jobList.appendChild(jobItem);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const navbarHTML = await fetch("navbar.html").then((res) => res.text());
    document.getElementById("navbar-placeholder").innerHTML = navbarHTML;
    document.body.classList.add("auth-loading");

    // DOM references
    const authButtons = document.getElementById("authButtons");
    const userMenu = document.getElementById("userMenu");
    const logoutLink = document.getElementById("logoutLink");
    const mobileLogoutLink = document.getElementById("mobileLogoutLink");
    const mobileToggle = document.getElementById("mobileMenuToggle");
    const mobileMenu = document.getElementById("mobileMenu");
    const skillBtn = document.getElementById("skillAssessmentBtn");
    const loginModal = document.getElementById("loginModal");
    const goToLoginBtn = document.getElementById("goToLoginBtn");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const heroText = document.querySelector(".hero-subtext");
    const usernameSpan = document.querySelector(".username");
    const avatarImg = document.querySelector(".avatar");
    const mobileAuthLoggedOut = document.querySelector(".mobile-auth.logged-out");
    const mobileAuthLoggedIn = document.querySelector(".mobile-auth.logged-in");
    const mobileUsername = document.getElementById("mobileUsername");
    const mobileEmail = document.getElementById("mobileEmail");
    const mobileAvatar = document.getElementById("mobileAvatar");
    const userMenuToggle = document.getElementById("userMenuToggle");
    const dropdownMenu = document.getElementById("dropdownMenu");
    const userSkillsSpan = document.getElementById("userSkills");

    // Redirect unauthenticated users from skills page
    if (window.location.pathname.endsWith("skills.html")) {
      onAuthStateChanged(auth, (user) => {
        document.body.classList.remove("auth-loading");
        if (!user || user.isAnonymous) {
          window.location.href = "login.html";
        }
      });
    }

    // Dropdown toggle
    if (userMenuToggle && dropdownMenu) {
      userMenuToggle.addEventListener("click", () => {
        dropdownMenu.classList.toggle("active");
      });
      document.addEventListener("click", (e) => {
        if (!userMenu.contains(e.target)) {
          dropdownMenu.classList.remove("active");
        }
      });
    }

    // Mobile menu toggle
    if (mobileToggle && mobileMenu) {
      mobileToggle.addEventListener("click", () => {
        mobileMenu.classList.toggle("active");
      });
    }

    // Skill button modal logic
    if (skillBtn && loginModal && goToLoginBtn && closeModalBtn) {
      skillBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const currentUser = auth.currentUser;
        if (!currentUser || currentUser.isAnonymous) {
          loginModal.classList.remove("hidden");
        } else {
          window.location.href = "skills.html";
        }
      });

      goToLoginBtn.addEventListener("click", () => {
        window.location.href = "login.html";
      });

      closeModalBtn.addEventListener("click", () => {
        loginModal.classList.add("hidden");
      });
    }
    // Fetch homepage jobs
    fetchFeaturedJobs();

    // Auth listener
    onAuthStateChanged(auth, async (user) => {
      document.body.classList.remove("auth-loading");

      if (user && user.email && !user.isAnonymous) {
        const uid = user.uid;
        const userRef = doc(db, "users", uid);
        let userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          const defaultUsername = user.displayName?.toLowerCase().replace(/\s+/g, "") || "newuser";
          await setDoc(userRef, {
            name: user.displayName || "New User",
            email: user.email,
            avatar: user.photoURL || "user.png",
            username: defaultUsername,
            skills: [],
          });
          userSnap = await getDoc(userRef);
        }

        const profile = userSnap.data();

        // Get role either from Firestore or from custom claims
        let roleFromClaims = null;
        try {
          const idTokenResult = await user.getIdTokenResult();
          roleFromClaims = idTokenResult.claims.role || null;
        } catch (err) {
          console.warn("No custom claims found:", err.message);
        }

        profile.role = (profile.role || roleFromClaims || "student").toLowerCase().trim();


        updateUIForAuthState(user, profile);

        
        if (window.location.pathname === "/" || window.location.pathname === "/index.html") {
          const role = (profile.role || "student").toLowerCase().trim();
          console.log("🎯 Redirecting for role:", role);

          switch (profile.role) {
            case "admin":
              window.location.href = "admin-dashboard.html";
              break;
            case "instructor":
              window.location.href = "instructor-dashboard.html";
              break;
            case "recruiter":
              window.location.href = "recruiter-dashboard.html";
              break;
            case "student":
            default:
              window.location.href = "student-dashboard.html";
          }
        }
      } else {
        updateUIForAuthState(null);
      }
    });

    function updateUIForAuthState(user, profile = null) {
      const isLoggedIn = user && user.email && !user.isAnonymous;

      document.body.classList.toggle("logged-in", isLoggedIn);
      authButtons?.classList.toggle("hidden", isLoggedIn);
      userMenu?.classList.toggle("hidden", !isLoggedIn);
      mobileAuthLoggedOut?.classList.toggle("hidden", isLoggedIn);
      mobileAuthLoggedIn?.classList.toggle("hidden", !isLoggedIn);
      document.getElementById("getStartedBtn")?.classList.toggle("hidden", isLoggedIn);

      if (isLoggedIn && profile) {
        const navJobs = document.getElementById("navJobs");
        const mobileJobs = document.getElementById("mobileJobs");
        const navSkills = document.getElementById("navSkills");
        const mobileSkills = document.getElementById("mobileSkills");
        const dashboardLink = document.getElementById("dashboardLink");
        const mobileDashboardLink = document.getElementById("mobileDashboardLink");

        const role = profile.role || "student";
        console.log("🎭 Role:", role);

        switch (role) {
          case "instructor":
            navJobs?.style && (navJobs.style.display = "none");
            mobileJobs?.style && (mobileJobs.style.display = "none");
            navSkills?.style && (navSkills.style.display = "none");
            mobileSkills?.style && (mobileSkills.style.display = "none");
            dashboardLink?.setAttribute("href", "instructor-dashboard.html");
            mobileDashboardLink?.setAttribute("href", "instructor-dashboard.html");
            break;
          case "recruiter":
            navSkills?.style && (navSkills.style.display = "none");
            mobileSkills?.style && (mobileSkills.style.display = "none");
            dashboardLink?.setAttribute("href", "recruiter-dashboard.html");
            mobileDashboardLink?.setAttribute("href", "recruiter-dashboard.html");
            break;
          case "admin":
            dashboardLink?.setAttribute("href", "admin-dashboard.html");
            mobileDashboardLink?.setAttribute("href", "admin-dashboard.html");
            break;
          case "student":
          default:
            // Students see everything
            break;
        }

        sessionStorage.setItem("username", profile.username);
        sessionStorage.setItem("avatar", profile.avatar);

        usernameSpan.textContent = profile.username;
        avatarImg.src = profile.avatar;

        mobileUsername.textContent = profile.username;
        mobileEmail.textContent = profile.email;
        mobileAvatar.src = profile.avatar;

        if (userSkillsSpan && profile.skills?.length) {
          userSkillsSpan.textContent = profile.skills.join(", ");
        }
      } else {
        sessionStorage.removeItem("username");
        sessionStorage.removeItem("avatar");

        usernameSpan.textContent = "";
        avatarImg.src = "";

        mobileUsername.textContent = "";
        mobileEmail.textContent = "";
        mobileAvatar.src = "";

        if (userSkillsSpan) {
          userSkillsSpan.textContent = "";
        }
      }
    }

    [logoutLink, mobileLogoutLink].forEach((link) => {
      link?.addEventListener("click", async (e) => {
        e.preventDefault();
        await signOut(auth);
        window.location.href = "index.html";
      });
    });

    if (heroText) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      }, { threshold: 0.5 });

      observer.observe(heroText);
    }
  } catch (error) {
    console.error("Error loading navbar or initializing app:", error);
  }

  const preloader = document.getElementById("preloader");
  if (preloader) {
    preloader.style.transition = "opacity 1s ease";
    setTimeout(() => {
      preloader.style.opacity = "0";
      setTimeout(() => {
        preloader.style.display = "none";
      }, 1000);
    }, 3000);
  }
});
