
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

const guardianSearch = document.getElementById("guardianSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");

const resultSection = document.getElementById("resultSection");
const studentProfiles = document.getElementById("studentProfiles");

const logoutButton = document.getElementById("logoutButton");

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
    searchMessage.textContent = "Please enter Guardian Mobile Number.";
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
      roll.textContent = "ROLL NO: " + (student.rollNumber || "Not assigned");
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

function printAdmitCard(student, registrationId) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print the Admit Card.");
    return;
  }

  const escapeHTML = (value) =>
    String(value || "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>IGSO Admit Card</title>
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
          padding: 15px;
          font-family: Arial, sans-serif;
          color: #111827;
        }

        .card {
          width: 5.5in;
          min-height: 8.5in;
          margin: auto;
          padding: 25px;
          border: 4px solid #172554;
          position: relative;
        }

        .header {
          text-align: center;
          border-bottom: 2px solid #172554;
          padding-bottom: 15px;
        }

        .header h1 {
          color: #172554;
          font-size: 23px;
          margin: 8px 0;
        }

        .roll {
          margin-top: 20px;
          padding: 12px;
          background: #e0e7ff;
          color: #172554;
          font-size: 19px;
          font-weight: bold;
          text-align: center;
        }

        .details {
          margin-top: 25px;
          line-height: 2.1;
          font-size: 15px;
        }

        .details p {
          margin: 5px 0;
          overflow-wrap: anywhere;
        }

        .footer {
          position: absolute;
          bottom: 25px;
          left: 25px;
          right: 25px;
          text-align: center;
          border-top: 1px solid #777;
          padding-top: 15px;
        }

        @media print {
          body {
            padding: 0;
          }

          .card {
            margin: 0;
          }
        }
      </style>
    </head>

    <body>
      <div class="card">
        <div class="header">
          <p>IGSO 2026</p>
          <h1>2nd International</h1>
          <h1>General Science Olympiad</h1>
          <h2>ADMIT CARD</h2>
        </div>

        <div class="roll">
          ROLL NO: ${escapeHTML(student.rollNumber || "Not assigned")}
        </div>

        <div class="details">
          <p><b>Student Name:</b> ${escapeHTML(student.fullName)}</p>
          <p><b>Registration ID:</b> ${escapeHTML(registrationId)}</p>
          <p><b>School:</b> ${escapeHTML(student.school)}</p>
          <p><b>Class:</b> ${escapeHTML(student.className)}</p>
          <p><b>District:</b> ${escapeHTML(student.district)}</p>
        </div>

        <div class="footer">
          <p>Authorized Signature</p>
          <p>2nd International General Science Olympiad</p>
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

logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  loginForm.reset();
  guardianSearch.value = "";
  studentProfiles.replaceChildren();
  resultSection.style.display = "none";
  searchMessage.textContent = "";
  loginMessage.textContent = "";
});
