
import { db, auth } from "./firebase.js";

import {
  signInAnonymously,
  onAuthStateChanged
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
  button.disabled = true;
  button.textContent = "Submitting...";

  try {
    // Wait until Firebase checks the current login
    let unsubscribe = () => {};

    const currentUser = await new Promise((resolve) => {
      unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });

    // Sign in anonymously if nobody is logged in
    if (!currentUser) {
      await signInAnonymously(auth);
    }

    const formData = new FormData(form);

    const student = {
      fullName: formData.get("fullName").trim(),
      guardianName: formData.get("guardianName").trim(),
      phone: formData.get("phone").trim(),
      guardianPhone: formData.get("guardianPhone").trim(),
      school: formData.get("school").trim(),
      className: formData.get("className").trim(),
      district: formData.get("district").trim(),
      createdAt: serverTimestamp()
    };

    const email = formData.get("email").trim();

    if (email) {
      student.email = email;
    }

    const studentRef = doc(collection(db, "participants"));

    student.registrationId = studentRef.id;

    await setDoc(studentRef, student);

    message.textContent =
      "Registration successful! Your ID: " + studentRef.id;

    message.style.color = "#38bdf8";

    form.reset();

  } catch (error) {
    console.error("Registration Error:", error);

    message.textContent =
      error.code + ": " + error.message;

    message.style.color = "#ff6b6b";

  } finally {
    button.disabled = false;
    button.textContent = "Submit Registration";
  }
});
