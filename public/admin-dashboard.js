// admin-dashboard.js
import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  collection,
  getDocs,
  addDoc,
  setDoc,
  doc,
  deleteDoc,
  query,
  orderBy,
  limit,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// ---------- Utilities ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const formatDate = (ts) => {
  try { return ts.toDate().toLocaleString(); } catch { return "-"; }
};

// ---------- Elements ----------
const tabs = $$('.tab');
const panels = $$('.admin-panel');
const refreshBtn = $('#refreshBtn');
const exportCsvBtn = $('#exportCsvBtn');

const totalUsersEl = $('#totalUsers');
const totalCoursesEl = $('#totalCourses');
const totalJobsEl = $('#totalJobs');
const totalApplicationsEl = $('#totalApplications');
const recentUsersEl = $('#recentUsers');

// tables / lists
const usersTableBody = $('#usersTable tbody');
const coursesTableBody = $('#coursesTable tbody');
const jobsTableBody = $('#jobsTable tbody');
const applicationsList = $('#applicationsList');
const achievementsList = $('#achievementsList');
const categoriesList = $('#categoriesList');

// modal
const modal = $('#modal');
const modalTitle = $('#modalTitle');
const modalForm = $('#modalForm');
const modalFields = $('#modalFields');
const modalClose = $('#modalClose');
const modalCancel = $('#modalCancel');
const confirmModal = $('#confirmModal');
const confirmTitle = $('#confirmTitle');
const confirmMessage = $('#confirmMessage');
const confirmYes = $('#confirmYes');
const confirmNo = $('#confirmNo');

let currentUser = null;

// ---------- Basic tab wiring ----------
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => x.classList.remove('active'));
  panels.forEach(p => p.classList.remove('active'));
  t.classList.add('active');
  const tab = t.dataset.tab;
  $(`#panel-${tab}`).classList.add('active');
}));

// ---------- Admin auth guard ----------
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  // check role
  try {
    const uDoc = doc(db, 'users', user.uid);
    const snap = await getDocs(query(collection(db, 'users'), where('__name__', '==', user.uid), limit(1)));
   
    let role = 'student';
    if (snap && snap.size) {
      const d = snap.docs[0].data();
      role = d.role || 'student';
    } else {
      // not in firestore
      role = 'student';
    }
    if (role !== 'admin') {
      alert('Access denied — admin only');
      window.location.href = '/';
      return;
    }
    // load admin content
    await loadStats();
    await loadRecentUsers();
    await loadUsers();
    await loadCourses();
    await loadJobs();
    await loadApplications();
    await loadAchievements();
    await loadCategories();
  } catch (err) {
    console.error('Auth check failed', err);
    alert('Auth error');
  }
});

// ---------- Stats ----------
async function loadStats() {
  const usersSnap = await getDocs(collection(db, 'users'));
  const coursesSnap = await getDocs(collection(db, 'skills'));
  const jobsSnap = await getDocs(collection(db, 'jobs'));
  const appsSnap = await getDocs(collection(db, 'applications'));

  totalUsersEl.textContent = usersSnap.size;
  totalCoursesEl.textContent = coursesSnap.size;
  totalJobsEl.textContent = jobsSnap.size;
  totalApplicationsEl.textContent = appsSnap.size;
}

// ---------- Recent users ----------
async function loadRecentUsers() {
  recentUsersEl.innerHTML = '<li>Loading...</li>';
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(6));
  const snap = await getDocs(q);
  recentUsersEl.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const li = document.createElement('li');
    li.innerHTML = `<span>${d.name || d.email}</span><span class="role">${d.role || 'student'}</span>`;
    recentUsersEl.appendChild(li);
  });
}

