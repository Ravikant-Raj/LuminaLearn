# LuminaLearn migration

The React + Vite frontend and Node.js/Express API for LuminaLearn. This directory is an npm workspace with separate frontend and backend applications.

## Project structure

```text
LuminaLearn-migration/
├── apps/
│   ├── frontend/          # React, Vite, Supabase client, Tiptap, Excalidraw
│   └── backend/           # Express API, auth middleware, feature modules
├── supabase/migrations/   # Ordered database schema migrations
├── package.json           # Workspace scripts and Node.js version
└── package-lock.json
```

## Features

- Supabase email and Google authentication, password recovery, and protected routes.
- Learning dashboard with subjects, topics, and progress.
- Rich notes with formatting, queued autosave, and linked drawings.
- Excalidraw canvases with note and topic links.
- Learning resources, favorites, workspace search, and profile settings.
- Study assistant with an explicit Puter third-party service notice.

## Requirements

- Node.js 24.x
- npm
- A Supabase project with the migrations in `supabase/migrations` applied

## Local setup

From this directory, create local environment files from the safe templates:

```powershell
Copy-Item apps/frontend/.env.example apps/frontend/.env
Copy-Item apps/backend/.env.example apps/backend/.env
npm ci
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the frontend file. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the same project and key in the backend file. Keep these local files untracked.

Start the API and frontend in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: `http://localhost:5173`
- API health: `http://localhost:4000/api/health`

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run dev:frontend` | Start the Vite development server |
| `npm run dev:backend` | Start the Express API in watch mode |
| `npm run typecheck` | Type-check both workspaces |
| `npm run build` | Build the API and frontend |
| `npm run start --workspace @luminalearn/backend` | Start the compiled API |

## Deployment

Deploy the two applications independently from this repository. The repository root in the hosting settings is this `LuminaLearn-migration` directory.

### Vercel frontend

Set the Vercel project root to `LuminaLearn-migration` and configure:

| Setting | Value |
| --- | --- |
| Framework preset | Other (manual settings) |
| Install command | `npm ci` |
| Build command | `npm run build --workspace @luminalearn/frontend` |
| Output directory | `apps/frontend/dist` |

Set these production build variables in Vercel:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase public publishable/anon key |
| `VITE_API_URL` | Render API origin, such as `https://your-api.onrender.com`, without a trailing slash |

Vite embeds `VITE_*` values into the frontend bundle. They must be set before building. Add a Vercel SPA rewrite to serve `/index.html` for React Router routes if direct route reloads return 404.

### Render API

Create a Node.js Web Service and set its root to `LuminaLearn-migration`:

| Setting | Value |
| --- | --- |
| Build command | `npm ci && npm run build --workspace @luminalearn/backend` |
| Start command | `npm run start --workspace @luminalearn/backend` |
| Health check path | `/api/health` |

Set these variables in Render:

| Variable | Value |
| --- | --- |
| `FRONTEND_ORIGIN` | Exact Vercel production origin, with no path or trailing slash |
| `SUPABASE_URL` | Same Supabase project URL as the frontend |
| `SUPABASE_ANON_KEY` | Same public publishable/anon key as the frontend |
| `API_MAX_IN_FLIGHT` | Optional; defaults to `80` |

Render provides `PORT`. The API currently allows the single exact origin in `FRONTEND_ORIGIN`; Vercel preview domains are not allowed unless the backend CORS allowlist is expanded.

## Google authentication

1. In Supabase, enable Google under **Authentication → Sign In / Providers** and copy the callback URL shown there.
2. Create a **Web application** OAuth client in [Google Auth Platform](https://console.cloud.google.com/auth/overview). Add the Vercel production origin as an authorized JavaScript origin.
3. Add the callback URL copied from Supabase as an authorized redirect URI in Google. It is the Supabase Auth callback, not the app's `/auth/callback` route.
4. Paste the Google client ID and client secret into Supabase's Google provider settings. Never put the Google client secret in Vercel, a `VITE_*` variable, or GitHub Actions.
5. In Supabase **Authentication → URL Configuration**, set Site URL to the Vercel production origin and allow these app redirect paths:
   - `https://your-app.vercel.app/auth/callback`
   - `https://your-app.vercel.app/reset-password`

Use your actual Vercel domain in Supabase settings. Add local callback and reset URLs only for local development. See Supabase's [Google sign-in guide](https://supabase.com/docs/guides/auth/social-login/auth-google) and [redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls).

## Database migrations

Apply the SQL files in `supabase/migrations` in numeric order. Check that the production database has the latest migration before relying on note-linked drawings. Do not run migrations from a browser or expose a database password in frontend settings.

## CI and credential safety

The repository's GitHub Actions workflow runs `npm run typecheck` and `npm run build` on pushes and pull requests to `main`. It does not deploy and requires no application secrets.

Keep real `.env` files, provider secrets, database passwords, and service-role keys out of Git. The `.env.example` files are templates with placeholders. If a credential is ever committed, revoke or rotate it; deleting it in a later commit does not remove it from Git history.
