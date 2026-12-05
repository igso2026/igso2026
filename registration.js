
import { db, auth } from "./firebase.js";

import {
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  collection,
  doc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Generate private student access code
function generateAccessCode() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

const form = document.getElementById("registrationForm");
const message = document.getElementById("formMessage");

if (!form || !message) {
  throw new Error("Registration form elements not found.");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = form.querySelector('button[type="submit"]');

  if (!form.reportValidity()) return;

  button.disabled = true;
  button.textContent = "Submitting Application...";
  message.textContent = "";

  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    const formData = new FormData(form);

    const studentRef = doc(collection(db, "participants"));
    const registrationId = studentRef.id;

    const accessCode = generateAccessCode();

    const student = {
      fullName: formData.get("fullName").trim(),
      guardianName: formData.get("guardianName").trim(),
      guardianPhone: formData.get("guardianPhone").trim(),
      school: formData.get("school").trim(),
      className: formData.get("className").trim(),
      district: formData.get("district").trim(),

      paymentMethod: formData.get("paymentMethod"),
      senderPhone: formData.get("senderPhone").trim(),
      transactionId: formData.get("transactionId").trim(),

      registrationId,
      studentAccessId: accessCode,
      ownerUid: auth.currentUser.uid,

      eventId: "astravion-2026",
      registrationFee: 100,

      status: "pending",
      paymentStatus: "pending",

      createdAt: serverTimestamp()
    };

    const email = formData.get("email")?.trim();

    if (email) {
      student.email = email;
    }

    const accessRef = doc(db, "studentAccess", accessCode);

    const accessData = {
      registrationId,
      fullName: student.fullName,
      school: student.school,
      className: student.className,
      district: student.district,
      status: "pending",
      paymentStatus: "pending",
      rollNumber: null,
      eventId: "astravion-2026"
    };

    const batch = writeBatch(db);

    batch.set(studentRef, student);
    batch.set(accessRef, accessData);

    await batch.commit();

    message.style.color = "#16834a";
    message.style.whiteSpace = "pre-line";

    message.textContent =
      "Application submitted successfully!\n\n" +
      "Registration ID: " + registrationId + "\n\n" +
      "Student Access Code: " + accessCode + "\n\n" +
      "IMPORTANT: Save this Access Code safely. " +
      "You will need it to open your Student Dashboard.";

    form.reset();

  } catch (error) {
    console.error("Registration Error:", error);

    message.style.color = "#dc4545";
    message.textContent = "Submission failed: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Submit Registration Application →";
  }
});
