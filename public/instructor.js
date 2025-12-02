import { auth, db } from "../firebase.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("createCourseForm");
    const msg = document.getElementById("statusMsg");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = form.title.value.trim();
        const description = form.description.value.trim();
        const category = form.category.value.trim();
        const duration = form.duration.value.trim();

        if (!auth.currentUser) return alert("Please login as an instructor.");

        try {
            await addDoc(collection(db, "skills"), {
                title,
                description,
                category,
                duration,
                instructorId: auth.currentUser.uid,
                instructorName: auth.currentUser.displayName || "Unknown Instructor",
                createdAt: serverTimestamp(),
            });
            msg.textContent = "✅ Course created successfully!";
            form.reset();
        } catch (err) {
            msg.textContent = "❌ " + err.message;
        }
    });
});
