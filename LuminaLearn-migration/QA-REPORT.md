# LuminaLearn QA Run

Date: 2026-12-22

## Scope and safety

- Tested the local frontend at `http://localhost:5173` and backend at `http://localhost:4000`.
- Used read-only HTTP requests and unauthenticated requests. No Supabase records were created, changed, or deleted.
- The browser automation helper failed to start, and no test account/token was available. Authenticated UI flows and database-backed writes were therefore not exercised.
- Load testing used short concurrent request bursts, not a sustained soak test.

## Results

| Check | Result | Detail |
| --- | --- | --- |
| Frontend root | PASS | HTTP 200 |
| Frontend note deep link | PASS | SPA fallback returned HTTP 200 |
| Backend health | PASS | HTTP 200 |
| Notes without auth | PASS | HTTP 401 |
| Drawings without auth | PASS | HTTP 401 |
| CORS from configured frontend origin | PASS | `Access-Control-Allow-Origin: http://localhost:5173` |
| CORS from untrusted origin | PASS | No matching allow-origin was granted |
| Malformed JSON request | PASS | `POST /api/notes` with invalid JSON returns HTTP 400 |
| Oversized JSON request | PASS | A 20 MB + 1 byte request returns HTTP 413 |
| Backend and frontend type checks | PASS | `npm run typecheck` |
| Production build | PASS | `npm run build`; Vite reported large JavaScript chunks |

## Local concurrency observations

All requests below were concurrent bursts on localhost. Protected API requests had no bearer token, so they returned before making Supabase data queries.

| Endpoint | Concurrent requests | Result | Client p95 |
| --- | ---: | --- | ---: |
| `/api/notes` | 250 | 250 × HTTP 401; no network errors | 234 ms |
| `/api/notes` | 500 | 500 × HTTP 401; no network errors | 636 ms |
| `/api/notes` | 1,000 | 1,000 × HTTP 401; no network errors | 1,097 ms |
| `/api/health` | 250 | 250 × HTTP 200; no network errors | 347 ms |
| `/api/health` | 500 | 500 × HTTP 200; no network errors | 426 ms |
| `/api/health` | 1,000 | 1,000 × HTTP 200; no network errors | 952 ms |

No API 503 overload response occurred in these bursts. This does not establish signed-in application capacity: the no-auth route is fast and bypasses Supabase queries. The configured `API_MAX_IN_FLIGHT` threshold (default 80) was not directly exercised with slow authenticated requests.

## Defects and risks

1. **P2 — Malformed JSON is reported as an internal server error.** Express JSON parser errors reach the generic handler and become HTTP 500. Clients should receive HTTP 400 for invalid JSON and HTTP 413 for oversized bodies. See [server.ts](apps/backend/src/server.ts).
2. **P2 performance risk — The drawing editor still has large async vendor chunks.** The page routes are now lazy-loaded and the initial app entry is about 36 kB minified, but Vite still reports Excalidraw-related async chunks over 500 kB, including chunks above 1 MB before gzip. This primarily affects opening the drawing editor on slower networks.
3. **Unverified — Authenticated and data-backed behavior.** Note/drawing autosave, drawing-to-note preview, resource uploads, AI calls, and Supabase RLS were not end-to-end tested in this run.
4. **Unverified — Real saturation point.** A logged-in load test with representative reads/writes and latency monitoring is required before claiming a user or request capacity.

