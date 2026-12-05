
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

async function loadParticipants() {
  adminMessage.textContent = "Loading participants...";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    participants = snapshot.docs.map((document) => ({
      ...document.data(),
      registrationId: document.id
    }));

    displayParticipants(participants);

    adminMessage.textContent = "Total Participants: " + participants.length;
  } catch (error) {
    adminMessage.textContent = "Could not load participants: " + error.message;
  }
}

function displayParticipants(list) {
  participantList.replaceChildren();

  list.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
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
    printButton.addEventListener("click", () => printAdmitCard(student));

    admitCell.appendChild(printButton);
    row.appendChild(admitCell);

    participantList.appendChild(row);
  });
}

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
      <title>Admit Card</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #111;
        }
        .card {
          max-width: 650px;
          margin: 30px auto;
          border: 3px solid #172554;
          padding: 25px;
          text-align: center;
        }
        h1 { color: #172554; }
        .details {
          text-align: left;
          margin-top: 30px;
          line-height: 2.2;
          font-size: 17px;
        }
        .footer {
          margin-top: 40px;
          border-top: 1px solid #777;
          padding-top: 15px;
        }
        @media print {
          body { padding: 0; }
          .card { margin: 0 auto; }
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>2nd International</h2>
        <h1>General Science Olympiad</h1>
        <h2>ADMIT CARD</h2>

        <div class="details">
          <p><b>Student Name:</b> ${escapeHTML(student.fullName)}</p>
          <p><b>Registration ID:</b> ${escapeHTML(student.registrationId)}</p>
          <p><b>School:</b> ${escapeHTML(student.school)}</p>
          <p><b>Class:</b> ${escapeHTML(student.className)}</p>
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

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

searchInput.addEventListener("input", () => {
  const search = searchInput.value.toLowerCase().trim();

  const filtered = participants.filter((student) =>
    (student.fullName || "").toLowerCase().includes(search) ||
    (student.registrationId || "").toLowerCase().includes(search) ||
    (student.school || "").toLowerCase().includes(search)
  );

  displayParticipants(filtered);
  adminMessage.textContent = "Showing " + filtered.length + " participants";
});

logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  loginForm.reset();
  loginMessage.textContent = "";
});
