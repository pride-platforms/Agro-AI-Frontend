# Agro AI frontend

React and Vite frontend for Agro AI. The app uses Firebase Authentication and
Firestore, and sends AI chat and weather requests to the Express backend in
[`pride-platforms/Agro-AI`](https://github.com/pride-platforms/Agro-AI).

## Run locally

Start the backend on port `5000` with its required `GEMINI_API_KEY` configured,
then run the frontend:

```sh
npm install
npm run dev
```

Vite proxies `/api` requests to `http://127.0.0.1:5000` during development.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` builds and publishes the
Vite `dist` output whenever changes are pushed to `main`. In repository
Settings → Pages, set the build and deployment source to **GitHub Actions**.

The Pages build uses `https://agro-ai-backend-smvp.onrender.com` for AI chat and
weather requests. Set the repository Actions variable `VITE_API_URL` only if
you need to override that backend origin.

## Enable background weather push notifications

The notification feed creates local forecast advisories when the app is open.
Background delivery also requires these deployment settings:

1. In Firebase Console → Project settings → Cloud Messaging, create a Web Push
   certificate and copy its public key into the frontend repository Actions
   variable `VITE_FIREBASE_VAPID_KEY`.
2. In Firebase Console → Project settings → Service accounts, generate a
   private key. Add the entire JSON contents to Render as
   `FIREBASE_SERVICE_ACCOUNT_JSON`. Keep this private key in Render only; do not
   commit it or put it in a frontend variable.
3. Generate a long random secret. Set it as Render's `NOTIFICATIONS_CRON_SECRET`
   and as the backend repository Actions secret with the same name.
4. Deploy the backend changes from `pride-platforms/Agro-AI`. Its daily
   scheduled workflow sends forecast alerts to registered devices.
5. Redeploy this frontend, open Notifications, choose a location on the Weather
   screen, and select **Enable**. Allow notifications when the browser asks.

The forecast feed can identify likely rain, heavy-rain/flood-risk advisories,
and thunderstorms. These are model-based advisories, not official emergency
warnings; tropical cyclone and government alert feeds are not provided by the
current weather source.

## Configure another deployment

Set `VITE_API_URL` to the backend's public origin at frontend build time, for
example `https://api.example.com`. If it is unset, requests use the same origin
as the frontend, which requires the hosting platform to proxy `/api` to the
backend. Do not put backend secrets such as `GEMINI_API_KEY` in frontend
environment variables.
