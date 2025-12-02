import { auth } from "./firebase.js";
import {
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const db = getFirestore();
const uploadBtn = document.getElementById("uploadBtn");
const currentAvatar = document.getElementById("currentAvatar");
const navbarPlaceholder = document.getElementById("navbar-placeholder");

// Load navbar HTML
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const navbarHTML = await fetch("navbar.html").then((res) => res.text());
    navbarPlaceholder.innerHTML = navbarHTML;
  } catch (err) {
    console.error("Failed to load navbar:", err);
  }
});

// Handle authentication state
onAuthStateChanged(auth, (user) => {
  document.body.classList.remove("auth-loading");

  if (!user) {
    alert("You must be signed in to update your profile picture.");
    window.location.href = "index.html";
    return;
  }

  // Show current avatar or fallback
  currentAvatar.src = user.photoURL || "user.png";

  // Upload button click handler
  uploadBtn.addEventListener("click", () => {
    cloudinary.openUploadWidget(
      {
        cloudName: "dc3nhgjiw", // Replace with your Cloudinary cloud name
        uploadPreset: "unsigned_preset", // Replace with your actual preset
        sources: ["local", "url", "camera"],
        multiple: false,
        cropping: true,
        folder: "avatars",
        maxFileSize: 1_000_000, // 1MB
        clientAllowedFormats: ["jpg", "png", "webp"]
      },
      async (error, result) => {
        if (error) {
          console.error("Upload error:", error);
          alert("Upload failed. Please try again.");
          return;
        }

        if (result.event === "success") {
          const imageUrl = result.info.secure_url;

          // Disable button during update
          uploadBtn.disabled = true;
          uploadBtn.textContent = "Updating...";

          try {
            // Update Firebase Auth profile
            await updateProfile(user, { photoURL: imageUrl });

            // Update Firestore user document
            const userRef = doc(db, "users", user.uid);
            await setDoc(userRef, { avatar: imageUrl }, { merge: true });

            // Update avatar preview
            currentAvatar.src = imageUrl;
            alert("✅ Profile picture updated!");
          } catch (err) {
            console.error("Update failed:", err);
            alert("Something went wrong while saving your profile.");
          } finally {
            uploadBtn.disabled = false;
            uploadBtn.textContent = "Upload New Photo";
          }
        }
      }
    );
  });
});
