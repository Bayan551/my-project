// apply-job.js
import { auth, db } from './firebase.js';
import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export async function applyJob({ jobId }) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in first!");

  const application = {
  jobId,
  userId: user.uid,
  status: "pending",
  cvLink: cvUrl,
  jobTitle: jobTitle || "",  // optional
  recruiterId: recruiterId || "",
  appliedAt: serverTimestamp(),
  };

  // 👇 this line automatically creates "applications" collection if it doesn't exist
  const docRef = await addDoc(collection(db, "applications"), application);

  console.log("✅ Application added with ID:", docRef.id);
  return docRef.id;
}
