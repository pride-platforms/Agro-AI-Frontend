import {
  deleteToken,
  getToken,
  getMessaging,
  isSupported,
} from "firebase/messaging";
import { app } from "./firebase";
import { API_URL } from "./config";
import { loadJSON, saveJSON } from "./storage";

export async function registerForPushNotifications(user, location) {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
  if (!vapidKey) {
    throw new Error("Push notifications have not been configured for this app yet.");
  }

  if (!(await isSupported())) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    throw new Error("Allow notifications in your browser settings to receive alerts.");
  }

  if (!location || !Number.isFinite(Number(location.latitude)) ||
      !Number.isFinite(Number(location.longitude))) {
    throw new Error("Choose your location on the Weather screen before enabling alerts.");
  }

  const serviceWorkerRegistration = await navigator.serviceWorker.register(
    `${import.meta.env.BASE_URL}firebase-messaging-sw.js`
  );
  const token = await getToken(getMessaging(app), {
    vapidKey,
    serviceWorkerRegistration,
  });

  if (!token) {
    throw new Error("Your browser did not provide a push notification token.");
  }

  const idToken = await user.getIdToken();
  const response = await fetch(`${API_URL}/api/notifications/register`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      token,
      location: {
        name: location.name || "Your area",
        admin1: location.admin1 || "",
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
      },
    }),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.error || "Could not register this device for notifications.");
  }

  saveJSON(`agro_fcm_token_${user.uid}`, token);
  return true;
}

export async function unregisterPushNotifications(user) {
  if (!(await isSupported())) return;

  const messaging = getMessaging(app);
  const token = loadJSON(`agro_fcm_token_${user.uid}`);
  if (!token) return;

  const idToken = await user.getIdToken();
  const response = await fetch(`${API_URL}/api/notifications/register`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.error || "Could not disable push notifications.");
  }

  await deleteToken(messaging);
  saveJSON(`agro_fcm_token_${user.uid}`, null);
}

export async function fetchUserNotifications(user) {
  const idToken = await user.getIdToken();
  const response = await fetch(`${API_URL}/api/notifications`, {
    headers: { "Authorization": `Bearer ${idToken}` },
  });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.error || "Could not load your notifications.");
  }

  return data.notifications;
}

export async function updateUserNotification(user, notificationId, changes) {
  const idToken = await user.getIdToken();
  const response = await fetch(
    `${API_URL}/api/notifications/${encodeURIComponent(notificationId)}`,
    {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(changes),
    }
  );
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.error || "Could not update this notification.");
  }
}
