import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebase";
import { getAuthErrorMessage } from "./authErrors";
import AuthShell, { AuthField } from "./AuthShell";
import SocialLogin from "./SocialLogin";

function Login({ onSwitchToSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      console.error("Login error:", err.code, err.message);
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome Back" subtitle="Sign in to continue to Agro AI">
      <form onSubmit={handleSubmit}>
        <AuthField
          label="Email Address"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <AuthField
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? "Signing in..." : "Log In"}
        </button>
      </form>

      <SocialLogin
        actionText="Continue with"
        disabled={loading}
        onBusyChange={setLoading}
        onError={setError}
      />

      <p className="auth-switch">
        Don't have an account?{" "}
        <button type="button" onClick={onSwitchToSignup}>
          Sign up
        </button>
      </p>

      <p className="auth-legal">
        By continuing, you agree to our Terms of Service &amp; Privacy Policy
      </p>
    </AuthShell>
  );
}

export default Login;
