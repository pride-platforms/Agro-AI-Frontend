// In development, Vite proxies /api to the local backend. In production, set
// VITE_API_URL when the backend is hosted on a different origin.
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const API_URL = configuredApiUrl
  ? configuredApiUrl.replace(/\/+$/, "")
  : "";
