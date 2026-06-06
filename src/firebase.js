// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your exact web app configuration from your second screenshot
const firebaseConfig = {
  apiKey: "AIzaSyAKbNqp_jgjWRIs2EBn5kbH1k4gs4Ufbkc",
  authDomain: "novabank-987b5.firebaseapp.com",
  projectId: "novabank-987b5",
  storageBucket: "novabank-987b5.firebasestorage.app",
  messagingSenderId: "104608509808",
  appId: "1:104608509808:web:2dc0cae76fba53aff769b5",
  measurementId: "G-QBQ44SPVP3",
};
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services to use across your managers
export const auth = getAuth(app);
export const db = getFirestore(app);