// ---------- USERS CRUD ----------
async function loadUsers() {
  usersTableBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';
  const snap = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc')));
  usersTableBody.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${d.name || '-'}</td>
      <td>${d.email || '-'}</td>
      <td>${d.role || 'student'}</td>
      <td>${formatDate(d.createdAt)}</td>
      <td>
        <button class="btn-outline small edit-user" data-id="${docSnap.id}">Edit</button>
        <button class="btn-outline small change-role" data-id="${docSnap.id}">Change Role</button>
        <button class="btn-outline small delete-user" data-id="${docSnap.id}">Delete</button>
      </td>
    `;
    usersTableBody.appendChild(tr);
  });

  // events
  $$('.edit-user').forEach(b => b.addEventListener('click', e => openEditUser(e.target.dataset.id)));
  $$('.change-role').forEach(b => b.addEventListener('click', e => openChangeRole(e.target.dataset.id)));
  $$('.delete-user').forEach(b => b.addEventListener('click', e => confirmAction('Delete user', 'Delete this user and all related data?', async () => {
    await deleteDoc(doc(db, 'users', e.target.dataset.id));
    await loadUsers();
    await loadStats();
  })));
}

function openEditUser(uid) {
  modalTitle.textContent = 'Edit User';
  modalFields.innerHTML = `
    <div class="form-row"><label>Name</label><input name="name" type="text" /></div>
    <div class="form-row"><label>Email</label><input name="email" type="email" disabled /></div>
    <div class="form-row"><label>Avatar url</label><input name="avatar" type="text" /></div>
  `;
  showModal();
  // populate
  getDocs(query(collection(db, 'users'), where('__name__', '==', uid), limit(1))).then(snap => {
    if (snap.size) {
      const d = snap.docs[0].data();
      modalForm.name.value = d.name || '';
      modalForm.email.value = d.email || '';
      modalForm.avatar.value = d.avatar || '';
    }
  });

  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    // update doc
    await setDoc(doc(db, 'users', uid), {
      name: modalForm.name.value,
      email: modalForm.email.value,
      avatar: modalForm.avatar.value || '',
      updatedAt: serverTimestamp()
    }, { merge: true });
    hideModal();
    await loadUsers();
  };
}

function openChangeRole(uid) {
  modalTitle.textContent = 'Change Role';
  modalFields.innerHTML = `
    <div class="form-row"><label>Role</label>
      <select name="role">
        <option value="student">Student</option>
        <option value="instructor">Instructor</option>
        <option value="recruiter">Recruiter</option>
        <option value="admin">Admin</option>
      </select>
    </div>
  `;
  showModal();
  // set current role
  getDocs(query(collection(db, 'users'), where('__name__', '==', uid), limit(1))).then(snap => {
    if (snap.size) modalForm.role.value = snap.docs[0].data().role || 'student';
  });

  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    const newRole = modalForm.role.value;
    await setDoc(doc(db, 'users', uid), { role: newRole, updatedAt: serverTimestamp() }, { merge: true });
    hideModal();
    await loadUsers();
  };
}

// ---------- COURSES CRUD ----------
async function loadCourses() {
  coursesTableBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';
  const snap = await getDocs(query(collection(db, 'skills'), orderBy('createdAt', 'desc')));
  coursesTableBody.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${d.title || '-'}</td>
      <td>${d.category || '-'}</td>
      <td>${d.instructorName || '-'}</td>
      <td>${formatDate(d.createdAt)}</td>
      <td>
        <button class="btn-outline small edit-course" data-id="${docSnap.id}">Edit</button>
        <button class="btn-outline small delete-course" data-id="${docSnap.id}">Delete</button>
      </td>
    `;
    coursesTableBody.appendChild(tr);
  });

  $$('.edit-course').forEach(b => b.addEventListener('click', e => openEditCourse(e.target.dataset.id)));
  $$('.delete-course').forEach(b => b.addEventListener('click', e => confirmAction('Delete course', 'Delete this course?', async () => {
    await deleteDoc(doc(db, 'skills', e.target.dataset.id));
    await loadCourses();
    await loadStats();
  })));
}

function openEditCourse(cid) {
  modalTitle.textContent = 'Edit Course';
  modalFields.innerHTML = `
    <div class="form-row"><label>Title</label><input name="title" type="text" /></div>
    <div class="form-row"><label>Category</label><input name="category" type="text" /></div>
    <div class="form-row"><label>Description</label><textarea name="description"></textarea></div>
    <div class="form-row"><label>Duration (hours)</label><input name="duration" type="number" /></div>
  `;
  showModal();
  // populate
  getDocs(query(collection(db, 'skills'), where('__name__', '==', cid), limit(1))).then(snap => {
    if (snap.size) {
      const d = snap.docs[0].data();
      modalForm.title.value = d.title || '';
      modalForm.category.value = d.category || '';
      modalForm.description.value = d.description || '';
      modalForm.duration.value = d.duration || '';
    }
  });

  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await setDoc(doc(db, 'skills', cid), {
      title: modalForm.title.value,
      category: modalForm.category.value,
      description: modalForm.description.value,
      duration: modalForm.duration.value,
      updatedAt: serverTimestamp()
    }, { merge: true });
    hideModal();
    await loadCourses();
  };
}

// create course
$('#createCourseBtn').addEventListener('click', () => {
  modalTitle.textContent = 'Create Course';
  modalFields.innerHTML = `
    <div class="form-row"><label>Title</label><input name="title" type="text" required /></div>
    <div class="form-row"><label>Category</label><input name="category" type="text" required /></div>
    <div class="form-row"><label>Description</label><textarea name="description" required></textarea></div>
    <div class="form-row"><label>Duration (hours)</label><input name="duration" type="number" required /></div>
  `;
  showModal();
  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await addDoc(collection(db, 'skills'), {
      title: modalForm.title.value,
      category: modalForm.category.value,
      description: modalForm.description.value,
      duration: Number(modalForm.duration.value) || 0,
      instructorId: currentUser.uid,
      instructorName: currentUser.displayName || 'Admin',
      createdAt: serverTimestamp()
    });
    hideModal();
    await loadCourses();
    await loadStats();
  };
});

