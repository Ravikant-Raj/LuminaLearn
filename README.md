# LuminaLearn

> A calm workspace for learning, writing notes, and turning ideas into diagrams.

[![CI](https://github.com/Ravikant-Raj/LuminaLearn/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ravikant-Raj/LuminaLearn/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-646CFF?logo=vite&logoColor=white)

LuminaLearn brings a learner's topics, notes, drawings, and study assistance into one workspace. This repository contains the React and Node.js migration project, with Supabase providing authentication and data services.

## What you can do

- Organize subjects, topics, and learning progress.
- Write and format notes with a rich text editor and autosave.
- Create Excalidraw diagrams and link them to notes.
- Save learning resources and favorite useful content.
- Sign in with email or Google through Supabase Auth.
- Use the study assistant with a clear third-party service disclosure.

## How it fits together

```mermaid
flowchart LR
    Learner --> Web[React + Vite frontend<br/>Vercel]
    Web -->|Bearer token| API[Express API<br/>Render]
    Web --> Auth[Supabase Auth]
    Web --> Data[Supabase data and storage]
    API --> Auth
    API --> Data
```

## Repository layout

```text
.
├── .github/workflows/ci.yml
├── LuminaLearn-migration/
│   ├── apps/
│   │   ├── backend/       # Express API
│   │   └── frontend/      # React + Vite app
│   ├── supabase/          # Database migrations
│   ├── package.json       # npm workspaces and common commands
│   └── README.md          # Setup and deployment guide
└── README.md
```

## Run it locally

Use Node.js 24 and npm. In PowerShell:

```powershell
cd LuminaLearn-migration
Copy-Item apps/frontend/.env.example apps/frontend/.env
Copy-Item apps/backend/.env.example apps/backend/.env
npm ci
```

Fill in the local Supabase URL and public publishable key in both `.env` files. Keep the API URL and frontend origin at their local defaults. Then run the services in separate terminals from `LuminaLearn-migration`:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

The app runs at `http://localhost:5173`; the API health endpoint is `http://localhost:4000/api/health`.

## Checks

```bash
npm run typecheck
npm run build
```

GitHub Actions runs both checks for pushes and pull requests to `main`. The workflow has read-only repository permissions and does not deploy services.

## Deploy

Deploy the frontend to Vercel and the API to Render. Both services need the same Supabase project configuration. The detailed build commands, environment variable names, Google OAuth callback setup, and Supabase redirect URL steps are in the [migration deployment guide](LuminaLearn-migration/README.md#deployment).

## Security

- Keep real `.env` files and secrets out of Git. The `.env.example` files use placeholders.
- Values prefixed with `VITE_` are included in the browser build. Only the public Supabase publishable/anon key belongs there.
- Never put a Supabase service-role key, database password, Google client secret, or GitHub token in the frontend, source control, or GitHub Actions logs.
- Store production values in the Vercel and Render environment settings. CI does not need those deployment credentials.

## Project guide

See [`LuminaLearn-migration/README.md`](LuminaLearn-migration/README.md) for the complete local setup, deployment, authentication, and database migration instructions.
