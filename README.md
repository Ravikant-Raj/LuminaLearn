# LuminaLearn

> A learning workspace for topics, notes, drawings, and study assistance.

[![CI](https://github.com/Ravikant-Raj/LuminaLearn/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ravikant-Raj/LuminaLearn/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![React and Vite](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-646CFF?logo=vite&logoColor=white)

LuminaLearn brings learning topics, notes, diagrams, saved resources, and an AI study assistant into one workspace. The frontend is built with React and Vite. A separate Express API handles application data, and Supabase provides authentication and data services.

## Features

- Organize subjects, topics, and learning progress.
- Write rich notes with autosave and link diagrams to notes.
- Create editable Excalidraw diagrams.
- Save resources, search workspace content, and favorite useful items.
- Sign in with email or Google through Supabase Auth.
- Ask the study assistant questions with a clear third-party service notice.

## Architecture

```mermaid
flowchart LR
    Learner --> Web[React and Vite frontend on Vercel]
    Web -->|Bearer token| API[Express API on Render]
    Web --> Auth[Supabase Auth]
    Web --> Data[Supabase database and storage]
    API --> Auth
    API --> Data
```

## Repository layout

```text
.
|-- .github/workflows/ci.yml
|-- apps/
|   |-- backend/       Express API
|   `-- frontend/      React and Vite app
|-- supabase/
|   `-- migrations/    Ordered database migrations
|-- .env.example
|-- package.json
|-- package-lock.json
|-- DEPLOYMENT.md
`-- README.md
```

## Run locally

Use Node.js 24 and npm. From the repository root, create local environment files from the placeholder templates:

```powershell
Copy-Item apps/frontend/.env.example apps/frontend/.env
Copy-Item apps/backend/.env.example apps/backend/.env
npm ci
```

Set the same Supabase project URL and public publishable key in both files. Keep the API URL and frontend origin at their local defaults. Start the services in separate terminals from the repository root:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Open `http://localhost:5173`. The API health endpoint is `http://localhost:4000/api/health`.

## Verify

```bash
npm run typecheck
npm run build
```

GitHub Actions runs both checks for pushes and pull requests to `main`. The workflow has read-only repository permissions and does not deploy services.

## Deploy

Deploy the frontend to Vercel and the API to Render. The [deployment guide](DEPLOYMENT.md) covers build settings, environment variable names, Google OAuth, Supabase redirects, and database migrations.

## Security

- Real `.env` files are ignored by Git; checked-in `.env.example` files contain placeholders.
- `VITE_*` values are embedded in the browser build. Use only the public Supabase publishable/anon key there.
- Never commit a Supabase service-role key, database password, Google client secret, or GitHub token.
- Store production environment values in Vercel and Render settings. CI does not need deployment credentials.
