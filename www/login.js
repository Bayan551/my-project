// --- Firebase imports ---
import { auth } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  GithubAuthProvider
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// --- Init Firestore ---
const db = getFirestore();

// --- Store User in Firestore ---
// --- Store User in Firestore ---
async function storeUser(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const defaultUsername = (user.displayName || "newuser")
      .toLowerCase()
      .replace(/\s+/g, "");

    await setDoc(userRef, {
      name: user.displayName || "New User",
      email: user.email,
      avatar: user.photoURL || "user.png",
      username: defaultUsername,
      provider: user.providerData[0]?.providerId || "password",
      skills: []
    });
    console.log("New user created:", user.uid);
  } else {
    console.log("User already exists:", user.uid);
  }
}


document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("form");
  const email = document.getElementById("email-input");
  const password = document.getElementById("password-input");
  const errorMessage = document.getElementById("error-message");
  const googleBtn = document.getElementById("google-login");
  const githubBtn = document.getElementById("github-login");

  // --- Handle OAuth Redirect Results ---
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      await storeUser(result.user);
      localStorage.setItem("displayName", result.user.displayName || "New User");
      window.location.href = "index.html";
    }
  } catch (error) {
    console.error("OAuth redirect error:", error);
  }

  // --- Email/Password Login ---
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      errorMessage.style.display = "none";
      email.parentElement.classList.remove("incorrect");
      password.parentElement.classList.remove("incorrect");

      let errors = [];
      if (!email.value) { errors.push("Email is required"); email.parentElement.classList.add("incorrect"); }
      if (!password.value) { errors.push("Password is required"); password.parentElement.classList.add("incorrect"); }

      if (errors.length > 0) {
        errorMessage.innerHTML = errors.join("<br>");
        errorMessage.style.display = "block";
        return;
      }

      try {
        const userCredential = await signInWithEmailAndPassword(auth, email.value, password.value);
        await storeUser(userCredential.user);
        localStorage.setItem("displayName", userCredential.user.displayName || "New User");
        window.location.href = "index.html";
      } catch (error) {
        errorMessage.innerHTML = error.message;
        errorMessage.style.display = "block";
      }
    });
  }

  // --- Input cleanup ---
  [email, password].forEach(input => {
    input.addEventListener("input", () => {
      input.parentElement.classList.remove("incorrect");
      errorMessage.style.display = "none";
    });
  });

  // --- Google Login ---
  if (googleBtn) {
    googleBtn.addEventListener("click", () => {
      const provider = new GoogleAuthProvider();
      signInWithRedirect(auth, provider);
    });
  }

  // --- GitHub Login ---
  if (githubBtn) {
    githubBtn.addEventListener("click", () => {
      const provider = new GithubAuthProvider();
      signInWithRedirect(auth, provider);
    });
  }
});
