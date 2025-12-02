import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form");
  const fullname = document.getElementById("Fullname-input");
  const email = document.getElementById("email-input");
  const password = document.getElementById("password-input");
  const repeatPassword = document.getElementById("repeat-password-input");
  const roleSelect = document.getElementById("role-select"); // ✅ add this to your form
  const errorMessage = document.getElementById("error-message");

  // ✅ Email/password signup
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let errors = [];
    [fullname, email, password, repeatPassword].forEach((input) =>
      input.parentElement.classList.remove("incorrect")
    );
    errorMessage.style.display = "none";
    errorMessage.innerHTML = "";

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

    const role = roleSelect?.value || "student"; // Default if not chosen

    try {
      const cred = await createUserWithEmailAndPassword(auth, email.value, password.value);
      await updateProfile(cred.user, { displayName: fullname.value });

      // ✅ Save user in Firestore
      await setDoc(doc(db, "users", cred.user.uid), {
        name: fullname.value,
        email: email.value,
        role,
        avatar: "user.png",
        createdAt: serverTimestamp(),
      });

      alert(`✅ Account created successfully as ${role}`);
      window.location.href = "index.html"; // role-redirect.js handles redirection
    } catch (error) {
      errorMessage.innerHTML = error.message;
      errorMessage.style.display = "block";
    }
  });

  // ✅ Google signup
  const googleBtn = document.getElementById("google-signup");
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      try {
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        const user = result.user;
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          await setDoc(userRef, {
            name: user.displayName || "Google User",
            email: user.email,
            role: "student",
            avatar: user.photoURL || "user.png",
            createdAt: serverTimestamp(),
          });
        }

        window.location.href = "index.html";
      } catch (error) {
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
        const user = result.user;
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          await setDoc(userRef, {
            name: user.displayName || "GitHub User",
            email: user.email,
            role: "student",
            avatar: user.photoURL || "user.png",
            createdAt: serverTimestamp(),
          });
        }

        window.location.href = "index.html";
      } catch (error) {
        errorMessage.innerHTML = error.message;
        errorMessage.style.display = "block";
      }
    });
  }
});
