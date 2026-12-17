import { API_URL } from "./config";

const CHAT_TIMEOUT_MS = 100000;

// Sends a message to Agro AI and returns the reply text.
// history is a list of { role: "user" | "assistant", content: string }.
export async function askAgroAI({ message, history = [], image = null }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history, image }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!data) {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || !data.success || !data.reply) {
      throw new Error(data.error || `AI server error: ${response.status}`);
    }

    return data.reply;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The AI request timed out. Please try again.", {
        cause: error,
      });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Returns { success, current, forecast, soil } for a place.
export async function fetchWeather(latitude, longitude) {
  const params = new URLSearchParams({ latitude, longitude });
  const response = await fetch(`${API_URL}/api/weather?${params}`);

  if (!response.ok) {
    throw new Error("Weather request failed.");
  }

  const data = await response.json();

  if (!data.success) {
    throw new Error(data.error || "Weather data unavailable.");
  }

  return data;
}

export async function fetchWeatherForAlerts(latitude, longitude) {
  try {
    return await fetchWeather(latitude, longitude);
  } catch (backendError) {
    console.warn("Backend weather request failed; loading alert forecast directly:", backendError);

    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      daily: "weather_code,precipitation_sum,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "7",
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!response.ok) {
      throw new Error(`Forecast service returned an error (${response.status}).`, {
        cause: backendError,
      });
    }

    const data = await response.json();
    if (!data.daily?.time?.length) {
      throw new Error("Forecast service returned incomplete alert data.", {
        cause: backendError,
      });
    }

    return { forecast: data.daily };
  }
}
