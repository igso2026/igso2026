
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

// ADMIN UID
const ADMIN_UID = "g7pxT6qalAOzmuGxEI4PJXfOR012";

// HTML ELEMENTS
const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const guardianSearch = document.getElementById("guardianSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");

const resultSection = document.getElementById("resultSection");
const studentProfiles = document.getElementById("studentProfiles");

const logoutButton = document.getElementById("logoutButton");

// ADMIN AUTHENTICATION
onAuthStateChanged(auth, (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.style.display = "none";
    dashboardSection.style.display = "block";
  } else {
    loginSection.style.display = "block";
    dashboardSection.style.display = "none";
    resultSection.style.display = "none";
  }
});

// ADMIN LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Logging in...";

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("This account is not authorized as Admin.");
    }

    loginMessage.textContent = "Login successful!";

  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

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
    searchMessage.textContent =
      "Please enter Guardian Mobile Number.";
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
      searchMessage.textContent =
        "No student found with this Guardian Mobile Number.";
      return;
    }

    searchMessage.textContent =
      snapshot.size + " student(s) found.";

    snapshot.forEach((documentSnapshot) => {
      const student = documentSnapshot.data();

      const profile = document.createElement("div");
      profile.className = "student-profile";

      const roll = document.createElement("div");
      roll.className = "roll";
      roll.textContent =
        "ROLL NO: " + (student.rollNumber || "Not assigned");

      profile.appendChild(roll);

      addRow(profile, "Registration ID", documentSnapshot.id);
      addRow(profile, "Student Name", student.fullName);
      addRow(profile, "Student Mobile", student.phone);
      addRow(profile, "Guardian Name", student.guardianName);
      addRow(profile, "Guardian Mobile", student.guardianPhone);
      addRow(profile, "School", student.school);
      addRow(profile, "Class", student.className);
      addRow(profile, "District", student.district);

      const printButton = document.createElement("button");
      printButton.textContent = "Print Admit Card";
      printButton.style.width = "100%";
      printButton.style.marginTop = "15px";

      printButton.addEventListener("click", () => {
        printAdmitCard(student, documentSnapshot.id);
      });

      profile.appendChild(printButton);
      studentProfiles.appendChild(profile);
    });

    resultSection.style.display = "block";

  } catch (error) {
    console.error(error);

    searchMessage.textContent =
      "Search failed: " + error.message;

  } finally {
    searchButton.disabled = false;
  }
}

// PROFILE ROW
function addRow(container, label, value) {
  const row = document.createElement("div");
  row.className = "profile-row";

  const heading = document.createElement("strong");
  heading.textContent = label;

  const content = document.createElement("span");
  content.textContent = value || "Not provided";

  row.appendChild(heading);
  row.appendChild(content);

  container.appendChild(row);
}

