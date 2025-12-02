import { auth } from "./firebase.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";

const db = getFirestore();
const storage = getStorage();

document.addEventListener("DOMContentLoaded", async () => {
  const navbarHTML = await fetch("navbar.html").then((res) => res.text());
  document.getElementById("navbar-placeholder").innerHTML = navbarHTML;

  const profileUsername = document.getElementById("profileUsername");
  const profileAvatar = document.getElementById("profileAvatar");
  const profileEmail = document.getElementById("profileEmail");
  const profileSkills = document.getElementById("profileSkills");
  const profileBio = document.getElementById("profileBio");
  const profileLocation = document.getElementById("profileLocation");
  const profileWebsite = document.getElementById("profileWebsite");

  const usernameInput = document.getElementById("usernameInput");
  const skillsInput = document.getElementById("skillsInput");
  const bioInput = document.getElementById("bioInput");
  const locationInput = document.getElementById("locationInput");
  const websiteInput = document.getElementById("websiteInput");
  const avatarInput = document.getElementById("avatarInput");

  const profileForm = document.getElementById("profileForm");
  const saveStatus = document.getElementById("saveStatus");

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
      console.warn("No profile found.");
      return;
    }

    const profile = userSnap.data();

    profileUsername.textContent = profile.username || "User";
    profileAvatar.src = profile.avatar || "user.png";
    profileAvatar.removeAttribute("hidden");
    profileEmail.textContent = profile.email || "—";
    profileSkills.textContent = profile.skills?.join(", ") || "—";
    profileBio.textContent = profile.bio || "—";
    profileLocation.textContent = profile.location || "—";
    profileWebsite.href = profile.website || "#";
    profileWebsite.textContent = profile.website || "—";

    usernameInput.value = profile.username || "";
    skillsInput.value = profile.skills?.join(", ") || "";
    bioInput.value = profile.bio || "";
    locationInput.value = profile.location || "";
    websiteInput.value = profile.website || "";
  });

  profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const newUsername = usernameInput.value.trim();
    const newSkills = skillsInput.value.split(",").map(s => s.trim()).filter(Boolean);
    const bio = bioInput.value.trim();
    const location = locationInput.value.trim();
    const website = websiteInput.value.trim();

    const user = auth.currentUser;
    if (!user) return;

    const userRef = doc(db, "users", user.uid);
    const updates = {
      username: newUsername,
      skills: newSkills,
      bio,
      location,
      website
    };

    // 🖼 Handle avatar upload
    if (avatarInput.files.length > 0) {
      const file = avatarInput.files[0];

      if (file.size > 2 * 1024 * 1024) {
        alert("File too large! Max 2MB.");
        return;
      }

      const avatarRef = ref(storage, `avatars/${user.uid}/${file.name}`);
      await uploadBytes(avatarRef, file);
      const avatarURL = await getDownloadURL(avatarRef);
      updates.avatar = avatarURL;

      profileAvatar.src = avatarURL;
      profileAvatar.removeAttribute("hidden");
    }

    await setDoc(userRef, updates, { merge: true });

    profileUsername.textContent = newUsername;
    profileSkills.textContent = newSkills.join(", ");
    profileBio.textContent = bio;
    profileLocation.textContent = location;
    profileWebsite.href = website;
    profileWebsite.textContent = website;

    saveStatus.textContent = "✅ Profile updated!";
  });
});
