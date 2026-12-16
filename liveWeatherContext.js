import { fetchWeather } from "./api";
import { getCurrentCoordinates } from "./locationService";

// Looking up GPS and weather on every chat message would be slow and would
// keep asking for permission, so the result is remembered for a few minutes.
const CACHE_MS = 5 * 60 * 1000;
let cached = { value: null, savedAt: 0 };

// A rough, quick location is enough for chat, and sending a message
// should never wait long for GPS.
const QUICK_LOCATION_OPTIONS = { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 };

async function loadWeatherSummary() {
  try {
    const { latitude, longitude } = await getCurrentCoordinates(QUICK_LOCATION_OPTIONS);
    const weather = await fetchWeather(latitude, longitude);

    // Send only what the AI needs, not hours of raw soil readings.
    return {
      current: weather.current,
      forecast: weather.forecast,
      topsoilMoisture0to7cm: weather.soil?.moisture_0_7cm?.[0] ?? null,
    };
  } catch (error) {
    console.log("Weather context unavailable:", error.message || error);
    return null;
  }
}

async function getWeatherSummary() {
  if (Date.now() - cached.savedAt < CACHE_MS) {
    return cached.value;
  }

  const value = await loadWeatherSummary();
  cached = { value, savedAt: Date.now() };
  return value;
}

// Adds the farmer's current weather to a chat message, if it is available.
// The visible chat history keeps the original message.
export async function addWeatherToMessage(message) {
  const weather = await getWeatherSummary();

  if (!weather) return message;

  return (
    `${message}\n\n` +
    "CURRENT WEATHER DATA FOR THE USER'S LOCATION:\n" +
    `${JSON.stringify(weather)}\n\n` +
    "Use this real weather information when answering farming questions. " +
    "Do not invent weather values. Explain when the available data is insufficient."
  );
}
