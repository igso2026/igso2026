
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

// ADMIN UID
const ADMIN_UID = "nwkB9X0wRNTgUe1Tsl8lVSaDKxv2";

// HTML ELEMENTS
const $ = (id) => document.getElementById(id);

const loginSection = $("loginSection");
const dashboardSection = $("dashboardSection");
const loginForm = $("loginForm");
const loginMessage = $("loginMessage");
const adminEmail = $("adminEmail");
const adminPassword = $("adminPassword");

const pendingApplications = $("pendingApplications");
const pendingCount = $("pendingCount");
const confirmedCount = $("confirmedCount");
const rejectedCount = $("rejectedCount");

const refreshButton = $("refreshButton");
const adminMessage = $("adminMessage");

const guardianSearch = $("guardianSearch");
const searchButton = $("searchButton");
const searchMessage = $("searchMessage");
const resultSection = $("resultSection");
const studentProfiles = $("studentProfiles");

const logoutButton = $("logoutButton");

// CHECK HTML
const requiredElements = {
  loginSection,
  dashboardSection,
  loginForm,
  loginMessage,
  adminEmail,
  adminPassword,
  pendingApplications,
  pendingCount,
  confirmedCount,
  rejectedCount,
  refreshButton,
  adminMessage,
  guardianSearch,
  searchButton,
  searchMessage,
  resultSection,
  studentProfiles,
  logoutButton
};

for (const [name, element] of Object.entries(requiredElements)) {
  if (!element) {
    console.error("Missing HTML element:", name);
  }
}

if (Object.values(requiredElements).some(element => !element)) {
  throw new Error("Admin HTML elements are missing. Check HTML IDs.");
}

let loadingApplications = false;

// AUTH CHECK
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.style.display = "none";
    dashboardSection.style.display = "block";
    loginMessage.textContent = "";
    await loadApplications();
  } else {
    loginSection.style.display = "block";
    dashboardSection.style.display = "none";
  }
});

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
      loginMessage.textContent = "Access denied. Unauthorized admin.";
      return;
    }

    loginMessage.textContent = "Login successful.";

  } catch (error) {
    console.error("Login error:", error);
    loginMessage.textContent = "Login failed: " + error.message;
  }
});

// CREATE UNIQUE CODE
function createCode(usedCodes = []) {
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

  if (!available.length) {
    throw new Error("Student codes exhausted.");
  }

  return available[Math.floor(Math.random() * available.length)];
}

// APPROVE APPLICATION + STUDENT PORTAL SYNC
async function approveApplication(studentId) {
  if (!auth.currentUser || auth.currentUser.uid !== ADMIN_UID) {
    alert("Admin access required.");
    return;
  }

  if (!confirm("Payment verify kore application Approve korben?")) {
    return;
  }

  const studentRef = doc(db, "participants", studentId);

  try {
    await runTransaction(db, async (transaction) => {
      const studentSnap = await transaction.get(studentRef);

      if (!studentSnap.exists()) {
        throw new Error("Student not found.");
      }

      const student = studentSnap.data();

      if (student.status !== "pending") {
        throw new Error("Application already processed.");
      }

      const className = String(student.className);

      if (!["6", "7", "8", "9", "10"].includes(className)) {
        throw new Error("Invalid class.");
      }

      if (!student.studentAccessId) {
        throw new Error("Student Access Code missing.");
      }

      const accessRef = doc(
        db,
        "studentAccess",
        student.studentAccessId
      );

      const accessSnap = await transaction.get(accessRef);

      if (!accessSnap.exists()) {
        throw new Error("Student access record not found.");
      }

      const counterRef = doc(
        db,
        "rollCounters",
        "class-" + className
      );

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

      // Update roll counter
      transaction.set(counterRef, {
        lastNumber: nextNumber,
        usedCodes: [...usedCodes, code],
        updatedAt: new Date()
      });

      // Update main student record
      transaction.update(studentRef, {
        status: "confirmed",
        paymentStatus: "verified",
        rollNumber,
        approvedAt: new Date()
      });

      // Update Student Portal record
      transaction.update(accessRef, {
        status: "confirmed",
        paymentStatus: "verified",
        rollNumber
      });
    });

    alert("Student Approved Successfully!");
    await loadApplications();

  } catch (error) {
    console.error("Approval error:", error);
    alert("Approval failed: " + error.message);
  }
}

// REJECT APPLICATION + STUDENT PORTAL SYNC
async function rejectApplication(studentId) {
  if (!auth.currentUser || auth.currentUser.uid !== ADMIN_UID) {
    alert("Admin access required.");
    return;
  }

  if (!confirm("Are you sure you want to Reject this application?")) {
    return;
  }

  try {
    const studentRef = doc(db, "participants", studentId);

    await runTransaction(db, async (transaction) => {
      const studentSnap = await transaction.get(studentRef);

      if (!studentSnap.exists()) {
        throw new Error("Student not found.");
      }

      const student = studentSnap.data();

      if (student.status !== "pending") {
        throw new Error("Application already processed.");
      }

      if (!student.studentAccessId) {
        throw new Error("Student Access Code missing.");
      }

      const accessRef = doc(
        db,
        "studentAccess",
        student.studentAccessId
      );

      const accessSnap = await transaction.get(accessRef);

      if (!accessSnap.exists()) {
        throw new Error("Student access record not found.");
      }

      transaction.update(studentRef, {
        status: "rejected",
        paymentStatus: "rejected",
        rejectedAt: new Date()
      });

      transaction.update(accessRef, {
        status: "rejected",
        paymentStatus: "rejected"
      });
    });

    alert("Application Rejected.");
    await loadApplications();

  } catch (error) {
    console.error("Rejection error:", error);
    alert("Rejection failed: " + error.message);
  }
}

