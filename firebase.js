
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDUV8qwmS4VluOlLmuolsFiKRt_RJ8s78E",
  authDomain: "sciqora-2344e.firebaseapp.com",
  projectId: "sciqora-2344e",
  storageBucket: "sciqora-2344e.firebasestorage.app",
  messagingSenderId: "450830307596",
  appId: "1:450830307596:web:5cced38998cd0348bd7929"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };

