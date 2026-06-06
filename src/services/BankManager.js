"use strict";
import { AuthManager } from "./AuthManager.js";
import { formatCurrency } from "../utils/helpers.js";

// Import Firestore utilities
import { db } from "../firebase.js";
import {
  collection,
  query,
  where,
  getDocs,
  runTransaction,
  doc,
} from "firebase/firestore";

export class BankManager extends AuthManager {
  constructor() {
    super();
  }

  getBalanceAmount() {
    return this.getCurrentUser().balance;
  }

  getBalance() {
    const currentUser = this.getCurrentUser();
    return `${formatCurrency(currentUser.balance)}`;
  }

  getTransaction() {
    return this.getCurrentUser().transactions || [];
  }

  // REFACTORED ASYNC TRANSFER METHOD
  async transfer(inputs) {
    const currentCachedUser = this.getCurrentUser();

    // 1. Edge Case: Check if user is trying to transfer to themselves
    if (currentCachedUser.accountNo === inputs.accountNo) {
      await this.#logFailedTransferNotification(
        currentCachedUser.id,
        "You tried transferring to yourself",
      );
      throw new Error("You cannot transfer to yourself");
    }

    // 2. Query Firestore to find the receiver by their unique account number
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("accountNo", "==", inputs.accountNo));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      await this.#logFailedTransferNotification(
        currentCachedUser.id,
        "You tried to transfer to an invalid account number",
      );
      throw new Error("Invalid Account Number");
    }

    // Capture receiver document details
    const receiverDoc = querySnapshot.docs[0];
    const receiverData = receiverDoc.data();
    const receiverId = receiverDoc.id;

    // References to the actual database documents
    const senderDocRef = doc(db, "users", currentCachedUser.id);
    const receiverDocRef = doc(db, "users", receiverId);

    const txReference = `TNX${Date.now()}`;
    const timestampDate = new Date().toLocaleDateString();
    const timestampTime = new Date().toLocaleTimeString();

    try {
      // 3. Execute atomicity via Firestore Transactions
      const updatedSenderData = await runTransaction(
        db,
        async (transaction) => {
          const senderSnapshot = await transaction.get(senderDocRef);
          if (!senderSnapshot.exists()) {
            throw new Error("Sender document does not exist!");
          }

          const senderData = senderSnapshot.get();

          // Check if sender has enough money inside the transaction safety window
          if (senderData.balance < inputs.amount) {
            throw new Error("Insufficient balance");
          }

          // Calculate target changes
          const newSenderBalance = senderData.balance - Number(inputs.amount);
          const newReceiverBalance =
            receiverData.balance + Number(inputs.amount);

          // Append historical data elements safely
          const senderTransactions = senderData.transactions || [];
          const senderNotifications = senderData.notifications || [];
          const receiverTransactions = receiverData.transactions || [];
          const receiverNotifications = receiverData.notifications || [];

          senderTransactions.push({
            amount: inputs.amount,
            sender: senderData.fullName,
            receiver: receiverData.fullName,
            type: "transfer",
            timestamp: timestampDate,
            reference: txReference,
            naration: inputs.naration || "",
          });

          receiverTransactions.push({
            amount: inputs.amount,
            sender: senderData.fullName,
            receiver: receiverData.fullName,
            type: "deposit",
            timestamp: timestampDate,
            reference: txReference,
          });

          senderNotifications.push({
            id: txReference,
            title: "Transfer Alert",
            message: `Your transfer of NGN ${inputs.amount} to ${receiverData.fullName}[${receiverData.accountNo}] was successful`,
            type: "success",
            read: false,
            createdAt: { time: timestampTime, date: timestampDate },
            reference: txReference,
            icon: "✔",
          });

          receiverNotifications.push({
            id: txReference,
            title: "Credit Alert",
            message: `You received NGN ${inputs.amount} from ${senderData.fullName} [${senderData.accountNo}] which has been added to your balance`,
            type: "success",
            read: false,
            createdAt: { time: timestampTime, date: timestampDate },
            reference: txReference,
            icon: "✔",
          });

          // Write updates back atomically
          transaction.update(senderDocRef, {
            balance: newSenderBalance,
            transactions: senderTransactions,
            notifications: senderNotifications,
          });

          transaction.update(receiverDocRef, {
            balance: newReceiverBalance,
            transactions: receiverTransactions,
            notifications: receiverNotifications,
          });

          // Return updated sender values to sync client side cache state
          return {
            ...senderData,
            balance: newSenderBalance,
            transactions: senderTransactions,
            notifications: senderNotifications,
          };
        },
      );

      // 4. Update the local application state session
      this.saveCurrentUser(updatedSenderData);

      return {
        success: true,
        message: "Transfer successful",
      };
    } catch (error) {
      // Catch balance issues from within the cloud validation transaction block
      if (error.message === "Insufficient balance") {
        await this.#logFailedTransferNotification(
          currentCachedUser.id,
          "Your balance is too low to perform this transaction",
        );
      }
      throw error;
    }
  }

  // Private Helper to safely drop warnings back into the database profiles on failures
  async #logFailedTransferNotification(userId, messageText) {
    try {
      const userDocRef = doc(db, "users", userId);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        const currentNotifications = data.notifications || [];

        currentNotifications.push({
          id: `ERR${Date.now()}`,
          title: "Transfer Failed",
          message: messageText,
          type: "warning",
          read: false,
          createdAt: {
            time: new Date().toLocaleTimeString(),
            date: new Date().toLocaleDateString(),
          },
          reference: `TNX${Date.now()}`,
          icon: "📌",
        });

        // Save back updates immediately
        await setDoc(
          userDocRef,
          { notifications: currentNotifications },
          { merge: true },
        );

        // Refresh local cache representation layer
        this.saveCurrentUser({ ...data, notifications: currentNotifications });
      }
    } catch (e) {
      console.error("Failed handling error notification update: ", e);
    }
  }
}
