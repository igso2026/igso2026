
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

// HTML ELEMENTS
const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const pendingApplications = document.getElementById("pendingApplications");
const pendingCount = document.getElementById("pendingCount");
const confirmedCount = document.getElementById("confirmedCount");
const rejectedCount = document.getElementById("rejectedCount");

const adminMessage = document.getElementById("adminMessage");
const refreshButton = document.getElementById("refreshButton");

const guardianSearch = document.getElementById("guardianSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");

const resultSection = document.getElementById("resultSection");
const studentProfiles = document.getElementById("studentProfiles");

const logoutButton = document.getElementById("logoutButton");

const participantsRef = collection(db, "participants");

// ADMIN AUTHENTICATION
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
  } finally {
    button.disabled = false;
  }
});

// LOAD APPLICATIONS
async function loadApplications() {
  refreshButton.disabled = true;
  adminMessage.textContent = "Loading applications...";
  pendingApplications.replaceChildren();

  try {
    const snapshot = await getDocs(participantsRef);

    let pending = 0;
    let confirmed = 0;
    let rejected = 0;

    const pendingStudents = [];

    snapshot.forEach((docSnap) => {
      const student = docSnap.data();

      if (student.status === "pending") {
        pending++;
        pendingStudents.push({
          id: docSnap.id,
          data: student
        });
      } else if (student.status === "confirmed") {
        confirmed++;
      } else if (student.status === "rejected") {
        rejected++;
      }
    });

    pendingCount.textContent = pending;
    confirmedCount.textContent = confirmed;
    rejectedCount.textContent = rejected;

    if (pendingStudents.length === 0) {
      showEmptyState(
        pendingApplications,
        "No pending applications right now."
      );
    } else {
      pendingStudents.sort((a, b) => {
        const timeA = a.data.createdAt?.seconds || 0;
        const timeB = b.data.createdAt?.seconds || 0;
        return timeB - timeA;
      });

      pendingStudents.forEach((item) => {
        createApplicationCard(item.id, item.data);
      });
    }

    adminMessage.textContent =
      "Application data loaded successfully.";

  } catch (error) {
    console.error("Application Loading Error:", error);

    adminMessage.textContent =
      "Could not load applications: " + error.message;

    showEmptyState(
      pendingApplications,
      "Application loading failed."
    );

  } finally {
    refreshButton.disabled = false;
  }
}

// CREATE PENDING APPLICATION CARD
function createApplicationCard(id, student) {
  const card = document.createElement("div");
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

  addRow(card, "Registration ID", id);
  addRow(card, "Student Name", student.fullName);
  addRow(card, "Guardian Name", student.guardianName);
  addRow(card, "Guardian Mobile", student.guardianPhone);
  addRow(card, "School", student.school);
  addRow(card, "Class", student.className);
  addRow(card, "District", student.district);
  addRow(card, "Event", "ASTRAVION Science Olympiad 2026");

  const paymentBox = document.createElement("div");
  paymentBox.className = "payment-box";

  const paymentHeading = document.createElement("h4");
  paymentHeading.textContent = "Payment Verification Details";
  paymentBox.appendChild(paymentHeading);

  addRow(paymentBox, "Payment Method", student.paymentMethod);
  addRow(paymentBox, "Registration Fee", "৳" + (student.registrationFee ?? 100));
  addRow(paymentBox, "Sender Mobile", student.senderPhone);
  addRow(paymentBox, "Transaction ID", student.transactionId);

  card.appendChild(paymentBox);

  const note = document.createElement("p");
  note.className = "subtitle";
  note.textContent =
    "Verify this transaction in your bKash or Nagad account before approval.";
  card.appendChild(note);

  pendingApplications.appendChild(card);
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
    searchMessage.textContent =
      "Please enter Guardian Mobile Number.";
    return;
  }

  searchButton.disabled = true;
  searchMessage.textContent = "Searching...";

  try {
    const studentsQuery = query(
      participantsRef,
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

    snapshot.forEach((docSnap) => {
      const student = docSnap.data();

      const profile = document.createElement("div");
      profile.className = "application-card";

      const heading = document.createElement("h3");
      heading.textContent = student.fullName || "Student";
      profile.appendChild(heading);

      addRow(profile, "Registration ID", docSnap.id);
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

  } catch (error) {
    console.error("Search Error:", error);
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
  content.textContent =
    value === undefined || value === null || value === ""
      ? "Not provided"
      : String(value);

  row.append(heading, content);
  container.appendChild(row);
}

// EMPTY STATE
function showEmptyState(container, message) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.textContent = message;
  container.appendChild(empty);
}

// REFRESH
refreshButton.addEventListener("click", loadApplications);

// ADMIN LOGOUT
logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);

    loginForm.reset();
    guardianSearch.value = "";

    studentProfiles.replaceChildren();
    pendingApplications.replaceChildren();

    resultSection.style.display = "none";
    searchMessage.textContent = "";
    adminMessage.textContent = "";
    loginMessage.textContent = "";

  } catch (error) {
    console.error("Logout Error:", error);
    alert("Logout failed: " + error.message);
  }
});
