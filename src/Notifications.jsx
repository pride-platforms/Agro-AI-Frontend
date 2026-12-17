import { useCallback, useEffect, useMemo, useState } from "react";
import BottomNav from "./BottomNav";
import { fetchWeather } from "./api";
import { loadJSON, saveJSON } from "./storage";
import {
  buildWeatherNotifications,
} from "./notificationUtils";
import {
  fetchUserNotifications,
  registerForPushNotifications,
  unregisterPushNotifications,
  updateUserNotification,
} from "./pushNotifications";
import "./Notifications.css";

const LOCATION_KEY = "agro_weather_location_v2";
const NOTIFICATION_STATE_KEY = "agro_notification_state_v1";

const ICONS = {
  rain: "☔",
  "flood-risk": "⚠",
  storm: "⛈",
  ai: "✧",
};

function getLocalState(uid) {
  const allStates = loadJSON(NOTIFICATION_STATE_KEY, {});
  return allStates?.[uid] || { read: [], dismissed: [] };
}

function saveLocalState(uid, state) {
  const allStates = loadJSON(NOTIFICATION_STATE_KEY, {});
  saveJSON(NOTIFICATION_STATE_KEY, { ...allStates, [uid]: state });
}

function getAlertTime(alert) {
  const value = alert.createdAt;
  const date = value?.toDate ? value.toDate() : new Date(value || alert.date);
  if (Number.isNaN(date.getTime())) return "Forecast";
  return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

function Notifications({ setPage, user, onAskAI }) {
  const [alerts, setAlerts] = useState([]);
  const [readIds, setReadIds] = useState(() => getLocalState(user.uid).read);
  const [dismissedIds, setDismissedIds] = useState(() => getLocalState(user.uid).dismissed);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(
    () => loadJSON(`agro_push_enabled_${user.uid}`, false)
  );
  const [error, setError] = useState("");
  const [location, setLocation] = useState(() => loadJSON(LOCATION_KEY));
  const [filter, setFilter] = useState("all");

  const refreshAlerts = useCallback(async () => {
    setRefreshing(true);
    setError("");

    const results = await Promise.allSettled([
      fetchUserNotifications(user),
      location
        ? fetchWeather(location.latitude, location.longitude).then((weather) =>
            buildWeatherNotifications(location, weather)
          )
        : Promise.resolve([]),
    ]);

    const serverResult = results[0];
    const weatherResult = results[1];
    const nextAlerts = [];

    if (serverResult.status === "fulfilled") {
      nextAlerts.push(...serverResult.value);
    } else {
      console.error("Could not load server notifications:", serverResult.reason);
    }

    if (weatherResult.status === "fulfilled") {
      nextAlerts.push(...weatherResult.value);
    } else {
      console.error("Could not refresh weather alerts:", weatherResult.reason);
    }

    if (serverResult.status === "rejected" && weatherResult.status === "rejected") {
      setError("Could not load alerts. Check your connection and try again.");
    } else if (!location) {
      setError("Choose a location on the Weather screen to get local forecast alerts.");
    }

    const uniqueByForecast = new Map();
    nextAlerts.forEach((alert) => {
      const key = `${alert.kind}:${alert.date}:${alert.locationName || location?.name || ""}`;
      const existing = uniqueByForecast.get(key);
      if (!existing || alert.source === "server") uniqueByForecast.set(key, alert);
    });

    const uniqueAlerts = Array.from(uniqueByForecast.values()).sort((a, b) => {
      const severityOrder = { warning: 0, info: 1 };
      return (severityOrder[a.severity] ?? 2) - (severityOrder[b.severity] ?? 2) ||
        String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || ""));
    });

    setAlerts(uniqueAlerts);
    setRefreshing(false);
  }, [location, user]);

  useEffect(() => {
    let active = true;

    async function loadAlerts() {
      setLoading(true);
      await refreshAlerts();
      if (active) setLoading(false);
    }

    loadAlerts();
    return () => {
      active = false;
    };
  }, [refreshAlerts]);

  useEffect(() => {
    saveLocalState(user.uid, { read: readIds, dismissed: dismissedIds });
  }, [dismissedIds, readIds, user.uid]);

  const visibleAlerts = useMemo(
    () => alerts.filter((alert) => {
      if (dismissedIds.includes(alert.id) || alert.dismissed) return false;
      return filter === "all" || alert.kind === filter;
    }),
    [alerts, dismissedIds, filter]
  );

  async function markRead(alert) {
    if (readIds.includes(alert.id)) return;
    setReadIds((current) => [...current, alert.id]);

    if (alert.source === "server") {
      try {
        await updateUserNotification(user, alert.id, { read: true });
      } catch (updateError) {
        console.error("Could not mark notification as read:", updateError);
        setError("Could not sync the read status. Your change is saved on this device.");
      }
    }
  }

  async function dismissAlert(alert) {
    setDismissedIds((current) => [...current, alert.id]);

    if (alert.source === "server") {
      try {
        await updateUserNotification(user, alert.id, { dismissed: true });
      } catch (updateError) {
        console.error("Could not dismiss notification:", updateError);
        setError("Could not sync dismissal. The alert is hidden on this device.");
      }
    }
  }

  async function enablePush() {
    setPushLoading(true);
    setError("");

    try {
      const savedLocation = loadJSON(LOCATION_KEY);
      if (savedLocation) setLocation(savedLocation);

      await registerForPushNotifications(user, savedLocation);
      setPushEnabled(true);
      saveJSON(`agro_push_enabled_${user.uid}`, true);
    } catch (pushError) {
      console.error("Push registration failed:", pushError);
      setError(pushError.message || "Could not enable push notifications.");
    } finally {
      setPushLoading(false);
    }
  }

  async function disablePush() {
    setPushLoading(true);
    setError("");

    try {
      await unregisterPushNotifications(user);
      setPushEnabled(false);
      saveJSON(`agro_push_enabled_${user.uid}`, false);
    } catch (pushError) {
      console.error("Push unregistration failed:", pushError);
      setError(pushError.message || "Could not disable push notifications.");
    } finally {
      setPushLoading(false);
    }
  }

  return (
    <div className="notifications-screen themed">
      <header className="notifications-header">
        <div>
          <p className="notifications-eyebrow">AGRO AI · FARM ALERTS</p>
          <h1>Notifications</h1>
          <p className="notifications-subtitle">
            {location?.name
              ? `Weather and farming updates for ${location.name}`
              : "Weather and farming updates for your area"}
          </p>
        </div>
        <button
          type="button"
          className="notifications-refresh"
          aria-label="Refresh notifications"
          onClick={refreshAlerts}
          disabled={refreshing}
        >
          {refreshing ? "…" : "↻"}
        </button>
      </header>

      <section className="push-card">
        <span className="push-card-icon">🔔</span>
        <div className="push-card-copy">
          <strong>{pushEnabled ? "Push alerts are enabled" : "Get timely farm alerts"}</strong>
          <span>
            {pushEnabled
              ? "Weather and risk updates can reach this device."
              : "Enable alerts for rain forecasts and severe-weather risk updates."}
          </span>
        </div>
        <button
          type="button"
          onClick={pushEnabled ? disablePush : enablePush}
          disabled={pushLoading}
        >
          {pushLoading ? "Working…" : pushEnabled ? "Disable" : "Enable"}
        </button>
      </section>

      {error && (
        <div className="notifications-error" role="alert">
          <span>{error}</span>
          {!location && (
            <button type="button" onClick={() => setPage("weather")}>Choose location</button>
          )}
        </div>
      )}

      <div className="notifications-toolbar">
        <h2>Recent alerts</h2>
        <span>
          {visibleAlerts.filter((alert) => !readIds.includes(alert.id) && !alert.read).length} new
        </span>
      </div>

      <div className="notification-filters" role="tablist" aria-label="Filter notifications">
        {[
          ["all", "All"],
          ["rain", "Rain"],
          ["flood-risk", "Risk alerts"],
          ["storm", "Storms"],
          ["ai", "Agro AI"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            className={filter === id ? "active" : ""}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="notifications-loading" aria-live="polite">
          <span className="notifications-spinner" />
          Checking your forecast…
        </div>
      ) : visibleAlerts.length ? (
        <div className="notification-list">
          {visibleAlerts.map((alert) => {
            const isRead = readIds.includes(alert.id) || alert.read;
            return (
              <article
                key={alert.id}
                className={`notification-card ${alert.severity || "info"} ${isRead ? "read" : "unread"}`}
              >
                <div className="notification-icon" aria-hidden="true">
                  {ICONS[alert.kind] || "✧"}
                </div>
                <div className="notification-content">
                  <div className="notification-meta">
                    <span className={`notification-type ${alert.severity || "info"}`}>
                      {alert.kind === "flood-risk" ? "RISK ADVISORY" : alert.kind.toUpperCase()}
                    </span>
                    <time>{getAlertTime(alert)}</time>
                  </div>
                  <h3>{alert.title}</h3>
                  <p>{alert.body}</p>
                  {alert.kind === "flood-risk" && (
                    <p className="notification-disclaimer">
                      Forecast-based guidance only; not an official emergency warning.
                    </p>
                  )}
                  <div className="notification-actions">
                    <button
                      type="button"
                      onClick={() => {
                        markRead(alert);
                        onAskAI(
                          `Explain this weather alert for ${alert.locationName || location?.name || "my area"} in Zambia and give practical farming advice. Alert: ${alert.title}. ${alert.body}`
                        );
                      }}
                    >
                      Ask Agro AI
                    </button>
                    {!isRead && (
                      <button type="button" onClick={() => markRead(alert)}>Mark read</button>
                    )}
                    <button type="button" onClick={() => dismissAlert(alert)}>Dismiss</button>
                  </div>
                </div>
                {!isRead && <span className="notification-unread-dot" aria-label="Unread" />}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="notifications-empty">
          <div className="notifications-empty-icon">🌱</div>
          <h3>{filter === "all" ? "You're all caught up" : "No alerts in this category"}</h3>
          <p>
            {location
              ? "We’ll show forecast updates and farming risk advisories here when conditions warrant them."
              : "Choose your farm location on the Weather screen to see local alerts."}
          </p>
          {!location && (
            <button type="button" onClick={() => setPage("weather")}>Set my location</button>
          )}
        </div>
      )}

      <p className="notifications-footnote">
        Forecasts are estimates. Check official local sources for emergency and cyclone warnings.
      </p>

      <BottomNav page="notifications" setPage={setPage} />
    </div>
  );
}

export default Notifications;