// LOAD APPLICATIONS
async function loadApplications() {
  if (loadingApplications) return;

  loadingApplications = true;
  pendingApplications.textContent = "Loading applications...";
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
        details.style.whiteSpace = "pre-line";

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

        const approve = document.createElement("button");
        approve.type = "button";
        approve.textContent = "Approve";
        approve.addEventListener("click", () => approveApplication(id));

        const reject = document.createElement("button");
        reject.type = "button";
        reject.textContent = "Reject";
        reject.addEventListener("click", () => rejectApplication(id));

        card.append(heading, details, approve, reject);
        pendingApplications.appendChild(card);
      }

      if (student.status === "confirmed") confirmed++;
      if (student.status === "rejected") rejected++;
    });

    pendingCount.textContent = pending;
    confirmedCount.textContent = confirmed;
    rejectedCount.textContent = rejected;

    if (pending === 0) {
      pendingApplications.textContent = "No pending applications.";
    }

  } catch (error) {
    console.error("Load error:", error);
    pendingApplications.textContent = "";
    adminMessage.textContent = "Error: " + error.message;

  } finally {
    loadingApplications = false;
  }
}

// REFRESH
refreshButton.addEventListener("click", loadApplications);

// PRINT ADMIT CARD
function printAdmitCard(student, registrationId) {
  const safe = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print.");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>ASTRAVION Admit Card</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: #f1f4f9;
          padding: 30px;
        }

        .admit {
          max-width: 700px;
          margin: 20px auto;
          background: white;
          border: 3px solid #142b50;
          padding: 30px;
        }

        .header {
          text-align: center;
          border-bottom: 2px solid #d5aa48;
          padding-bottom: 18px;
        }

        .header h1 { color: #142b50; }
        .header h2 { color: #b58b35; font-size: 18px; }

        .roll {
          text-align: center;
          background: #142b50;
          color: white;
          padding: 15px;
          margin: 25px 0;
          font-size: 23px;
          font-weight: bold;
        }

        .details p {
          padding: 10px;
          border-bottom: 1px solid #ddd;
        }

        .footer {
          text-align: center;
          margin-top: 30px;
          color: #555;
        }

        @media print {
          body { background: white; padding: 0; }
          .admit { margin: 0 auto; }
        }
      </style>
    </head>

    <body>
      <div class="admit">
        <div class="header">
          <h1>SCIQORA</h1>
          <h2>ASTRAVION SCIENCE OLYMPIAD 2026</h2>
          <p>OFFICIAL STUDENT ADMIT CARD</p>
        </div>

        <div class="roll">
          ROLL: ${safe(student.rollNumber)}
        </div>

        <div class="details">
          <p><b>Student Name:</b> ${safe(student.fullName)}</p>
          <p><b>Registration ID:</b> ${safe(registrationId)}</p>
          <p><b>School:</b> ${safe(student.school)}</p>
          <p><b>Class:</b> ${safe(student.className)}</p>
          <p><b>District:</b> ${safe(student.district)}</p>
          <p><b>Guardian Name:</b> ${safe(student.guardianName)}</p>
        </div>

        <div class="footer">
          <p>Explore. Learn. Discover.</p>
          <p>Learn • Practice • Compete</p>
          <p>Issued by SCIQORA</p>
        </div>
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      <\/script>
    </body>
    </html>
  `);

  printWindow.document.close();
}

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

    snapshot.forEach((item) => {
      const student = item.data();

      if (student.guardianPhone === phone) {
        found = true;

        const card = document.createElement("div");
        card.className = "student-profile";

        const heading = document.createElement("h3");
        heading.textContent = student.fullName || "Unknown Student";

        const details = document.createElement("p");
        details.style.whiteSpace = "pre-line";

        details.textContent =
          `Registration ID: ${student.registrationId || item.id}
Guardian Mobile: ${student.guardianPhone || ""}
School: ${student.school || ""}
Class: ${student.className || ""}
Status: ${student.status || ""}
Roll Number: ${student.rollNumber || "Not assigned"}`;

        card.append(heading, details);

        if (student.status === "confirmed" && student.rollNumber) {
          const printButton = document.createElement("button");

          printButton.type = "button";
          printButton.textContent = "Print Admit Card";

          printButton.addEventListener("click", () => {
            printAdmitCard(student, student.registrationId || item.id);
          });

          card.appendChild(printButton);
        }

        studentProfiles.appendChild(card);
      }
    });

    searchMessage.textContent = found
      ? "Student found."
      : "No student found.";

  } catch (error) {
    console.error("Search error:", error);
    searchMessage.textContent = "Search failed: " + error.message;
  }
});

// LOGOUT
logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    alert("Logout failed: " + error.message);
  }
});
