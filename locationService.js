// Finding the farmer's location: GPS, reverse lookup and town search.

const GEOLOCATION_DENIED = 1;

const PRECISE_OPTIONS = { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 };

export function getCurrentCoordinates(options = PRECISE_OPTIONS) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(Object.assign(new Error("GPS unsupported"), { code: "unsupported" }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      reject,
      options
    );
  });
}

// Turns coordinates into a place name. If the lookup fails, the GPS
// coordinates still work, so we fall back to a generic name.
export async function reverseGeocode(latitude, longitude) {
  const fallback = {
    name: "My Current Location",
    admin1: "Zambia",
    latitude,
    longitude,
    source: "gps",
  };

  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: latitude,
      lon: longitude,
      zoom: "18",
      addressdetails: "1",
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params}`
    );

    if (!response.ok) return fallback;

    const { address = {} } = await response.json();

    return {
      ...fallback,
      name:
        address.suburb ||
        address.neighbourhood ||
        address.city_district ||
        address.residential ||
        address.village ||
        address.town ||
        address.city ||
        fallback.name,
      admin1: address.city || address.town || address.county || address.state || "Zambia",
    };
  } catch {
    return fallback;
  }
}

export async function searchZambianTowns(text) {
  const params = new URLSearchParams({
    name: text,
    count: "10",
    language: "en",
    format: "json",
    countryCode: "ZM",
  });

  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`
  );

  if (!response.ok) {
    throw new Error("Location search failed.");
  }

  const data = await response.json();

  return (data.results || []).filter((place) => place.country_code === "ZM");
}

export function describeLocationError(error) {
  if (error?.code === GEOLOCATION_DENIED) {
    return "Location permission was denied. Search for a Zambian town to see its weather.";
  }

  if (error?.code === "unsupported") {
    return "GPS is not supported by this browser. Search for your town instead.";
  }

  return "Your location could not be detected. You can search for your town instead.";
}
