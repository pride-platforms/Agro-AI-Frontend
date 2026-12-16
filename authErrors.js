// Friendly messages for Firebase authentication errors.

const MESSAGES = {
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "Incorrect email or password.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/email-already-in-use":
    "An account with this email already exists. Try logging in instead.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your internet connection.",
  "auth/account-exists-with-different-credential":
    "An account already exists with this email using a different sign-in method. Log in with that method first.",
  "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
  "auth/unauthorized-domain":
    "This website address is not authorised for sign-in. Add it in the Firebase console under Authentication → Settings → Authorized domains.",
  "auth/operation-not-allowed":
    "This sign-in method is not turned on yet. Enable it in the Firebase console under Authentication → Sign-in method.",
};

// Closing the sign-in window is not an error worth showing.
const SILENT_CODES = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

// Returns "" when there is nothing to show the person.
export function getAuthErrorMessage(error) {
  if (SILENT_CODES.includes(error?.code)) return "";

  return MESSAGES[error?.code] || error?.message || "Something went wrong. Please try again.";
}
