
import { db, auth } from "./firebase.js";

import {
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  collection,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const form = document.getElementById("registrationForm");
const message = document.getElementById("formMessage");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = form.querySelector('button[type="submit"]');

  if (!form.reportValidity()) return;

  button.disabled = true;
  button.textContent = "Submitting Application...";
  message.textContent = "";

  try {
    // Firebase Anonymous Authentication
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    const formData = new FormData(form);

    const studentRef = doc(collection(db, "participants"));
    const registrationId = studentRef.id;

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

      registrationId: registrationId,
      eventId: "astravion-2026",
      registrationFee: 100,

      status: "pending",
      paymentStatus: "pending",

      createdAt: serverTimestamp()
    };

    const email = formData.get("email").trim();

    if (email) {
      student.email = email;
    }

    await setDoc(studentRef, student);

    message.textContent =
      "Application submitted successfully! Your Registration ID: " +
      registrationId +
      ". Please wait for payment verification.";

    message.style.color = "#16834a";

    form.reset();

  } catch (error) {
    console.error("Registration Error:", error);

    message.textContent =
      "Submission failed: " + error.message;

    message.style.color = "#dc4545";

  } finally {
    button.disabled = false;
    button.textContent = "Submit Registration Application →";
  }
});
