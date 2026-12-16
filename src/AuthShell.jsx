import "./auth.css";

// The green header card shared by the login and signup screens.
function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <header className="auth-hero">
          <div className="auth-logo">🌱</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>

        <div className="auth-body">{children}</div>
      </div>
    </div>
  );
}

// A labelled input.
export function AuthField({ label, ...inputProps }) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <input {...inputProps} />
    </label>
  );
}

export default AuthShell;
