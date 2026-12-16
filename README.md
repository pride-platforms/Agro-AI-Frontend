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

## Configure another deployment

Set `VITE_API_URL` to the backend's public origin at frontend build time, for
example `https://api.example.com`. If it is unset, requests use the same origin
as the frontend, which requires the hosting platform to proxy `/api` to the
backend. Do not put backend secrets such as `GEMINI_API_KEY` in frontend
environment variables.