// ---------- JOBS CRUD ----------
$('#createJobBtn')?.addEventListener('click', () => {
  modalTitle.textContent = 'Create Job';
  modalFields.innerHTML = `
    <div class="form-row"><label>Title</label><input name="title" required /></div>
    <div class="form-row"><label>Company</label><input name="company" required /></div>
    <div class="form-row"><label>Location</label><input name="location" required /></div>
    <div class="form-row"><label>Description</label><textarea name="description" required></textarea></div>
  `;
  showModal();
  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await addDoc(collection(db, 'jobs'), {
      title: modalForm.title.value,
      company: modalForm.company.value,
      location: modalForm.location.value,
      description: modalForm.description.value,
      recruiterId: currentUser.uid,
      status: 'open',
      createdAt: serverTimestamp()
    });
    hideModal();
    await loadJobs();
    await loadStats();
  };
});

async function loadJobs() {
  jobsTableBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';
  const snap = await getDocs(query(collection(db, 'jobs'), orderBy('createdAt', 'desc')));
  jobsTableBody.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${d.title || '-'}</td>
      <td>${d.company || '-'}</td>
      <td>${d.location || '-'}</td>
      <td>${d.status || 'open'}</td>
      <td>
        <button class="btn-outline small view-job" data-id="${docSnap.id}">View</button>
        <button class="btn-outline small edit-job" data-id="${docSnap.id}">Edit</button>
        <button class="btn-outline small delete-job" data-id="${docSnap.id}">Delete</button>
      </td>
    `;
    jobsTableBody.appendChild(tr);
  });

  $$('.edit-job').forEach(b => b.addEventListener('click', e => openEditJob(e.target.dataset.id)));
  $$('.delete-job').forEach(b => b.addEventListener('click', e => confirmAction('Delete job', 'Delete this job?', async () => {
    await deleteDoc(doc(db, 'jobs', e.target.dataset.id));
    await loadJobs();
    await loadStats();
  })));
}

// edit job
function openEditJob(jid) {
  modalTitle.textContent = 'Edit Job';
  modalFields.innerHTML = `
    <div class="form-row"><label>Title</label><input name="title" /></div>
    <div class="form-row"><label>Company</label><input name="company" /></div>
    <div class="form-row"><label>Location</label><input name="location" /></div>
    <div class="form-row"><label>Description</label><textarea name="description"></textarea></div>
    <div class="form-row"><label>Status</label>
      <select name="status">
        <option value="open">Open</option>
        <option value="closed">Closed</option>
        <option value="filled">Filled</option>
      </select>
    </div>
  `;
  showModal();
  // populate
  getDocs(query(collection(db, 'jobs'), where('__name__', '==', jid), limit(1))).then(snap => {
    if (!snap.size) return;
    const d = snap.docs[0].data();
    modalForm.title.value = d.title || '';
    modalForm.company.value = d.company || '';
    modalForm.location.value = d.location || '';
    modalForm.description.value = d.description || '';
    modalForm.status.value = d.status || 'open';
  });
  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await setDoc(doc(db, 'jobs', jid), {
      title: modalForm.title.value,
      company: modalForm.company.value,
      location: modalForm.location.value,
      description: modalForm.description.value,
      status: modalForm.status.value,
      updatedAt: serverTimestamp()
    }, { merge: true });
    hideModal();
    await loadJobs();
  };
}

// ---------- APPLICATIONS ----------
async function loadApplications() {
  applicationsList.innerHTML = '<p>Loading applications...</p>';
  const snap = await getDocs(query(collection(db, 'applications'), orderBy('appliedAt', 'desc')));
  applicationsList.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const card = document.createElement('div');
    card.className = 'application-card';
    card.innerHTML = `
      <h4>Job: ${d.jobId}</h4>
      <p><strong>User:</strong> ${d.userId}</p>
      <p><strong>Status:</strong> ${d.status}</p>
      <div style="margin-top:8px">
        <button class="btn-outline small view-app" data-id="${docSnap.id}">View</button>
        <button class="btn-primary small approve-app" data-id="${docSnap.id}">Approve</button>
        <button class="btn-outline small reject-app" data-id="${docSnap.id}">Reject</button>
      </div>
    `;
    applicationsList.appendChild(card);
  });

  $$('.approve-app').forEach(b => b.addEventListener('click', e => updateApplicationStatus(e.target.dataset.id, 'accepted')));
  $$('.reject-app').forEach(b => b.addEventListener('click', e => updateApplicationStatus(e.target.dataset.id, 'rejected')));
}

async function updateApplicationStatus(appId, status) {
  await setDoc(doc(db, 'applications', appId), { status, reviewedAt: serverTimestamp() }, { merge: true });
  await loadApplications();
}

// ---------- ACHIEVEMENTS ----------
async function loadAchievements() {
  achievementsList.innerHTML = '<p>Loading...</p>';
  const snap = await getDocs(query(collection(db, 'achievements'), orderBy('createdAt', 'desc')));
  achievementsList.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const el = document.createElement('div');
    el.className = 'achievement-card';
    el.innerHTML = `<h4>${d.title}</h4><p>${d.description || ''}</p>
      <div style="margin-top:8px">
        <button class="btn-outline small edit-ach" data-id="${docSnap.id}">Edit</button>
        <button class="btn-outline small delete-ach" data-id="${docSnap.id}">Delete</button>
      </div>`;
    achievementsList.appendChild(el);
  });

  $$('.delete-ach').forEach(b => b.addEventListener('click', e => confirmAction('Delete achievement', 'Delete?', async () => {
    await deleteDoc(doc(db, 'achievements', e.target.dataset.id));
    await loadAchievements();
  })));
}

// create achievement modal
$('#createAchievementBtn')?.addEventListener('click', () => {
  modalTitle.textContent = 'Create Achievement';
  modalFields.innerHTML = `
    <div class="form-row"><label>Title</label><input name="title" required /></div>
    <div class="form-row"><label>Description</label><textarea name="description"></textarea></div>
  `;
  showModal();
  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await addDoc(collection(db, 'achievements'), {
      title: modalForm.title.value,
      description: modalForm.description.value,
      createdAt: serverTimestamp()
    });
    hideModal();
    await loadAchievements();
  };
});

// ---------- CATEGORIES ----------
async function loadCategories() {
  categoriesList.innerHTML = '<p>Loading...</p>';
  const snap = await getDocs(query(collection(db, 'categories'), orderBy('name', 'asc')));
  categoriesList.innerHTML = '';
  snap.forEach(docSnap => {
    const d = docSnap.data();
    const li = document.createElement('div');
    li.className = 'category-item';
    li.innerHTML = `<strong>${d.name}</strong><div><button class="btn-outline small edit-cat" data-id="${docSnap.id}">Edit</button>
      <button class="btn-outline small delete-cat" data-id="${docSnap.id}">Delete</button></div>`;
    categoriesList.appendChild(li);
  });

  $$('.delete-cat').forEach(b => b.addEventListener('click', e => confirmAction('Delete category', 'Delete?', async () => {
    await deleteDoc(doc(db, 'categories', e.target.dataset.id));
    await loadCategories();
  })));
}

// create category
$('#createCategoryBtn')?.addEventListener('click', () => {
  modalTitle.textContent = 'Create Category';
  modalFields.innerHTML = `<div class="form-row"><label>Name</label><input name="name" required /></div>`;
  showModal();
  modalForm.onsubmit = async (ev) => {
    ev.preventDefault();
    await addDoc(collection(db, 'categories'), { name: modalForm.name.value.trim() });
    hideModal();
    await loadCategories();
  };
});

// ---------- Modal helpers ----------
function showModal() {
  modal.classList.remove('hidden');
}
function hideModal() {
  modal.classList.add('hidden');
  modalForm.reset();
  modalFields.innerHTML = '';
}
modalClose.addEventListener('click', hideModal);
modalCancel.addEventListener('click', hideModal);

// confirm helper
function confirmAction(title, message, fn) {
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmModal.classList.remove('hidden');
  const yesHandler = async () => {
    confirmModal.classList.add('hidden');
    confirmYes.removeEventListener('click', yesHandler);
    confirmNo.removeEventListener('click', noHandler);
    await fn();
  };
  const noHandler = () => {
    confirmModal.classList.add('hidden');
    confirmYes.removeEventListener('click', yesHandler);
    confirmNo.removeEventListener('click', noHandler);
  };
  confirmYes.addEventListener('click', yesHandler);
  confirmNo.addEventListener('click', noHandler);
}

// export CSV (simple)
exportCsvBtn?.addEventListener('click', async () => {
  const snap = await getDocs(collection(db, 'users'));
  const rows = [['id', 'name', 'email', 'role', 'createdAt']];
  snap.forEach(docSnap => {
    const d = docSnap.data();
    rows.push([docSnap.id, d.name || '', d.email || '', d.role || '', formatDate(d.createdAt)]);
  });
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'users.csv';
  a.click();
  URL.revokeObjectURL(url);
});

// refresh button
refreshBtn?.addEventListener('click', async () => {
  await loadStats();
  await loadRecentUsers();
  await loadUsers();
  await loadCourses();
  await loadJobs();
  await loadApplications();
  await loadAchievements();
  await loadCategories();
});

// page init helper
async function init() {
  // nothing yet — the onAuthStateChanged triggers load
}
init();

