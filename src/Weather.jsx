import { useEffect, useState } from "react";

import BottomNav from "./BottomNav";
import WeatherAIPanel from "./WeatherAIPanel";
import { askAgroAI, fetchWeather } from "./api";
import {
  describeLocationError,
  getCurrentCoordinates,
  reverseGeocode,
  searchZambianTowns,
} from "./locationService";
import { loadJSON, saveJSON } from "./storage";
import { useWeatherAnalysis } from "./useWeatherAnalysis";
import {
  buildFarmingCards,
  buildWeatherContext,
  displayValue,
  formatDay,
  getLocationKey,
  getWeatherBackground,
  getWeatherDescription,
  getWeatherEmoji,
  getWeatherIconName,
} from "./weatherUtils";
import "./Weather.css";

const WEATHER_CACHE_KEY = "agro_weather_cache_v2";
const LOCATION_KEY = "agro_weather_location_v2";
const AI_CHAT_KEY = "agro_weather_ai_chat_v2";
const WEATHER_CACHE_TIME = 30 * 60 * 1000;
const FOLLOW_UP_HISTORY_LIMIT = 12;

// The saved forecast for a place, if we have one for exactly that place.
function loadCachedWeather(location) {
  if (!location) return null;

  const cache = loadJSON(WEATHER_CACHE_KEY);
  return cache?.locationKey === getLocationKey(location) ? cache : null;
}

// Saved chats from older versions used the role "model".
function loadSavedChat() {
  const saved = loadJSON(AI_CHAT_KEY, []);

  return saved.map((item) => ({
    role: item.role === "user" ? "user" : "assistant",
    text: item.text,
  }));
}

// What Agro AI should remember from the conversation so far.
function buildFollowUpHistory(analysis, chat) {
  const history = [];

  if (analysis?.reply) {
    history.push({ role: "assistant", content: analysis.reply });
  }

  chat.slice(-FOLLOW_UP_HISTORY_LIMIT).forEach((item) => {
    history.push({ role: item.role, content: item.text });
  });

  return history;
}

function WeatherHero({ location, current, forecast, locating, iconError, onIconError, onToggleSearch, searchOpen }) {
  const code = current?.weather_code;
  const iconUrl = `https://cdn.meteocons.com/latest/svg/fill/${getWeatherIconName(code)}.svg`;

  return (
    <div className="weather-hero">
      <div className="weather-header-row">
        <h1>Weather</h1>

        <button
          type="button"
          className="weather-search-toggle"
          aria-label={searchOpen ? "Close search" : "Search locations"}
          onClick={onToggleSearch}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round">
            {searchOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </>
            )}
          </svg>
        </button>
      </div>

      {current ? (
        <>
          <p className="weather-hero-location">{location?.name || "Your location"}</p>

          <div className="weather-hero-content">
            <div className="weather-hero-text">
              <p className="weather-temperature">{displayValue(current.temperature_2m, 0)}°</p>
              <div className="weather-condition">{getWeatherDescription(code)}</div>
              <div className="weather-feels">
                Feels like {displayValue(current.apparent_temperature, 0)}°C
                <br />
                Wind {displayValue(current.wind_speed_10m)} km/h
              </div>
            </div>

            {iconError ? (
              <div className="weather-hero-fallback">{getWeatherEmoji(code)}</div>
            ) : (
              <img
                className="weather-animation"
                src={iconUrl}
                alt={getWeatherDescription(code)}
                onError={onIconError}
              />
            )}
          </div>

          <p className="weather-high-low">
            Today's high: {displayValue(forecast?.temperature_2m_max?.[0], 0)}°C · Low:{" "}
            {displayValue(forecast?.temperature_2m_min?.[0], 0)}°C
          </p>
        </>
      ) : (
        <div className="weather-hero-empty">
          {locating
            ? "Detecting your location..."
            : "Allow location access to see your local weather."}
        </div>
      )}
    </div>
  );
}

