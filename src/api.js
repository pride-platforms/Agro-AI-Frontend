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

async function fetchWeatherDirectly(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,shortwave_radiation,et0_fao_evapotranspiration",
    hourly: "soil_moisture_0_to_7cm,soil_moisture_7_to_28cm,soil_moisture_28_to_100cm,soil_moisture_100_to_255cm",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration",
    timezone: "auto",
    forecast_days: "7",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) {
    throw new Error(`Forecast service returned an error (${response.status}).`);
  }

  const data = await response.json();
  if (!data.current || !data.daily || !data.hourly) {
    throw new Error("Forecast service returned incomplete weather data.");
  }

  return {
    success: true,
    location: {
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
    },
    current: data.current,
    forecast: data.daily,
    soil: {
      time: data.hourly.time,
      moisture_0_7cm: data.hourly.soil_moisture_0_to_7cm,
      moisture_7_28cm: data.hourly.soil_moisture_7_to_28cm,
      moisture_28_100cm: data.hourly.soil_moisture_28_to_100cm,
      moisture_100_255cm: data.hourly.soil_moisture_100_to_255cm,
    },
  };
}

// Returns { success, current, forecast, soil } for a place.
export async function fetchWeather(latitude, longitude) {
  try {
    const params = new URLSearchParams({ latitude, longitude });
    const response = await fetch(`${API_URL}/api/weather?${params}`);
    if (!response.ok) {
      throw new Error(`Weather backend returned an error (${response.status}).`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.error || "Weather data unavailable.");
    }

    return data;
  } catch (backendError) {
    console.warn("Backend weather request failed; loading forecast directly:", backendError);
    try {
      return await fetchWeatherDirectly(latitude, longitude);
    } catch (forecastError) {
      throw new Error("Could not load weather from the backend or forecast service.", {
        cause: forecastError,
      });
    }
  }
}

export async function fetchWeatherForAlerts(latitude, longitude) {
  const weather = await fetchWeather(latitude, longitude);
  return { forecast: weather.forecast };
}
