
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCPzA2Sa1ybJXLeJlGa-VsSTYwhfN6ShYI",
  authDomain: "science-olympiad-b4b96.firebaseapp.com",
  projectId: "science-olympiad-b4b96",
  storageBucket: "science-olympiad-b4b96.firebasestorage.app",
  messagingSenderId: "914891952960",
  appId: "1:914891952960:web:d23549c831f24ae04fe0a5"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
