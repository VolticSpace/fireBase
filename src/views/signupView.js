"use strict";

export const renderError = function (errors) {
  clearErrorMsg();

  Object.entries(errors).forEach(([field, msg]) => {
    const errorTargetElement = document.querySelector(`.${field}_error_msg`);

    // FIX: Only attempt to render text if the target error container actually exists in the DOM
    if (errorTargetElement) {
      errorTargetElement.textContent = msg;
    } else {
      // Fallback: If no specific field element exists (like a global auth failure), use a generic alert
      alert(msg);
    }
  });
};

export const clearErrorMsg = function () {
  document
    .querySelectorAll(".error_con")
    .forEach((con) => (con.textContent = ""));
};

export const clearInputFields = function (fields) {
  // Defensive check: ensure fields collection is valid before looping
  if (fields && typeof fields.forEach === "function") {
    fields.forEach((field) => (field.value = ""));
  }
};
