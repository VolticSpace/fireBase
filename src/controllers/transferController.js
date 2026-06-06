"use strict";
import { TransferManager } from "../services/TransactionManager.js";
import { navigatePage } from "../views/dashboardView.js";

const balance = document.querySelector(".trans_bal");
const accountNumberInput = document.querySelector(".account_number_input");
const accountNameInput = document.querySelector(".account_name_input");
const amountInput = document.querySelector(".amount_input");
const transMsgInput = document.querySelector(".transfer_msg_input");
const transferBtn = document.querySelector(".transfer_btn");
const transferForm = document.querySelector(".transfer_form");
const bottomNav = document.querySelectorAll(".action_con");

// Assumes TransferManager inherits from BankManager/AuthManager
const transferManager = new TransferManager();

bottomNav.forEach((nav) => {
  nav.addEventListener("click", (e) => {
    bottomNav.forEach((item) => item.classList.remove("active"));
    nav.classList.add("active");
    const target = e.target.closest(".action_con");
    const pageLink = target.dataset.link;
    navigatePage(pageLink);
  });
});

const renderTransferUI = () => {
  // Removed transferManager.saveUser() since database data state is handled remotely now
  balance.textContent = transferManager.getBalance();
};

// UPDATED: Added 'async' keyword to handle the cloud database promise lifecycle safely
transferBtn.addEventListener("click", async (e) => {
  e.preventDefault();

  // Basic front-end input safety checks
  if (!accountNumberInput.value || !amountInput.value) {
    alert("Please fill in the required account number and amount fields.");
    return;
  }

  // Disable button and change layout text during live network transaction processing
  transferBtn.disabled = true;
  const originalBtnText = transferBtn.textContent;
  transferBtn.textContent = "Processing Transfer...";

  try {
    // UPDATED: Await the cloud transaction success window completion safely
    await transferManager.transfer({
      accountNo: accountNumberInput.value, // Removed Number() wrapper to avoid losing leading zeros
      amount: Number(amountInput.value),
      naration: transMsgInput.value,
    });

    // Refresh the local UI parameters showing the new balance deduction snapshot
    renderTransferUI();
    alert("Transfer successful!");

    // Clear out input fields only on a completed execution path
    transferForm
      .querySelectorAll("input")
      .forEach((input) => (input.value = ""));
  } catch (err) {
    // Gracefully throw account missing validations or low balance alerts out to UI layer
    alert(err.message);
  } finally {
    // Always restore actionable interaction attributes back to original states
    transferBtn.disabled = false;
    transferBtn.textContent = originalBtnText;
  }
});

// Initial load rendering display layout
renderTransferUI();
