"use strict";
import { validateSignup } from "../utils/formValidator.js";
import {
  renderError,
  clearErrorMsg,
  clearInputFields,
} from "../views/signupView.js";
import { validators } from "../utils/validators.js";
import { createAccountNo } from "../utils/helpers.js";

// Import your Firebase configuration instances
import { auth, db } from "../firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore"; //  Fixed to bare module name

export class AuthManager {
  // We no longer manage a local #UserArray because Firebase Firestore handles the user collection for us globally.
  #CurrentUser;

  constructor() {
    this.#CurrentUser = null; // Will be set dynamically on login/signup
  }

  // 1. REFACTORED SIGNUP METHOD
  async signup(fullName, password, email, phoneNo, fields) {
    try {
      // Firebase automatically checks if the user exists and throws an error if they do!
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const firebaseUser = userCredential.user; // Contains the unique user uid

      // Structure your user data exactly how you had it, but using Firebase's authentic UID
      const userProfile = {
        fullName,
        email,
        phoneNo,
        accountNo: createAccountNo(),
        id: firebaseUser.uid, // Use Firebase Generated UID instead of local createId()
        balance: 10000000,
        transactions: [],
        notifications: [
          {
            id: firebaseUser.uid,
            userId: 20,
            title: "Registration Completed",
            message:
              "Your account setup has been completed successfully. Welcome to a smarter banking experience with NovaBank...",
            type: "success",
            read: false,
            createdAt: {
              time: new Date().toLocaleTimeString(),
              date: new Date().toLocaleDateString(),
            },
            icon: "✔",
          },
        ],
      };

      // Save user profile data to your Cloud Firestore 'users' collection
      await setDoc(doc(db, "users", firebaseUser.uid), userProfile);

      // Save user locally for session persistence across pages
      this.saveCurrentUser(userProfile);

      clearInputFields(fields);
      window.location.href = "dashboard.html";
    } catch (error) {
      // Handle Firebase specific errors gracefully
      if (error.code === "auth/email-already-in-use") {
        throw new Error("User already exists!");
      }
      throw new Error(error.message);
    }
  }

  // 2. REFACTORED LOGIN METHOD
  async login(email, password, fields) {
    try {
      // Authenticate via Firebase Auth
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const firebaseUser = userCredential.user;

      // Pull their user profile from Firestore using their unique UID
      const docRef = doc(db, "users", firebaseUser.uid);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("User data record does not exist!");
      }

      const userData = docSnap.data();

      // Store in current session
      this.saveCurrentUser(userData);

      clearInputFields(fields);
      window.location.href = "dashboard.html";
    } catch (error) {
      // Catch wrong passwords or missing accounts seamlessly
      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/user-not-found"
      ) {
        throw new Error("Invalid email or password!");
      }
      throw new Error(error.message);
    }
  }

  // Helper methods updated to match standard practices
  saveCurrentUser(user) {
    this.#CurrentUser = user;
    localStorage.setItem("currentUser", JSON.stringify(user));
  }

  getCurrentUser() {
    // Fallback to localStorage if the page reloaded and state cleared
    if (!this.#CurrentUser) {
      this.#CurrentUser = JSON.parse(localStorage.getItem("currentUser"));
    }
    return this.#CurrentUser;
  }

  logout() {
    this.#CurrentUser = null;
    localStorage.removeItem("currentUser");
    window.location.href = "index.html"; // Redirect to landing or login page
  }
}
