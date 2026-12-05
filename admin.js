
import { db, auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_UID = "g7pxT6qalAOzmuGxEI4PJXfOR012";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const pendingApplications = document.getElementById("pendingApplications");
const pendingCount = document.getElementById("pendingCount");
const confirmedCount = document.getElementById("confirmedCount");
const rejectedCount = document.getElementById("rejectedCount");

const refreshButton = document.getElementById("refreshButton");
const adminMessage = document.getElementById("adminMessage");

const guardianSearch = document.getElementById("guardianSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");
const resultSection = document.getElementById("resultSection");
const studentProfiles = document.getElementById("studentProfiles");

const logoutButton = document.getElementById("logoutButton");

let currentApplications = [];

// AUTH STATE
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.style.display = "none";
    dashboardSection.style.display = "block";
    await loadApplications();
  } else {
    loginSection.style.display = "block";
    dashboardSection.style.display = "none";
    resultSection.style.display = "none";
  }
});

// ADMIN LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  loginMessage.textContent = "Logging in...";

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  try {
    const result = await signInWithEmailAndPassword(auth, email, password);

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("This account is not authorized as Admin.");
    }

    loginMessage.textContent = "Login successful!";

  } catch (error) {
    loginMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

// LOAD APPLICATIONS
refreshButton.addEventListener("click", loadApplications);

async function loadApplications() {
  pendingApplications.replaceChildren();
  adminMessage.textContent = "Loading applications...";

  refreshButton.disabled = true;

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    currentApplications = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    const pending = currentApplications.filter(
      (item) => item.status === "pending"
    );

    const confirmed = currentApplications.filter(
      (item) => item.status === "confirmed"
    );

    const rejected = currentApplications.filter(
      (item) => item.status === "rejected"
    );

    pendingCount.textContent = pending.length;
    confirmedCount.textContent = confirmed.length;
    rejectedCount.textContent = rejected.length;

    if (pending.length === 0) {
      showEmpty("No pending applications right now.");
    } else {
      pending.forEach(renderApplication);
    }

    adminMessage.textContent =
      "Applications loaded successfully.";

  } catch (error) {
    console.error(error);
    adminMessage.textContent =
      "Could not load applications: " + error.message;
  } finally {
    refreshButton.disabled = false;
  }
}

// RENDER PENDING APPLICATION
function renderApplication(student) {
  const card = document.createElement("article");
  card.className = "application-card";

  const top = document.createElement("div");
  top.className = "application-top";

  const name = document.createElement("h3");
  name.textContent = student.fullName || "Unnamed Student";

  const status = document.createElement("span");
  status.className = "status";
  status.textContent = "PENDING";

  top.append(name, status);
  card.appendChild(top);

  addRow(card, "Registration ID", student.registrationId || student.id);
  addRow(card, "Student Name", student.fullName);
  addRow(card, "Guardian Name", student.guardianName);
  addRow(card, "Guardian Mobile", student.guardianPhone);
  addRow(card, "School", student.school);
  addRow(card, "Class", student.className);
  addRow(card, "District", student.district);
  addRow(card, "Email", student.email);

  const payment = document.createElement("div");
  payment.className = "payment-box";

  const heading = document.createElement("h4");
  heading.textContent = "Payment Verification";

  payment.appendChild(heading);

  addRow(payment, "Payment Method", student.paymentMethod);
  addRow(payment, "Sender Mobile", student.senderPhone);
  addRow(payment, "Transaction ID", student.transactionId);
  addRow(payment, "Registration Fee", "৳" + (student.registrationFee ?? 100));

  card.appendChild(payment);

  pendingApplications.appendChild(card);
}

// EMPTY STATE
function showEmpty(message) {
  const box = document.createElement("div");
  box.className = "empty-state";
  box.textContent = message;
  pendingApplications.appendChild(box);
}

// PROFILE ROW
function addRow(container, label, value) {
  const row = document.createElement("div");
  row.className = "profile-row";

  const heading = document.createElement("strong");
  heading.textContent = label;

  const content = document.createElement("span");
  content.textContent =
    value === undefined || value === null || value === ""
      ? "Not provided"
      : String(value);

  row.append(heading, content);
  container.appendChild(row);
}

// STUDENT SEARCH
searchButton.addEventListener("click", searchStudent);

guardianSearch.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    searchStudent();
  }
});

async function searchStudent() {
  const phone = guardianSearch.value.trim();

  studentProfiles.replaceChildren();
  resultSection.style.display = "none";

  if (!phone) {
    searchMessage.textContent = "Enter Guardian Mobile Number.";
    return;
  }

  searchButton.disabled = true;
  searchMessage.textContent = "Searching...";

  try {
    const studentsQuery = query(
      collection(db, "participants"),
      where("guardianPhone", "==", phone)
    );

    const snapshot = await getDocs(studentsQuery);

    if (snapshot.empty) {
      searchMessage.textContent = "No student found.";
      return;
    }

    snapshot.forEach((documentSnapshot) => {
      const student = documentSnapshot.data();

      const profile = document.createElement("div");
      profile.className = "application-card";

      addRow(profile, "Registration ID", documentSnapshot.id);
      addRow(profile, "Student Name", student.fullName);
      addRow(profile, "Guardian Name", student.guardianName);
      addRow(profile, "Guardian Mobile", student.guardianPhone);
      addRow(profile, "School", student.school);
      addRow(profile, "Class", student.className);
      addRow(profile, "District", student.district);
      addRow(profile, "Status", student.status);
      addRow(profile, "Roll Number", student.rollNumber);

      studentProfiles.appendChild(profile);
    });

    resultSection.style.display = "block";
    searchMessage.textContent = snapshot.size + " student(s) found.";

  } catch (error) {
    console.error(error);
    searchMessage.textContent = "Search failed: " + error.message;
  } finally {
    searchButton.disabled = false;
  }
}

// LOGOUT
logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    loginForm.reset();
    guardianSearch.value = "";
    studentProfiles.replaceChildren();
    pendingApplications.replaceChildren();
    resultSection.style.display = "none";
    searchMessage.textContent = "";
    loginMessage.textContent = "";
  } catch (error) {
    alert("Logout failed: " + error.message);
  }
});
