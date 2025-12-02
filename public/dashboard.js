import { auth } from "./firebase.js";
import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    updateDoc,
    collection,
    onSnapshot,
    arrayUnion
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";
import Chart from "https://cdn.jsdelivr.net/npm/chart.js";

const db = getFirestore();
const storage = getStorage();

const showToast = (message, type = "info") => {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast ${type}`;
    setTimeout(() => toast.classList.add("hidden"), 3000);
};

document.addEventListener("DOMContentLoaded", async () => {
    const navbarHTML = await fetch("navbar.html").then(res => res.text());
    document.getElementById("navbar-placeholder").innerHTML = navbarHTML;

    const dashboardUsername = document.getElementById("dashboardUsername");
    const dashboardAvatar = document.getElementById("dashboardAvatar");
    const dashboardEmail = document.getElementById("dashboardEmail");
    const dashboardSkills = document.getElementById("dashboardSkills");
    const dashboardLastLogin = document.getElementById("dashboardLastLogin");
    const quickLinks = document.getElementById("quickLinksList");
    const suggestedSkills = document.getElementById("suggestedSkills");
    const notificationList = document.getElementById("notificationList");
    const avatarUpload = document.getElementById("avatarUpload");

    const continueCard = document.getElementById("continue-card");
    const favoritesGrid = document.getElementById("favorites-grid");
    const recommendGrid = document.getElementById("recommend-grid");

    onAuthStateChanged(auth, async (user) => {
        document.body.classList.remove("auth-loading");

        if (!user || !user.email || user.isAnonymous) {
            window.location.href = "index.html";
            return;
        }

        const uid = user.uid;
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            showToast("No profile found.", "error");
            return;
        }

        const profile = userSnap.data();

        dashboardUsername.textContent = profile.username || "User";
        dashboardAvatar.src = profile.avatar || "user.png";
        dashboardAvatar.removeAttribute("hidden");
        dashboardEmail.textContent = profile.email || "—";

        const skills = profile.skills || [];
        dashboardSkills.innerHTML = skills.length
            ? skills.map(skill => `<span class="badge">${skill}</span>`).join(" ")
            : "—";

        const lastLogin = user.metadata?.lastSignInTime;
        dashboardLastLogin.textContent = lastLogin ? new Date(lastLogin).toLocaleString() : "—";

        if (profile.role === "admin") {
            const adminLink = document.createElement("li");
            adminLink.innerHTML = `<a href="admin.html">Admin Panel</a>`;
            quickLinks.appendChild(adminLink);
        }

        if (skills.length) {
            const ctx = document.getElementById("skillsChart").getContext("2d");
            new Chart(ctx, {
                type: "bar",
                data: {
                    labels: skills,
                    datasets: [{
                        label: "Skill Proficiency",
                        data: skills.map(() => Math.floor(Math.random() * 100)),
                        backgroundColor: "#3b82f6"
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 100
                        }
                    }
                }
            });
        }

        // Suggested Skills (AI-powered mockup)
        const allSkills = ["React", "Node.js", "Python", "UI/UX", "Firebase", "Docker", "TypeScript"];
        const suggested = allSkills.filter(skill => !skills.includes(skill)).slice(0, 3);
        suggestedSkills.innerHTML = suggested.map(skill => `<li>${skill}</li>`).join("");

        // Real-time Notifications
        const notifRef = collection(db, "users", uid, "notifications");
        onSnapshot(notifRef, (snapshot) => {
            notificationList.innerHTML = "";
            snapshot.forEach(doc => {
                const notif = doc.data();
                const li = document.createElement("li");
                li.textContent = notif.message;
                notificationList.appendChild(li);
            });
        });

        // Avatar Upload
        avatarUpload.addEventListener("change", async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const storageRef = ref(storage, `avatars/${uid}`);
            await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(storageRef);

            await updateDoc(userRef, { avatar: downloadURL });
            dashboardAvatar.src = downloadURL;
            showToast("Avatar updated!", "success");
        });

        // Personalized Skill Cards
        if (continueCard && profile.preferences?.lastSkill) {
            await renderSkillCard("continue-card", profile.preferences.lastSkill);
        }

        if (favoritesGrid && profile.favorites?.length) {
            for (const skillId of profile.favorites) {
                await renderSkillCard("favorites-grid", skillId);
            }
        }

        if (recommendGrid && profile.assessment) {
            const recommended = getRecommendations(profile.assessment);
            for (const skillId of recommended) {
                await renderSkillCard("recommend-grid", skillId);
            }
        }
    });
});

// Render a skill card with full details
async function renderSkillCard(containerId, skillId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const skillRef = doc(db, "skills", skillId);
    const skillSnap = await getDoc(skillRef);
    if (!skillSnap.exists()) return;

    const skill = skillSnap.data();

    const card = document.createElement("div");
    card.className = "skill-card";
    card.innerHTML = `
        <h3>${skill.ti || skill.id}</h3>
        <p><strong>Category:</strong> ${skill.category}</p>
        <p><strong>Level:</strong> ${skill.level}</p>
        <p>${skill.description}</p>
        <button onclick="favoriteSkill('${skill.id}')">❤️ Favorite</button>
    `;
    container.appendChild(card);
}

// Add a skill to user's favorites
async function favoriteSkill(skillId) {
    const uid = auth.currentUser.uid;
    const userRef = doc(db, "users", uid);
    await updateDoc(userRef, {
        favorites: arrayUnion(skillId)
    });
    showToast(`Added ${skillId} to favorites!`, "success");
}

// Recommend skills based on assessment
function getRecommendations(assessment) {
    const recs = [];
    if (assessment.javascript === "intermediate") recs.push("react-intro");
    if (assessment.dataAnalysis === "some") recs.push("sql-database");
    return recs;
}
