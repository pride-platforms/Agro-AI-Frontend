import { getWeatherDescription } from "./weatherUtils.js";

const RAIN_PROBABILITY_NOTICE = 60;
const HEAVY_RAIN_PROBABILITY = 70;
const HEAVY_RAIN_MM = 30;

export function buildWeatherNotifications(location, weatherData) {
  const forecast = weatherData?.forecast;
  if (!forecast?.time?.length) return [];

  const locationName = location?.name || "Your area";

  return forecast.time.flatMap((date, index) => {
    const probability = Number(forecast.precipitation_probability_max?.[index] ?? 0);
    const rainfall = Number(forecast.precipitation_sum?.[index] ?? 0);
    const weatherCode = Number(forecast.weather_code?.[index]);
    const alerts = [];

    if (probability >= RAIN_PROBABILITY_NOTICE && rainfall >= 2) {
      alerts.push({
        id: `rain-${locationName}-${date}`,
        kind: "rain",
        severity: "info",
        title: index === 1 ? "Rain likely tomorrow" : "Rain in the forecast",
        body: `${locationName}: ${probability}% chance of about ${rainfall} mm of rain on ${date}. Plan field work and irrigation accordingly.`,
        date,
        locationName,
        createdAt: new Date().toISOString(),
      });
    }

    if (probability >= HEAVY_RAIN_PROBABILITY && rainfall >= HEAVY_RAIN_MM) {
      alerts.push({
        id: `flood-risk-${locationName}-${date}`,
        kind: "flood-risk",
        severity: "warning",
        title: "Heavy rain may increase local flood risk",
        body: `The forecast for ${locationName} shows ${rainfall} mm of rain with a ${probability}% chance on ${date}. This is a model-based advisory, not an official flood warning. Check local guidance and avoid low-lying areas.`,
        date,
        locationName,
        createdAt: new Date().toISOString(),
      });
    }

    if (weatherCode >= 95 && weatherCode <= 99) {
      alerts.push({
        id: `storm-${locationName}-${date}`,
        kind: "storm",
        severity: "warning",
        title: "Thunderstorms in the forecast",
        body: `${locationName}: ${getWeatherDescription(weatherCode)} are forecast for ${date}. Take care around exposed fields and check official local alerts.`,
        date,
        locationName,
        createdAt: new Date().toISOString(),
      });
    }

    return alerts;
  });
}
