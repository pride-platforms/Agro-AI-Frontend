// Helpers that turn raw weather numbers into text, icons and colours.

const WEATHER_DESCRIPTIONS = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snowfall",
  73: "Moderate snowfall",
  75: "Heavy snowfall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

export function getWeatherDescription(code) {
  return WEATHER_DESCRIPTIONS[code] || "Unknown weather condition";
}

// Name of the animated Meteocons icon for a weather code.
export function getWeatherIconName(code) {
  if (code === 0 || code === 1) return "clear-day";
  if (code === 2) return "partly-cloudy-day";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return "snow";
  if (code >= 95 && code <= 99) return "thunderstorms-day-rain";
  return "cloudy";
}

// Shown when the animated icon cannot be loaded.
export function getWeatherEmoji(code) {
  if (code === 0 || code === 1) return "☀️";
  if (code === 2) return "🌤️";
  if (code >= 95) return "⛈️";
  if (code >= 51 && code <= 82) return "🌧️";
  return "☁️";
}

export function getWeatherBackground(code) {
  if (code === undefined || code === null) {
    return "linear-gradient(160deg, #E8F5E9, #F5FAF5)";
  }

  if (code === 0 || code === 1) {
    return "linear-gradient(155deg, #55B9ED 0%, #91D5F5 48%, #D9F2FF 100%)";
  }

  if (code === 2) {
    return "linear-gradient(155deg, #79B8D9 0%, #B4D6E8 55%, #E3EEF3 100%)";
  }

  if (code === 3 || code === 45 || code === 48) {
    return "linear-gradient(155deg, #8293A3 0%, #B5C0CA 55%, #E0E5E9 100%)";
  }

  const isWet =
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99);

  if (isWet) {
    return "linear-gradient(155deg, #46596D 0%, #8495A7 55%, #C3CDD6 100%)";
  }

  if (code >= 71 && code <= 86) {
    return "linear-gradient(155deg, #A9C8DA 0%, #D2E5EF 55%, #F1F7FA 100%)";
  }

  return "linear-gradient(160deg, #A7C7D8, #E4EDF2)";
}

// Rounds a number for display. Returns "N/A" when there is no value.
export function displayValue(value, decimals = 1) {
  if (value === null || value === undefined || value === "") return "N/A";

  const number = Number(value);
  if (Number.isNaN(number)) return value;

  return Number(number.toFixed(decimals));
}

export function formatDay(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Coordinates rounded to about 1 km, so small GPS drift does not count as a
// new place (and does not trigger a fresh forecast every time).
export function getLocationKey(location) {
  return `${Number(location.latitude).toFixed(2)},${Number(location.longitude).toFixed(2)}`;
}

// The soil reading closest to the current time, or null.
export function getSoilReading(weatherData, key) {
  const soil = weatherData?.soil;
  const readings = soil?.[key];

  if (!readings?.length) return null;

  const times = soil.time || [];
  const currentTime = weatherData?.current?.time;

  if (!currentTime || !times.length) return readings[0];

  const target = new Date(currentTime).getTime();
  let closestIndex = 0;
  let smallestDifference = Infinity;

  times.forEach((time, index) => {
    const difference = Math.abs(new Date(time).getTime() - target);

    if (difference < smallestDifference) {
      smallestDifference = difference;
      closestIndex = index;
    }
  });

  return readings[closestIndex] ?? null;
}

// The six farming readings shown as cards.
export function buildFarmingCards(weatherData) {
  const current = weatherData?.current;
  const forecast = weatherData?.forecast;
  const topsoil = getSoilReading(weatherData, "moisture_0_7cm");

  return [
    {
      id: "temperature",
      title: "Temperature",
      value: displayValue(current?.temperature_2m),
      unit: "°C",
      description: "Air temperature affects crop growth, evaporation and heat stress.",
    },
    {
      id: "rainProbability",
      title: "Rain probability",
      value: displayValue(forecast?.precipitation_probability_max?.[0], 0),
      unit: "%",
      description: "The maximum forecast probability of precipitation today.",
    },
    {
      id: "rainfall",
      title: "Expected rainfall",
      value: displayValue(forecast?.precipitation_sum?.[0]),
      unit: "mm",
      description: "The total rainfall expected today. Useful when planning irrigation.",
    },
    {
      id: "soil",
      title: "Topsoil moisture",
      value: topsoil !== null ? displayValue(Number(topsoil) * 100) : "N/A",
      unit: "%",
      description:
        "Estimated water content in the top 7 cm of soil. This is model data, not a physical farm sensor.",
    },
    {
      id: "et0",
      title: "Water demand (ET₀)",
      value: displayValue(forecast?.et0_fao_evapotranspiration?.[0]),
      unit: "mm",
      description:
        "Reference evapotranspiration estimates atmospheric water demand. It helps with irrigation planning.",
    },
    {
      id: "wind",
      title: "Wind speed",
      value: displayValue(current?.wind_speed_10m),
      unit: "km/h",
      description:
        "Wind speed near 10 metres above the ground. Useful when planning spraying and other field activities.",
    },
  ];
}

// The text sent to Agro AI so it can explain the weather. Returns "" when
// there is no weather data yet.
export function buildWeatherContext(location, weatherData) {
  if (!weatherData) return "";

  const current = weatherData.current;
  const forecast = weatherData.forecast;
  const topsoil = getSoilReading(weatherData, "moisture_0_7cm");
  const topsoilPercent = topsoil !== null ? Number(topsoil) * 100 : "N/A";

  const dailyForecast = (forecast?.time || [])
    .map(
      (day, index) => `
${day}:
Condition: ${getWeatherDescription(forecast?.weather_code?.[index])}
Maximum: ${forecast?.temperature_2m_max?.[index] ?? "N/A"} °C
Minimum: ${forecast?.temperature_2m_min?.[index] ?? "N/A"} °C
Rain probability: ${forecast?.precipitation_probability_max?.[index] ?? "N/A"} %
Rainfall: ${forecast?.precipitation_sum?.[index] ?? "N/A"} mm`
    )
    .join("\n");

  return `
You are Agro AI, an agricultural intelligence assistant helping farmers in Zambia.

Interpret the following actual weather data for the farmer.
Explain what the readings mean in practical farming terms.
Discuss possible effects on crops, soil moisture, rainfall and irrigation.
Use clear, simple language.
Do not invent readings or claim certainty where the forecast is uncertain.
Mention that soil moisture is model-estimated, not a direct farm sensor reading.

LOCATION:
${location?.name || "Unknown"}
${location?.admin1 || ""}, Zambia

CURRENT WEATHER:
Temperature: ${current?.temperature_2m ?? "N/A"} °C
Feels like: ${current?.apparent_temperature ?? "N/A"} °C
Condition: ${getWeatherDescription(current?.weather_code)}
Wind speed: ${current?.wind_speed_10m ?? "N/A"} km/h

TODAY:
Maximum temperature: ${forecast?.temperature_2m_max?.[0] ?? "N/A"} °C
Minimum temperature: ${forecast?.temperature_2m_min?.[0] ?? "N/A"} °C
Rain probability: ${forecast?.precipitation_probability_max?.[0] ?? "N/A"} %
Expected rainfall: ${forecast?.precipitation_sum?.[0] ?? "N/A"} mm
ET0: ${forecast?.et0_fao_evapotranspiration?.[0] ?? "N/A"} mm
Topsoil moisture (0-7 cm): ${topsoilPercent} %

7-DAY FORECAST:${dailyForecast}

Highlight important opportunities or risks and explain what they mean.
Do not assume the farmer has a particular crop unless they tell you.
`.trim();
}
