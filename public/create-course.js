
import { auth, db, storage } from './firebase.js';
import { doc, addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export async function createCourse({ title, description, tags = [] }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not logged in');
  const course = {
    title,
    description,
    tags,
    instructorId: user.uid,
    studentsEnrolled: [],
    createdAt: serverTimestamp()
  };
  const ref = await addDoc(collection(db, 'courses'), course);
  return { id: ref.id, ...course };
}
