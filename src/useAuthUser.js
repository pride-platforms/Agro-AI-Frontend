import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";

const AUTH_TIMEOUT_MS = 12000;

// Tells us who is signed in. `loading` is true until Firebase has answered.
export function useAuthUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setError(
        "Firebase authentication is taking too long. Check your internet connection."
      );
      setLoading(false);
    }, AUTH_TIMEOUT_MS);

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        clearTimeout(timeout);
        setUser(currentUser);
        setError("");
        setLoading(false);
      },
      (authError) => {
        clearTimeout(timeout);
        console.error("Firebase authentication error:", authError);
        setError(authError.message);
        setLoading(false);
      }
    );

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  return { user, loading, error };
}
