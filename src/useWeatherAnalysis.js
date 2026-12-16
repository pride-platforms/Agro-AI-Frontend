import { useCallback, useEffect, useRef, useState } from "react";
import { askAgroAI } from "./api";
import { loadJSON, saveJSON } from "./storage";

const ANALYSIS_KEY = "agro_weather_ai_analysis_v2";

const ANALYSIS_REQUEST =
  "Automatically analyse this weather data for the farmer. Explain what the readings mean for farming, " +
  "identify important conditions and give practical observations. Start with a short overall summary.";

const ANALYSIS_ERROR =
  "Agro AI couldn't generate the weather explanation. Check that your AI backend is running.";

// Asks Agro AI to explain the weather whenever the weather context changes,
// and remembers the answer so it is not requested again for the same data.
export function useWeatherAnalysis(context) {
  const [saved, setSaved] = useState(() => loadJSON(ANALYSIS_KEY));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const latestContextRef = useRef(context);
  const requestedContextRef = useRef(null);

  const requestAnalysis = useCallback(async (contextToAnalyse) => {
    // Already asking about exactly this data.
    if (requestedContextRef.current === contextToAnalyse) return;
    requestedContextRef.current = contextToAnalyse;

    setLoading(true);
    setError("");

    try {
      const reply = await askAgroAI({
        message: `${contextToAnalyse}\n\n${ANALYSIS_REQUEST}`,
      });

      const result = { fingerprint: contextToAnalyse, reply, savedAt: Date.now() };
      saveJSON(ANALYSIS_KEY, result);

      // Ignore the answer if the weather changed while we were waiting.
      if (latestContextRef.current === contextToAnalyse) setSaved(result);
    } catch (err) {
      console.error("Weather analysis error:", err);
      if (latestContextRef.current === contextToAnalyse) setError(ANALYSIS_ERROR);
    } finally {
      requestedContextRef.current = null;
      if (latestContextRef.current === contextToAnalyse) setLoading(false);
    }
  }, []);

  useEffect(() => {
    latestContextRef.current = context;

    if (!context) return;

    const stored = loadJSON(ANALYSIS_KEY);

    if (stored?.fingerprint === context) {
      const timer = window.setTimeout(() => setSaved(stored), 0);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => requestAnalysis(context), 0);
    return () => window.clearTimeout(timer);
  }, [context, requestAnalysis]);

  const retry = useCallback(() => {
    if (context) requestAnalysis(context);
  }, [context, requestAnalysis]);

  // Only return an analysis that matches the weather on screen.
  const analysis = saved && saved.fingerprint === context ? saved : null;

  return { analysis, loading, error, retry };
}
