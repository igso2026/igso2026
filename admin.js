
import { db, auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  collection,
  getDocs,
  doc,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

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
      loginMessage.textContent = "Access denied.";
      return;
    }

    loginMessage.textContent = "";
  } catch (error) {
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

// CREATE UNIQUE TWO-LETTER CODE
function createCode(usedCodes) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  const available = [];

  for (const first of letters) {
    for (const second of letters) {
      const code = first + second;

      if (!usedCodes.includes(code)) {
        available.push(code);
      }
    }
  }

  if (available.length === 0) {
    throw new Error("No unused student codes remain for this class.");
  }

  return available[Math.floor(Math.random() * available.length)];
}

// APPROVE APPLICATION
async function approveApplication(studentId) {
  const studentRef = doc(db, "participants", studentId);

  const currentUser = auth.currentUser;

  if (!currentUser || currentUser.uid !== ADMIN_UID) {
    alert("Admin access required.");
    return;
  }

  const confirmed = confirm(
    "Payment verify kore ei student-er application Approve korben?"
  );

  if (!confirmed) return;

  try {
    await runTransaction(db, async (transaction) => {
      const studentSnap = await transaction.get(studentRef);

      if (!studentSnap.exists()) {
        throw new Error("Student application not found.");
      }

      const student = studentSnap.data();

      if (student.status !== "pending") {
        throw new Error("This application is already processed.");
      }

      const className = String(student.className);

      if (!["6", "7", "8", "9", "10"].includes(className)) {
        throw new Error("Invalid student class.");
      }

      const counterRef = doc(db, "rollCounters", "class-" + className);

      const counterSnap = await transaction.get(counterRef);

      const lastNumber = counterSnap.exists()
        ? counterSnap.data().lastNumber || 0
        : 0;

      const usedCodes = counterSnap.exists()
        ? counterSnap.data().usedCodes || []
        : [];

      const nextNumber = lastNumber + 1;

      const code = createCode(usedCodes);

      const rollNumber =
        `AST-2026-C${className}-${code}${nextNumber}`;

      transaction.set(counterRef, {
        lastNumber: nextNumber,
        usedCodes: [...usedCodes, code],
        updatedAt: new Date()
      });

      transaction.update(studentRef, {
        status: "confirmed",
        paymentStatus: "verified",
        rollNumber: rollNumber,
        approvedAt: new Date()
      });
    });

    alert("Application Approved Successfully!");
    await loadApplications();

  } catch (error) {
    console.error(error);
    alert("Approval failed: " + error.message);
  }
}

// REJECT APPLICATION
async function rejectApplication(studentId) {
  const studentRef = doc(db, "participants", studentId);

  if (!auth.currentUser || auth.currentUser.uid !== ADMIN_UID) {
    alert("Admin access required.");
    return;
  }

  if (!confirm("Are you sure you want to Reject this application?")) {
    return;
  }

  try {
    await runTransaction(db, async (transaction) => {
      const studentSnap = await transaction.get(studentRef);

      if (!studentSnap.exists()) {
        throw new Error("Application not found.");
      }

      if (studentSnap.data().status !== "pending") {
        throw new Error("This application is already processed.");
      }

      transaction.update(studentRef, {
        status: "rejected",
        paymentStatus: "rejected",
        rejectedAt: new Date()
      });
    });

    alert("Application Rejected.");
    await loadApplications();

  } catch (error) {
    console.error(error);
    alert("Rejection failed: " + error.message);
  }
}

// LOAD APPLICATIONS
async function loadApplications() {
  pendingApplications.innerHTML = "<p>Loading...</p>";
  adminMessage.textContent = "";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    let pending = 0;
    let confirmed = 0;
    let rejected = 0;

    pendingApplications.innerHTML = "";

    snapshot.forEach((item) => {
      const student = item.data();
      const id = item.id;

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

        const approveButton = document.createElement("button");
        approveButton.textContent = "Approve";
        approveButton.type = "button";
        approveButton.addEventListener("click", () => {
          approveApplication(id);
        });

        const rejectButton = document.createElement("button");
        rejectButton.textContent = "Reject";
        rejectButton.type = "button";
        rejectButton.addEventListener("click", () => {
          rejectApplication(id);
        });

        card.append(
          heading,
          details,
          approveButton,
          rejectButton
        );

        pendingApplications.appendChild(card);
      }

      if (student.status === "confirmed") confirmed++;
      if (student.status === "rejected") rejected++;
    });

    pendingCount.textContent = pending;
    confirmedCount.textContent = confirmed;
    rejectedCount.textContent = rejected;

    if (pending === 0) {
      pendingApplications.innerHTML =
        "<p>No pending applications.</p>";
    }

  } catch (error) {
    console.error(error);
    pendingApplications.innerHTML = "";
    adminMessage.textContent =
      "Error loading applications: " + error.message;
  }
}

// REFRESH
refreshButton.addEventListener("click", loadApplications);

// GUARDIAN MOBILE SEARCH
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

    snapshot.forEach((item) => {
      const student = item.data();

      if (student.guardianPhone === phone) {
        found = true;

        const card = document.createElement("div");
        card.className = "student-profile";

        const heading = document.createElement("h3");
        heading.textContent = student.fullName || "Unknown Student";

        const details = document.createElement("p");

        details.textContent =
          `Registration ID: ${student.registrationId || item.id}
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
      : "No student found.";

  } catch (error) {
    console.error(error);
    searchMessage.textContent = "Search failed: " + error.message;
  }
});

// LOGOUT
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
});
