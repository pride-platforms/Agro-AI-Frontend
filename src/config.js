// Address of the Agro AI backend.
// Set VITE_API_URL in a .env file to override it (for example in production).
// By default we use the same host that served the app, so a phone on the
// same Wi-Fi network as your computer can reach the backend too.
export const API_URL =
  import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;
