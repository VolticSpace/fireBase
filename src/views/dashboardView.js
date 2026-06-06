"use strict";
import { formatMovement } from "../utils/helpers.js";

export const renderTransactions = (arr, con) => {
  // 1. FIX: Clear out previous UI state markup so elements don't stack duplicates on re-render
  con.innerHTML = "";

  // 2. Fallback check for an empty history log
  if (!arr || arr.length === 0) {
    con.innerHTML = `<p style="color: white; font-size: 12px; margin-top: 8px;">
      No transactions yet
    </p>`;
    return;
  }

  let html = "";

  arr.forEach((obj) => {
    // 3. FIX: Cleaned up a syntax typo where a broken "</span></p>" snippet existed in the string template
    html += `
    <div class="transaction_detail">
      <div class="detail_left">
        <div class="flex_row">
          <p class="account_type">${obj.type}</p>
          <p class="account_id">${obj.timestamp}</p>
        </div>
      </div>
      <div class="detail_right">
        <p class="account_bal">${formatMovement({ type: obj.type, amount: obj.amount })}</p>
        <div class="account_mode">
          <p class="mode">successful</p>
        </div>
      </div>
    </div>`;
  });

  con.insertAdjacentHTML("beforeend", html);
};

export const greetUser = () => {
  const time = new Date().getHours();
  if (time < 12) {
    return "Good Morning";
  } else if (time < 18) {
    return "Good Afternoon";
  } else {
    return "Good Evening";
  }
};

export const navigatePage = (page) => {
  window.location.href = `${page}.html`;
};
