import { useEffect, useState } from "react";

const THEME_KEY = "agro_theme_mode_v1";
const THEME_MODES = ["light", "dark", "system"];

function readSavedMode() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEME_MODES.includes(saved) ? saved : "system";
  } catch {
    return "system";
  }
}

// Light / dark / follow-the-phone theme handling.
export function useTheme() {
  const [themeMode, setThemeMode] = useState(readSavedMode);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  const darkMode = themeMode === "dark" || (themeMode === "system" && systemDark);

  // Remember the person's choice.
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, themeMode);
    } catch (error) {
      console.warn("Unable to save theme preference:", error);
    }
  }, [themeMode]);

  // Follow the phone's own light/dark setting.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => setSystemDark(event.matches);

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  // Let CSS know which theme is active.
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
  }, [darkMode]);

  return { themeMode, setThemeMode, systemDark, darkMode };
}
