"use strict";

export const renderNotification = (arr, con) => {
  con.innerHTML = "";

  // FIX: Clear, bulletproof condition to handle empty notification lists safely
  if (!arr || arr.length === 0) {
    con.innerHTML = `<p style="color: white; font-size: 13px; text-align: center; margin-top: 20px;">
      No notifications yet.
    </p>`;
    return;
  }

  let html = "";

  arr.forEach((item) => {
    // Destructure properties safely (providing an emergency fallback object just in case)
    const { time, date } = item.createdAt || { time: "", date: "" };

    html += `
       <div class="notification ${item.type} ${item.read === true ? "read" : "unread"}" data-notification-id="${item.id}">
           <div class="icon_real">${item.icon || "📌"}</div>
           <div class="notification-content">
             <h4>${item.title}</h4>
             <p>${item.message}</p>
             <span>${time} ${date}</span>
           </div>
       </div>
    `;
  });

  // Changed to 'beforeend' to keep chronologically loaded data lists tracking nicely
  con.insertAdjacentHTML("beforeend", html);
};
