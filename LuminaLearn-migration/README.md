# LuminaLearn migration

This is the separate React + Node.js migration workspace. The original Next.js app remains in the parent directory and is not changed by the migration.

## Migrated slices: authentication, app shell, dashboard, My Learning, Notes, Drawings, Resources, Favorites, Global Search, AI, and Settings

The Vite React frontend contains email sign-in, signup, Google OAuth, password recovery, Supabase session handling, protected routes, shared navigation, dashboard summary, My Learning subject/topic workspaces, a searchable Notes list, and a rich Tiptap note editor with queued autosave. Drawings now has an Excalidraw canvas, note and topic linking, favorites, and serialized scene autosave. The Node.js Express API is separate, uses bearer-token auth, and keeps each feature in route, service, and repository layers. Resources support links and file uploads, favorites span all migrated content types, global search covers the workspace, Settings persist profile/theme preferences and update passwords through Supabase Auth, and the Puter AI page supports topic explanations and workspace summaries with an explicit third-party disclosure.

## Local setup

Use Node.js 24.x and npm for local development, CI, and production builds.

1. Copy `apps/frontend/.env.example` to `apps/frontend/.env` and set the Supabase project URL, publishable key, and `VITE_API_URL=http://localhost:4000`.
2. Copy `apps/backend/.env.example` to `apps/backend/.env`, set the same Supabase URL and publishable key, and use `FRONTEND_ORIGIN=http://localhost:5173`.
3. Run `npm ci` at this repo root.
4. Run `npm run dev:backend` and `npm run dev:frontend` in separate terminals.

## Continuous integration and credentials

GitHub Actions runs the backend and frontend TypeScript checks and production builds on pushes and pull requests to `main`. CI needs no deployment credentials and does not deploy either service. Vercel and Render can deploy from the repository using their own project integrations.

Keep real `.env` files, provider secrets, database passwords, and service-role keys out of Git. The checked-in `.env.example` files contain placeholders only. If a credential is ever committed, revoke or rotate it; deleting it in a later commit does not remove it from Git history.

Frontend: `http://localhost:5173`  
Backend health: `http://localhost:4000/api/health`

The browser receives only Supabase's public publishable key. Never put a Supabase service-role key, database password, Google client secret, or other server secret in a `VITE_*` variable or frontend environment file.

## Production deployment

This repo contains a static React frontend and a separate Node.js API. Deploy them as two services on your hosting provider. The frontend host must serve `apps/frontend/dist` and rewrite unknown paths to `/index.html` for React Router. The backend host must build the workspace and run `npm run start --workspace @luminalearn/backend` from this repo root.

### Frontend build environment

Set these variables in the frontend host **at build time**, then run `npm ci` and `npm run build --workspace @luminalearn/frontend`:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | The Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | The Supabase publishable key; this value is public in the browser bundle |
| `VITE_API_URL` | The public HTTPS origin of the deployed Node API, without a trailing slash |

Vite embeds these values into the built files. Changing them only at runtime after the static bundle is built will not update the frontend.

### Backend environment

Set these on the Node service. Build from the repo root with `npm ci` and `npm run build`.

| Variable | Value |
| --- | --- |
| `PORT` | The port supplied by the hosting provider (the API defaults to `4000`) |
| `FRONTEND_ORIGIN` | The exact HTTPS origin of the deployed frontend, with no path or trailing slash |
| `SUPABASE_URL` | The same Supabase project URL used by the frontend |
| `SUPABASE_ANON_KEY` | The same Supabase publishable key used by the frontend |
| `API_MAX_IN_FLIGHT` | Optional request concurrency ceiling; defaults to `80` |

Use HTTPS for both services. Keep `.env` files untracked and set production values through the hosting provider's environment settings. The API health check is `GET /api/health`.

### Supabase and Google Auth configuration

1. Apply `supabase/migrations/001_initial_schema.sql`, `002_collaboration_schema.sql`, and `003_note_drawings.sql` to the production project in numeric order. `supabase db push --remote` applies the checked-in migrations to the linked project.
2. In Supabase **Authentication → URL Configuration**, set the Site URL to the production frontend origin and allow the production `/auth/callback` and `/reset-password` URLs.
3. In Google Cloud, add the production frontend origin to the OAuth web client's authorized JavaScript origins. Keep the Supabase Auth callback URI registered as the Google authorized redirect URI. Enable/publish Google sign-in for the intended audience and complete branding verification as required by Google.
4. Sign in on the deployed site and verify dashboard, notes, drawing links, file uploads, and sign-out against the production database before inviting users.

## Drawing note links

The `003_note_drawings.sql` migration adds note linking to drawings. The frontend detects whether the production schema includes this column and shows a setup notice if it does not.
