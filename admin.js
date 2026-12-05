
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

const ADMIN_UID = "g7pxT6qalAOzmuGxEI4PJXfOR012";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const adminMessage = document.getElementById("adminMessage");
const participantList = document.getElementById("participantList");
const searchInput = document.getElementById("searchInput");
const logoutButton = document.getElementById("logoutButton");

let participants = [];

// Admin login status
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    await loadParticipants();
  } else {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
  }
});

// Login
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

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
  }
});

// Load students
async function loadParticipants() {
  adminMessage.textContent = "Loading participants...";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    participants = snapshot.docs.map((document) => ({
      ...document.data(),
      registrationId: document.id
    }));

    displayParticipants(participants);

    adminMessage.textContent =
      "Total Participants: " + participants.length;

  } catch (error) {
    adminMessage.textContent =
      "Could not load participants: " + error.message;
  }
}

// Display students
function displayParticipants(list) {
  participantList.replaceChildren();

  list.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.rollNumber || "Not assigned",
      student.registrationId,
      student.fullName,
      student.school,
      student.className,
      student.phone
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value || "";
      row.appendChild(cell);
    });

    const admitCell = document.createElement("td");
    const printButton = document.createElement("button");

    printButton.textContent = "Print Admit";
    printButton.addEventListener("click", () => {
      printAdmitCard(student);
    });

    admitCell.appendChild(printButton);
    row.appendChild(admitCell);

    participantList.appendChild(row);
  });
}

// Print Admit Card
function printAdmitCard(student) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print the Admit Card.");
    return;
  }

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

        .header h2 {
          margin: 8px 0;
          font-size: 19px;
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

          <p><b>Registration ID:</b> ${escapeHTML(student.registrationId)}</p>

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

// Protect printed information from HTML injection
function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Search students
searchInput.addEventListener("input", () => {
  const search = searchInput.value.toLowerCase().trim();

  const filtered = participants.filter((student) =>
    (student.fullName || "").toLowerCase().includes(search) ||
    (student.registrationId || "").toLowerCase().includes(search) ||
    (student.rollNumber || "").toLowerCase().includes(search) ||
    (student.school || "").toLowerCase().includes(search)
  );

  displayParticipants(filtered);

  adminMessage.textContent =
    "Showing " + filtered.length + " participants";
});

// Logout
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  loginForm.reset();
  loginMessage.textContent = "";
});
