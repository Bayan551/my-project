// post-job.js
import { auth, db } from './firebase.js';
import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export async function postJob({ title, company, description, skillsRequired = [], salary = '' }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Login required');
  const job = {
    title, company, description, skillsRequired, salary, recruiterId: user.uid, createdAt: serverTimestamp()
  };
  const ref = await addDoc(collection(db, 'jobs'), job);
  return { id: ref.id, ...job };
}
