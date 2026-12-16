import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { auth } from "./firebase";
import { getAuthErrorMessage } from "./authErrors";

// Some phone browsers block pop-ups. When that happens we switch to a full
// page redirect, and Firebase signs the person in when they come back.
const REDIRECT_FALLBACK_CODES = [
  "auth/popup-blocked",
  "auth/operation-not-supported-in-this-environment",
];

function createGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

function createFacebookProvider() {
  const provider = new FacebookAuthProvider();
  provider.addScope("email");
  return provider;
}

async function signInWith(provider) {
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    if (REDIRECT_FALLBACK_CODES.includes(error.code)) {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw error;
  }
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="white"
        d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971h-1.513c-1.491 0-1.956.931-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
      />
    </svg>
  );
}

// Google and Facebook buttons shared by the login and signup screens.
// `actionText` is the start of each button label, e.g. "Continue with".
function SocialLogin({ actionText, disabled, onBusyChange, onError }) {
  async function handleSignIn(createProvider) {
    onBusyChange(true);
    onError("");

    try {
      await signInWith(createProvider());
    } catch (error) {
      console.error("Social sign-in error:", error.code, error.message);
      onError(getAuthErrorMessage(error));
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <>
      <div className="auth-divider">
        <span>or {actionText.toLowerCase()}</span>
      </div>

      <button
        type="button"
        className="social-button social-google"
        disabled={disabled}
        onClick={() => handleSignIn(createGoogleProvider)}
      >
        <GoogleIcon />
        {actionText} Google
      </button>

      <button
        type="button"
        className="social-button social-facebook"
        disabled={disabled}
        onClick={() => handleSignIn(createFacebookProvider)}
      >
        <FacebookIcon />
        {actionText} Facebook
      </button>
    </>
  );
}

export default SocialLogin;
