# LuminaLearn — Personal Learning & Knowledge Management Platform

LuminaLearn is a full-stack personal learning and knowledge workspace combining structured subjects & nested topics, Notion-style Tiptap rich notes, editable Excalidraw architecture diagrams, and cloud-synced learning resources.

## Tech Stack

- **Framework**: Next.js (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 with Light & Dark themes (`next-themes`)
- **Backend & Database**: Next.js API Routes + Supabase PostgreSQL with Row Level Security (RLS)
- **Authentication**: Supabase Auth (Email/Password, Google OAuth, Password Reset) via `@supabase/ssr`
- **Rich Text Editor**: Tiptap v3 (headings, formatting, highlights, checklists, tables, syntax-highlighted code blocks, image uploads)
- **Whiteboard**: Excalidraw (`@excalidraw/excalidraw`) persisting editable scene JSON
- **Storage**: Supabase Storage (`learning-resources` and `note-assets` private buckets)
- **Deployment**: Vercel

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the files in `supabase/migrations` in numeric order: `001_initial_schema.sql`, `002_collaboration_schema.sql`, then `003_note_drawings.sql`.
   - This creates all 8 normalized tables (`profiles`, `subjects`, `topics`, `notes`, `drawings`, `resources`, `learning_progress`, `favorites`), full-text GIN indexes, `updated_at` triggers, new-user profile provisioning, strict RLS policies, and private Storage buckets (`learning-resources`, `note-assets`).
3. *(Optional)* Enable **Google OAuth** under **Authentication → Providers → Google** and add `http://localhost:3000/auth/callback` (plus your Vercel production callback URL) to **Authentication → URL Configuration → Redirect URLs**.

### 3. Environment variables
Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
```bash
cp .env.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL`

> Never place `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*` variables or client code.

### 4. Run development server & checks
```bash
npm run dev
npm run typecheck
npm test
npm run build
```

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel**.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` (your `https://...vercel.app` domain) in Vercel Environment Variables.
4. Add `https://your-domain.vercel.app/auth/callback` to Supabase Auth Redirect URLs.
5. Deploy!
