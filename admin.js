
import { db, auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// ADMIN UID
const ADMIN_UID = "nwkB9X0wRNTgUe1Tsl8lVSaDKxv2";

// HTML ELEMENTS
const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const adminEmail = document.getElementById("adminEmail");
const adminPassword = document.getElementById("adminPassword");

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

// LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Logging in...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      adminEmail.value.trim(),
      adminPassword.value
    );

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      loginMessage.textContent = "Access denied. Not an authorized admin.";
      return;
    }

    loginMessage.textContent = "";
  } catch (error) {
    console.error(error);
    loginMessage.textContent = "Login failed: " + error.message;
  }
});

// AUTH CHECK
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.style.display = "none";
    dashboardSection.style.display = "block";
    await loadApplications();
  } else {
    loginSection.style.display = "block";
    dashboardSection.style.display = "none";
  }
});

// LOAD APPLICATIONS
async function loadApplications() {
  pendingApplications.innerHTML = "<p>Loading applications...</p>";
  adminMessage.textContent = "";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    let pending = 0;
    let confirmed = 0;
    let rejected = 0;

    pendingApplications.innerHTML = "";

    snapshot.forEach((documentSnapshot) => {
      const student = documentSnapshot.data();
      const id = documentSnapshot.id;

      if (student.status === "pending") {
        pending++;

        const card = document.createElement("div");
        card.className = "application-card";

        const heading = document.createElement("h3");
        heading.textContent = student.fullName || "Unknown Student";

        const details = document.createElement("p");
        details.textContent =
          `Registration ID: ${student.registrationId || id}
School: ${student.school || ""}
Class: ${student.className || ""}
District: ${student.district || ""}
Guardian: ${student.guardianName || ""}
Guardian Mobile: ${student.guardianPhone || ""}
Payment Method: ${student.paymentMethod || ""}
Sender Mobile: ${student.senderPhone || ""}
Transaction ID: ${student.transactionId || ""}
Status: ${student.status}`;

        card.append(heading, details);
        pendingApplications.appendChild(card);
      }

      if (student.status === "confirmed") confirmed++;
      if (student.status === "rejected") rejected++;
    });

    pendingCount.textContent = pending;
    confirmedCount.textContent = confirmed;
    rejectedCount.textContent = rejected;

    if (pending === 0) {
      pendingApplications.innerHTML = "<p>No pending applications.</p>";
    }

  } catch (error) {
    console.error(error);
    pendingApplications.innerHTML = "";
    adminMessage.textContent = "Error loading applications: " + error.message;
  }
}

// REFRESH
refreshButton.addEventListener("click", loadApplications);

// SEARCH BY GUARDIAN MOBILE
searchButton.addEventListener("click", async () => {
  const phone = guardianSearch.value.trim();

  if (!phone) {
    searchMessage.textContent = "Enter guardian mobile number.";
    return;
  }

  searchMessage.textContent = "Searching...";
  studentProfiles.innerHTML = "";
  resultSection.style.display = "block";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    let found = false;

    snapshot.forEach((documentSnapshot) => {
      const student = documentSnapshot.data();

      if (student.guardianPhone === phone) {
        found = true;

        const card = document.createElement("div");
        card.className = "student-profile";

        const heading = document.createElement("h3");
        heading.textContent = student.fullName || "Unknown Student";

        const details = document.createElement("p");
        details.textContent =
          `Registration ID: ${student.registrationId || documentSnapshot.id}
Guardian Mobile: ${student.guardianPhone || ""}
School: ${student.school || ""}
Class: ${student.className || ""}
Status: ${student.status || ""}
Roll Number: ${student.rollNumber || "Not assigned"}`;

        card.append(heading, details);
        studentProfiles.appendChild(card);
      }
    });

    searchMessage.textContent = found
      ? "Student found."
      : "No student found with this guardian number.";

  } catch (error) {
    console.error(error);
    searchMessage.textContent = "Search failed: " + error.message;
  }
});

// LOGOUT
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
});