function LocationSearch({ query, onQueryChange, results, searching, locating, onSearch, onChoose, onUseMyLocation }) {
  return (
    <div className="weather-search-box">
      <form className="weather-search-form" onSubmit={onSearch}>
        <input
          type="text"
          placeholder="Search a Zambian town..."
          value={query}
          autoFocus
          onChange={(event) => onQueryChange(event.target.value)}
        />

        <button type="submit" className="weather-button" disabled={searching}>
          {searching ? "..." : "Search"}
        </button>
      </form>

      <button
        type="button"
        className="weather-search-result"
        disabled={locating}
        onClick={onUseMyLocation}
      >
        <div className="weather-search-result-name">
          📍 {locating ? "Detecting location..." : "Use my current location"}
        </div>
      </button>

      {results.map((place) => (
        <button
          key={place.id}
          type="button"
          className="weather-search-result"
          onClick={() => onChoose(place)}
        >
          <div className="weather-search-result-name">{place.name}</div>
          <div className="weather-search-result-area">{place.admin1 || "Zambia"}, Zambia</div>
        </button>
      ))}
    </div>
  );
}

function FarmingCards({ cards, expandedCard, onToggle }) {
  return (
    <div className="agro-card-grid">
      {cards.map((card) => (
        <div key={card.id} className="weather-glass agro-weather-card">
          <button type="button" onClick={() => onToggle(card.id)}>
            <span className="agro-weather-title">{card.title}</span>
            <span className="agro-weather-value">
              {card.value} {card.unit}
            </span>
            <span className="agro-weather-toggle">
              {expandedCard === card.id ? "▲ Close" : "▼ Details"}
            </span>
          </button>

          {expandedCard === card.id && (
            <div className="agro-weather-description">{card.description}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function ForecastList({ forecast }) {
  return (
    <div className="weather-glass forecast-list">
      {forecast.time.map((day, index) => (
        <div key={day} className="forecast-row">
          <div className="forecast-day">{formatDay(day)}</div>
          <div className="forecast-condition">
            {getWeatherDescription(forecast.weather_code?.[index])}
          </div>
          <div className="forecast-temps">
            {displayValue(forecast.temperature_2m_max?.[index], 0)}° /{" "}
            {displayValue(forecast.temperature_2m_min?.[index], 0)}°
          </div>
        </div>
      ))}
    </div>
  );
}

function Weather({ setPage }) {
  // Location
  const [selectedLocation, setSelectedLocation] = useState(() => loadJSON(LOCATION_KEY));
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  // Forecast. It is stored with the place it belongs to, so we never show
  // one town's weather under another town's name.
  const locationKey = selectedLocation ? getLocationKey(selectedLocation) : null;

  const [weatherEntry, setWeatherEntry] = useState(() => {
    const cached = loadCachedWeather(selectedLocation);
    return cached ? { locationKey: cached.locationKey, data: cached.data } : null;
  });

  const weatherData = weatherEntry?.locationKey === locationKey ? weatherEntry.data : null;
  const current = weatherData?.current;
  const forecast = weatherData?.forecast;

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [expandedCard, setExpandedCard] = useState(null);
  const [iconError, setIconError] = useState(false);

  // Agro AI
  const [aiOpen, setAiOpen] = useState(false);
  const [aiChat, setAiChat] = useState(loadSavedChat);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  const weatherContext = buildWeatherContext(selectedLocation, weatherData);
  const weatherAnalysis = useWeatherAnalysis(weatherContext);

  // Remember the chosen place and the follow-up chat.
  useEffect(() => {
    if (selectedLocation) saveJSON(LOCATION_KEY, selectedLocation);
  }, [selectedLocation]);

  useEffect(() => {
    saveJSON(AI_CHAT_KEY, aiChat);
  }, [aiChat]);

  async function detectLocation({ silent = false, clearChat = false } = {}) {
    setLocating(true);
    setLocationError("");

    try {
      const { latitude, longitude } = await getCurrentCoordinates();
      const place = await reverseGeocode(latitude, longitude);

      setSelectedLocation(place);
      if (clearChat) setAiChat([]);
    } catch (error) {
      if (!silent) setLocationError(describeLocationError(error));
    } finally {
      setLocating(false);
    }
  }

  // When the screen opens, find the farmer with GPS, unless they picked a
  // town by hand earlier. Failing quietly is fine if we already have a place.
  useEffect(() => {
    if (selectedLocation?.source === "search") return;

    const timer = window.setTimeout(
      () => detectLocation({ silent: Boolean(selectedLocation) }),
      0
    );

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the forecast whenever the place changes.
  useEffect(() => {
    if (!selectedLocation) return;

    let cancelled = false;
    let cachedUpdateTimer;
    const requestedKey = getLocationKey(selectedLocation);
    const cached = loadCachedWeather(selectedLocation);

    if (cached) {
      cachedUpdateTimer = window.setTimeout(() => {
        if (!cancelled) {
          setWeatherEntry({ locationKey: cached.locationKey, data: cached.data });
        }
      }, 0);

      const cacheIsFresh = Date.now() - cached.savedAt < WEATHER_CACHE_TIME;
      if (cacheIsFresh) {
        return () => {
          cancelled = true;
          window.clearTimeout(cachedUpdateTimer);
        };
      }
    }

    async function refreshWeather() {
      setWeatherLoading(true);
      setWeatherError("");
      setIconError(false);

      try {
        const data = await fetchWeather(selectedLocation.latitude, selectedLocation.longitude);

        if (cancelled) return;

        setWeatherEntry({ locationKey: requestedKey, data });
        saveJSON(WEATHER_CACHE_KEY, { locationKey: requestedKey, savedAt: Date.now(), data });
      } catch (error) {
        console.error("Weather error:", error);

        if (!cancelled) {
          setWeatherError(
            "Unable to refresh weather. Check that your Agro AI backend is running."
          );
        }
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    }

    refreshWeather();

    return () => {
      cancelled = true;
      window.clearTimeout(cachedUpdateTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationKey]);

  function toggleSearch() {
    setSearchOpen((open) => !open);
    setSearchResults([]);
    setLocationError("");
  }

  async function handleSearch(event) {
    event.preventDefault();

    const text = searchQuery.trim();
    if (!text) return;

    setSearching(true);
    setLocationError("");
    setSearchResults([]);

    try {
      const towns = await searchZambianTowns(text);

      if (towns.length === 0) {
        setLocationError("No matching towns found in Zambia.");
      } else {
        setSearchResults(towns);
      }
    } catch {
      setLocationError("Unable to search locations. Check your internet.");
    } finally {
      setSearching(false);
    }
  }

  function chooseLocation(place) {
    setSelectedLocation({ ...place, source: "search" });
    setAiChat([]); // the old follow-up chat was about another place
    setSearchQuery("");
    setSearchResults([]);
    setLocationError("");
    setWeatherError("");
    setSearchOpen(false);
  }

  async function useMyLocation() {
    await detectLocation({ clearChat: true });
    setSearchOpen(false);
  }

  async function sendFollowUp(text) {
    if (!weatherData || chatLoading) return;

    const previousChat = aiChat;

    setAiChat([...previousChat, { role: "user", text }]);
    setChatLoading(true);
    setChatError("");

    try {
      const reply = await askAgroAI({
        message: `${weatherContext}\n\nFarmer's follow-up question: ${text}`,
        history: buildFollowUpHistory(weatherAnalysis.analysis, previousChat),
      });

      setAiChat((chat) => [...chat, { role: "assistant", text: reply }]);
    } catch (error) {
      console.error("Weather chat error:", error);
      setChatError("Unable to reach Agro AI. Check that your backend is running.");
    } finally {
      setChatLoading(false);
    }
  }

  const farmingCards = buildFarmingCards(weatherData);

  return (
    <div>
      <div
        className="weather-page"
        style={{ background: getWeatherBackground(current?.weather_code) }}
      >
        <WeatherHero
          location={selectedLocation}
          current={current}
          forecast={forecast}
          locating={locating}
          iconError={iconError}
          onIconError={() => setIconError(true)}
          onToggleSearch={toggleSearch}
          searchOpen={searchOpen}
        />

        {searchOpen && (
          <LocationSearch
            query={searchQuery}
            onQueryChange={setSearchQuery}
            results={searchResults}
            searching={searching}
            locating={locating}
            onSearch={handleSearch}
            onChoose={chooseLocation}
            onUseMyLocation={useMyLocation}
          />
        )}

        {locationError && <p className="weather-error">{locationError}</p>}

        {selectedLocation && (
          <div className="weather-location-wrap">
            <div className="weather-glass weather-location-card">
              <div className="weather-location-name">{selectedLocation.name}</div>
              <div className="weather-location-area">
                {selectedLocation.admin1 || "Zambia"}, Zambia
              </div>
            </div>
          </div>
        )}

        <div className="weather-content">
          {weatherLoading && <p className="weather-status">Loading weather data...</p>}

          {weatherError && <p className="weather-error">{weatherError}</p>}

          {!selectedLocation && !weatherLoading && (
            <p className="weather-status">
              Allow location permission or use the search button to select a town.
            </p>
          )}

          {weatherData && (
            <>
              <h3 className="weather-section-heading">Farming Conditions</h3>
              <p className="weather-section-note">Important weather information for your farm.</p>

              <FarmingCards
                cards={farmingCards}
                expandedCard={expandedCard}
                onToggle={(id) => setExpandedCard(expandedCard === id ? null : id)}
              />

              {forecast?.time && (
                <>
                  <h3 className="weather-section-heading">7-Day Forecast</h3>
                  <ForecastList forecast={forecast} />
                </>
              )}

              <p className="weather-disclaimer">
                Weather forecasts and soil moisture values are model estimates. Soil moisture is
                not a direct measurement from your farm.
              </p>
            </>
          )}
        </div>
      </div>

      {weatherData && (
        <button
          type="button"
          className="weather-ai-float"
          aria-label="Open Agro AI weather explanation"
          onClick={() => setAiOpen(true)}
        >
          <svg width="29" height="29" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="m10.852 14.772-.383.923" />
            <path d="m10.852 9.228-.383-.923" />
            <path d="m13.148 14.772.382.924" />
            <path d="m13.53 8.305-.382.923" />
            <path d="m14.772 10.852.923-.383" />
            <path d="m14.772 13.148.923.383" />
            <path d="M17.997 5.125a4 4 0 0 1 2.526 5.77" />
            <path d="M18 18a4 4 0 0 0 2-7.464" />
            <path d="M4.033 17.483A4 4 0 0 0 11.46 20c.184-.31.896-.31 1.076 0a4 4 0 0 0 7.43-2.517" />
            <path d="M6 18a4 4 0 0 0-2-7.464" />
            <path d="M6.002 5.125a4 4 0 0 0-2.525 5.77" />
            <path d="M6.293 6.294a3 3 0 0 0-.287-1.098l-.004-.07a3 3 0 0 1 5.968-.543c.05.02.057.01.059 0a3 3 0 0 1 5.968.542l-.004.071a3 3 0 0 0-.287 1.098" />
          </svg>
        </button>
      )}

      {aiOpen && (
        <WeatherAIPanel
          locationName={selectedLocation?.name}
          analysis={weatherAnalysis.analysis}
          analysisLoading={weatherAnalysis.loading}
          analysisError={weatherAnalysis.error}
          onRetryAnalysis={weatherAnalysis.retry}
          chat={aiChat}
          chatLoading={chatLoading}
          chatError={chatError}
          onSend={sendFollowUp}
          onClose={() => setAiOpen(false)}
        />
      )}

      <BottomNav page="weather" setPage={setPage} />
    </div>
  );
}

export default Weather;
