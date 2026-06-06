"use strict";
import { AuthManager } from "../services/AuthManager.js";
import { renderNotification } from "../views/notificationView.js";

// Import Firestore utilities to push the read status updates to the cloud
import { db } from "../firebase.js";
import { doc, updateDoc } from "firebase/firestore";

const notificationManager = new AuthManager();
const notificationsCon = document.querySelector(".notifications-container");

const markAllReadBtn = document.querySelector(".mark_read_btn");
const markReadBtn = document.querySelector(".mark_read_btn");

// 1. INITIAL RENDER
const currentUser = notificationManager.getCurrentUser();

if (!currentUser) {
  window.location.href = "index.html";
} else {
  renderNotification(currentUser.notifications || [], notificationsCon);
}

// 2. MARK ALL READ ACTION (UPDATED FOR ASYNC FIREBASE)
markAllReadBtn.addEventListener("click", async (e) => {
  e.preventDefault();

  const user = notificationManager.getCurrentUser();
  if (!user || !user.notifications) return;

  // Mutate all notifications to read: true
  user.notifications.forEach((notification) => (notification.read = true));

  try {
    // Save to local cache state instantly for seamless UI updates
    notificationManager.saveCurrentUser(user);

    // Persist the change to your Firebase Firestore backend
    const userDocRef = doc(db, "users", user.id);
    await updateDoc(userDocRef, {
      notifications: user.notifications,
    });

    // Optional: Re-render or reload to update the UI visuals immediately
    window.location.reload();
  } catch (error) {
    console.error("Failed to mark all notifications as read:", error.message);
  }
});

// 3. MARK SINGLE NOTIFICATION READ ACTION (UPDATED FOR ASYNC FIREBASE)
notificationsCon.addEventListener("click", async (e) => {
  e.preventDefault();
  const notificationHtml = e.target.closest(".notification");
  if (!notificationHtml) return;

  // Assumes your DOM element has a matching data attribute (e.g., data-notification-id)
  const notificationHtmlId = notificationHtml.dataset.notificationId;
  const user = notificationManager.getCurrentUser();

  if (!user || !user.notifications) return;

  // Find the targeted notification item in the local array
  const targetNotification = user.notifications.find(
    (notification) => String(notification.id) === String(notificationHtmlId),
  );

  if (!targetNotification) return;

  // Mutate values locally
  targetNotification.read = true;
  notificationHtml.classList.add("read");

  try {
    // Save state locally
    notificationManager.saveCurrentUser(user);

    // Save the newly mutated array into Firebase Firestore
    const userDocRef = doc(db, "users", user.id);
    await updateDoc(userDocRef, {
      notifications: user.notifications,
    });
  } catch (error) {
    console.error(
      "Failed to update notification status in Firestore:",
      error.message,
    );
  }
});