// HTML ESCAPE
function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// PROFESSIONAL ASTRAVION ADMIT CARD
function printAdmitCard(student, registrationId) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print the Admit Card.");
    return;
  }

  const rollNumber = escapeHTML(
    student.rollNumber || "Not assigned"
  );

  const studentName = escapeHTML(student.fullName);
  const school = escapeHTML(student.school);
  const className = escapeHTML(student.className);
  const district = escapeHTML(student.district);
  const safeRegistrationId = escapeHTML(registrationId);

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">

    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">

      <title>SCIQORA | ASTRAVION Admit Card</title>

      <style>
        @page {
          size: 5.5in 8.5in;
          margin: 0;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 20px;
          background: #e5e7eb;
          font-family: Arial, Helvetica, sans-serif;
          color: #172554;
        }

        .card {
          width: 5.5in;
          height: 8.5in;
          margin: auto;
          padding: 13px;
          background: #ffffff;
          position: relative;
          overflow: hidden;
          border: 3px solid #172554;
        }

        .inner {
          height: 100%;
          border: 1px solid #c59b45;
          padding: 19px;
          position: relative;
        }

        .top-line {
          height: 7px;
          background: linear-gradient(
            90deg,
            #172554,
            #c59b45,
            #172554
          );
          margin-bottom: 17px;
        }

        .brand {
          text-align: center;
        }

        .logo {
          width: 76px;
          height: 76px;
          margin: 0 auto 8px;
          display: block;
        }

        .brand-small {
          font-size: 11px;
          letter-spacing: 3px;
          color: #a17a2f;
          font-weight: bold;
          margin: 0 0 7px;
        }

        .brand h1 {
          font-size: 25px;
          line-height: 1.2;
          margin: 0;
          color: #172554;
          letter-spacing: 2px;
        }

        .brand h2 {
          font-size: 16px;
          margin: 6px 0;
          color: #334155;
          font-weight: 600;
        }

        .year {
          font-size: 12px;
          color: #64748b;
          letter-spacing: 2px;
          margin-top: 7px;
        }

        .admit-label {
          margin: 20px 0;
          padding: 11px;
          background: #172554;
          color: #ffffff;
          text-align: center;
          font-size: 19px;
          font-weight: bold;
          letter-spacing: 4px;
          border-bottom: 4px solid #c59b45;
        }

        .roll-box {
          border: 2px solid #c59b45;
          background: #fffdf7;
          text-align: center;
          padding: 13px 8px;
          margin-bottom: 20px;
        }

        .roll-label {
          font-size: 10px;
          color: #64748b;
          letter-spacing: 3px;
          font-weight: bold;
          margin-bottom: 7px;
        }

        .roll-number {
          font-size: 20px;
          color: #172554;
          font-weight: bold;
          letter-spacing: 1px;
          overflow-wrap: anywhere;
        }

        .section-title {
          font-size: 12px;
          color: #a17a2f;
          font-weight: bold;
          letter-spacing: 2px;
          border-bottom: 1px solid #d6c08e;
          padding-bottom: 7px;
          margin-bottom: 12px;
        }

        .details {
          margin-top: 5px;
        }

        .detail-row {
          display: flex;
          align-items: flex-start;
          border-bottom: 1px solid #e2e8f0;
          padding: 11px 2px;
          font-size: 12px;
          line-height: 1.5;
        }

        .detail-label {
          width: 38%;
          flex-shrink: 0;
          color: #64748b;
          font-weight: bold;
        }

        .detail-value {
          width: 62%;
          color: #172554;
          font-weight: bold;
          overflow-wrap: anywhere;
        }

        .registration {
          margin-top: 17px;
          padding: 11px;
          background: #f8fafc;
          border-left: 4px solid #c59b45;
        }

        .registration-label {
          font-size: 10px;
          color: #64748b;
          margin-bottom: 5px;
          letter-spacing: 1px;
        }

        .registration-value {
          font-size: 11px;
          font-weight: bold;
          color: #172554;
          overflow-wrap: anywhere;
        }

        .notice {
          margin-top: 18px;
          padding: 10px;
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          font-size: 10px;
          line-height: 1.6;
          color: #475569;
          text-align: center;
        }

        .signature-area {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 40px;
          gap: 25px;
        }

        .signature {
          width: 45%;
          text-align: center;
          font-size: 10px;
          color: #475569;
          border-top: 1px solid #64748b;
          padding-top: 7px;
        }

        .footer {
          position: absolute;
          bottom: 13px;
          left: 19px;
          right: 19px;
          text-align: center;
          border-top: 1px solid #d6c08e;
          padding-top: 9px;
          font-size: 9px;
          color: #64748b;
          letter-spacing: 1px;
        }

        .gold-dot {
          color: #c59b45;
        }

        @media print {
          body {
            padding: 0;
            background: #ffffff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .card {
            margin: 0;
            box-shadow: none;
          }
        }
      </style>
    </head>

    <body>

      <div class="card">
        <div class="inner">

          <div class="top-line"></div>

          <div class="brand">

            <svg class="logo"
              viewBox="0 0 100 100"
              xmlns="http://www.w3.org/2000/svg">

              <circle cx="50" cy="50" r="45"
                fill="#172554"/>

              <circle cx="50" cy="50" r="39"
                fill="none"
                stroke="#c59b45"
                stroke-width="2"/>

              <ellipse cx="50" cy="50"
                rx="30" ry="12"
                fill="none"
                stroke="#ffffff"
                stroke-width="3"/>

              <ellipse cx="50" cy="50"
                rx="30" ry="12"
                fill="none"
                stroke="#ffffff"
                stroke-width="3"
                transform="rotate(60 50 50)"/>

              <ellipse cx="50" cy="50"
                rx="30" ry="12"
                fill="none"
                stroke="#ffffff"
                stroke-width="3"
                transform="rotate(120 50 50)"/>

              <circle cx="50" cy="50" r="5"
                fill="#c59b45"/>

              <circle cx="50" cy="20" r="3"
                fill="#c59b45"/>

            </svg>

            <p class="brand-small">SCIQORA PRESENTS</p>

            <h1>ASTRAVION</h1>

            <h2>Science Olympiad</h2>

            <div class="year">2026 EDITION</div>

          </div>

          <div class="admit-label">
            ADMIT CARD
          </div>

          <div class="roll-box">
            <div class="roll-label">OFFICIAL ROLL NUMBER</div>
            <div class="roll-number">${rollNumber}</div>
          </div>

          <div class="section-title">
            PARTICIPANT INFORMATION
          </div>

          <div class="details">

            <div class="detail-row">
              <div class="detail-label">Student Name</div>
              <div class="detail-value">${studentName}</div>
            </div>

            <div class="detail-row">
              <div class="detail-label">School / Institution</div>
              <div class="detail-value">${school}</div>
            </div>

            <div class="detail-row">
              <div class="detail-label">Class</div>
              <div class="detail-value">${className}</div>
            </div>

            <div class="detail-row">
              <div class="detail-label">District</div>
              <div class="detail-value">${district}</div>
            </div>

          </div>

          <div class="registration">
            <div class="registration-label">
              REGISTRATION ID
            </div>

            <div class="registration-value">
              ${safeRegistrationId}
            </div>
          </div>

          <div class="notice">
            This Admit Card is issued for the
            ASTRAVION Science Olympiad 2026.
            Please bring this card during the examination.
          </div>

          <div class="signature-area">
            <div class="signature">
              Participant's Signature
            </div>

            <div class="signature">
              Authorized Signature
            </div>
          </div>

          <div class="footer">
            <span class="gold-dot">◆</span>
            SCIQORA · ASTRAVION SCIENCE OLYMPIAD
            <span class="gold-dot">◆</span>
          </div>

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

// ADMIN LOGOUT
logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);

    loginForm.reset();
    guardianSearch.value = "";

    studentProfiles.replaceChildren();
    resultSection.style.display = "none";

    searchMessage.textContent = "";
    loginMessage.textContent = "";

  } catch (error) {
    console.error("Logout Error:", error);
    alert("Logout failed: " + error.message);
  }
});
