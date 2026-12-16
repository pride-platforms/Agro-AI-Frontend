import { useState } from "react";
import { reload, sendEmailVerification, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { getAuthErrorMessage } from "./authErrors";
import AuthShell from "./AuthShell";

function EmailVerification({ user, onVerified }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function checkVerification() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await reload(user);

      if (user.emailVerified) {
        onVerified();
      } else {
        setMessage("Your email is not verified yet. Check your inbox and try again.");
      }
    } catch (verificationError) {
      console.error("Email verification check failed:", verificationError);
      setError(getAuthErrorMessage(verificationError));
    } finally {
      setLoading(false);
    }
  }

  async function resendVerification() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await sendEmailVerification(user);
      setMessage("A new verification link has been sent to your email.");
    } catch (verificationError) {
      console.error("Verification email could not be sent:", verificationError);
      setError(getAuthErrorMessage(verificationError));
    } finally {
      setLoading(false);
    }
  }

  async function useAnotherAccount() {
    setLoading(true);
    setError("");

    try {
      await signOut(auth);
    } catch (signOutError) {
      console.error("Sign out error:", signOutError);
      setError(getAuthErrorMessage(signOutError));
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm your email address to continue to Agro AI."
    >
      <p className="verification-copy">
        We sent a verification link to <strong>{user.email}</strong>. Open the
        link, then return here to continue.
      </p>

      {message && <div className="verification-message" role="status">{message}</div>}
      {error && <div className="auth-error" role="alert">{error}</div>}

      <button
        type="button"
        className="auth-submit"
        onClick={checkVerification}
        disabled={loading}
      >
        {loading ? "Checking..." : "I've verified my email"}
      </button>

      <button
        type="button"
        className="verification-secondary"
        onClick={resendVerification}
        disabled={loading}
      >
        Resend verification email
      </button>

      <button
        type="button"
        className="verification-secondary"
        onClick={useAnotherAccount}
        disabled={loading}
      >
        Use another account
      </button>
    </AuthShell>
  );
}

export default EmailVerification;
