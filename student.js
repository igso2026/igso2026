
import { db, auth } from "./firebase.js";

import {
  signInAnonymously,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const loginForm = document.getElementById("studentLoginForm");
const accessCodeInput = document.getElementById("studentAccessCode");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const loginSection = document.getElementById("loginSection");
const dashboard = document.getElementById("studentDashboard");

const logoutButton = document.getElementById("studentLogoutButton");
const admitCardArea = document.getElementById("admitCardArea");

function showMessage(message, color = "#dc4545") {
  loginMessage.textContent = message;
  loginMessage.style.color = color;
}

function getRegistrationStatus(status) {
  if (status === "confirmed") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

function getPaymentStatus(status) {
  if (status === "verified") return "Verified";
  if (status === "rejected") return "Rejected";
  return "Pending Verification";
}

function showDashboard(student) {
  document.getElementById("studentName").textContent =
    student.fullName || "Student";

  document.getElementById("studentRegId").textContent =
    student.registrationId || "—";

  document.getElementById("studentSchool").textContent =
    student.school || "—";

  document.getElementById("studentClass").textContent =
    student.className ? "Class " + student.className : "—";

  document.getElementById("studentRoll").textContent =
    student.rollNumber || "Not Assigned";

  document.getElementById("studentStatus").textContent =
    getRegistrationStatus(student.status);

  document.getElementById("paymentStatus").textContent =
    getPaymentStatus(student.paymentStatus);

  admitCardArea.innerHTML = "";

  if (student.status === "confirmed" && student.rollNumber) {
    const heading = document.createElement("h3");
    heading.textContent = "Your Admit Card";

    const description = document.createElement("p");
    description.textContent =
      "Your registration has been approved. You can now print your admit card.";

    const printButton = document.createElement("button");
    printButton.className = "print-btn";
    printButton.textContent = "Print Admit Card";

    printButton.addEventListener("click", () => {
      printAdmitCard(student);
    });

    admitCardArea.append(heading, description, printButton);
  } else {
    const note = document.createElement("p");
    note.textContent =
      "Your admit card will be available here after your registration is approved.";

    admitCardArea.appendChild(note);
  }

  loginSection.style.display = "none";
  dashboard.style.display = "block";
}

function printAdmitCard(student) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print your admit card.");
    return;
  }

  const safe = (value) => String(value || "—")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>ASTRAVION Admit Card</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #14213d;
        }
        .card {
          max-width: 650px;
          margin: 30px auto;
          border: 3px solid #14213d;
          padding: 30px;
          border-radius: 12px;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #14213d;
          padding-bottom: 18px;
          margin-bottom: 20px;
        }
        .header h1 {
          margin: 0;
          letter-spacing: 2px;
        }
        .header p {
          margin: 8px 0 0;
        }
        .row {
          padding: 12px 0;
          border-bottom: 1px solid #ddd;
        }
        .label {
          display: inline-block;
          width: 155px;
          font-weight: bold;
        }
        .roll {
          text-align: center;
          font-size: 22px;
          font-weight: bold;
          margin: 22px 0;
          padding: 14px;
          background: #edf4ff;
        }
        .footer {
          margin-top: 35px;
          text-align: center;
          font-size: 12px;
        }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>SCI QORA</h1>
          <p><strong>ASTRAVION Science Olympiad 2026</strong></p>
          <p>OFFICIAL STUDENT ADMIT CARD</p>
        </div>

        <div class="roll">
          ROLL NUMBER: ${safe(student.rollNumber)}
        </div>

        <div class="row">
          <span class="label">Student Name:</span>
          ${safe(student.fullName)}
        </div>

        <div class="row">
          <span class="label">Registration ID:</span>
          ${safe(student.registrationId)}
        </div>

        <div class="row">
          <span class="label">School:</span>
          ${safe(student.school)}
        </div>

        <div class="row">
          <span class="label">Class:</span>
          ${safe(student.className)}
        </div>

        <div class="row">
          <span class="label">District:</span>
          ${safe(student.district)}
        </div>

        <div class="footer">
          Explore. Learn. Discover.<br>
          This admit card is generated by SCIQORA Student Portal.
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

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const accessCode = accessCodeInput.value.trim();

  if (!/^[a-fA-F0-9]{48}$/.test(accessCode)) {
    showMessage("Please enter a valid 48-character Student Access Code.");
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Checking Access Code...";
  showMessage("");

  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    const accessRef = doc(db, "studentAccess", accessCode);
    const accessSnap = await getDoc(accessRef);

    if (!accessSnap.exists()) {
      showMessage("Invalid Access Code. Please check and try again.");
      return;
    }

    const student = accessSnap.data();

    if (student.eventId !== "astravion-2026") {
      showMessage("This Access Code is not valid for this event.");
      return;
    }

    showDashboard(student);

  } catch (error) {
    console.error("Student Login Error:", error);
    showMessage("Login failed. Please try again. " + error.message);

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Access My Dashboard →";
  }
});

logoutButton.addEventListener("click", async () => {
  dashboard.style.display = "none";
  loginSection.style.display = "block";
  loginForm.reset();
  showMessage("You have logged out.", "#16834a");
});
