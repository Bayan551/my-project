// enroll.js
import { auth, db } from './firebase-config.js';
import { doc, updateDoc, arrayUnion, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export async function enroll(courseId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Login required');
  // add student to course
  await updateDoc(doc(db, 'courses', courseId), { studentsEnrolled: arrayUnion(user.uid) });
  // add course to user's enrolled list
  await updateDoc(doc(db, 'users', user.uid), { enrolledCourses: arrayUnion(courseId) });
  return true;
}
