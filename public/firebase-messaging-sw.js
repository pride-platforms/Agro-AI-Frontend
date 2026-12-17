/* global importScripts, firebase, clients */

importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyC17vzjPtmmmsHH6gzVdS7bGqXfP_-EB6U",
  authDomain: "agro-ai-eb394.firebaseapp.com",
  projectId: "agro-ai-eb394",
  storageBucket: "agro-ai-eb394.firebasestorage.app",
  messagingSenderId: "375117502917",
  appId: "1:375117502917:web:03843a76bd495c471fd3ac",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(({ notification, data = {} }) => {
  const title = notification?.title || data.title || "Agro AI weather alert";
  const options = {
    body: notification?.body || data.body || "A new farming alert is available.",
    icon: `${self.registration.scope}favicon.svg`,
    data: { url: data.url || self.registration.scope },
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url || self.registration.scope));
});
