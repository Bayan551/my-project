import { auth } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form");
  const fullname = document.getElementById("Fullname-input");
  const email = document.getElementById("email-input");
  const password = document.getElementById("password-input");
  const repeatPassword = document.getElementById("repeat-password-input");
  const errorMessage = document.getElementById("error-message");

  // ✅ Email/password signup
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Reset errors
    let errors = [];
    [fullname, email, password, repeatPassword].forEach((input) =>
      input.parentElement.classList.remove("incorrect")
    );
    errorMessage.style.display = "none";
    errorMessage.innerHTML = "";

    // ✅ Validation
    if (!fullname.value.trim()) {
      errors.push("Full name is required");
      fullname.parentElement.classList.add("incorrect");
    }
    if (!email.value.trim()) {
      errors.push("Email is required");
      email.parentElement.classList.add("incorrect");
    }
    if (!password.value || password.value.length < 8) {
      errors.push("Password must be at least 8 characters");
      password.parentElement.classList.add("incorrect");
    }
    if (repeatPassword.value !== password.value) {
      errors.push("Passwords do not match");
      repeatPassword.parentElement.classList.add("incorrect");
    }

    if (errors.length > 0) {
      errorMessage.innerHTML = errors.join("<br>");
      errorMessage.style.display = "block";
      return;
    }

    // ✅ Firebase signup
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.value,
        password.value
      );

      // Set display name
      await updateProfile(userCredential.user, {
        displayName: fullname.value,
      });

      // Redirect after signup
      window.location.href = "index.html";
    } catch (error) {
      errorMessage.innerHTML = error.message;
      errorMessage.style.display = "block";
    }
  });

  // ✅ Live input cleanup
  [fullname, email, password, repeatPassword].forEach((input) => {
    input.addEventListener("input", () => {
      input.parentElement.classList.remove("incorrect");
      errorMessage.innerHTML = "";
      errorMessage.style.display = "none";
    });
  });

  // ✅ Google signup
  const googleBtn = document.getElementById("google-signup");
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      try {
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        console.log("Google signup success:", result.user);
        window.location.href = "index.html";
      } catch (error) {
        console.error("Google signup error:", error.message);
        errorMessage.innerHTML = error.message;
        errorMessage.style.display = "block";
      }
    });
  }

  // ✅ GitHub signup
  const githubBtn = document.getElementById("github-signup");
  if (githubBtn) {
    githubBtn.addEventListener("click", async () => {
      try {
        const result = await signInWithPopup(auth, new GithubAuthProvider());
        console.log("Github signup success:", result.user);
        window.location.href = "index.html";
      } catch (error) {
        console.error("Github signup error:", error.message);
        errorMessage.innerHTML = error.message;
        errorMessage.style.display = "block";
      }
    });
  }
});
