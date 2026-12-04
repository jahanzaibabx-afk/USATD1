# USTAD1

USTAD1 is an academic management SaaS for university students. It provides a private workspace for semesters, courses, assignments, study tasks and resource links.

## Technology

- React 19
- TypeScript
- Vite
- React Router
- Supabase Auth and Postgres
- Vercel

## Requirements

- Node.js 22.12 or newer
- npm
- A Supabase project
- Google OAuth configuration in Supabase and Google Cloud

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Supply the browser-safe Supabase URL and anon/publishable key.
3. Install dependencies:
   `npm install`
4. Review and apply the SQL migrations in `supabase/migrations` in version order when you are ready to change the database.
5. Start the application:
   `npm run dev`

Never expose a Supabase service-role or secret key in `VITE_*` variables or browser code.

## Supabase setup

Create or select a Supabase project, then apply the SQL migration in the Supabase SQL editor or with the Supabase CLI. The migration creates:

- profiles
- semesters
- courses
- assignments
- tasks
- resources
- updated-at triggers
- a profile creation trigger
- row-level security policies

The migration is designed to allow each authenticated user to access only their own records. Course and assignment relationship policies are checked in the database.

The profile onboarding migration adds university and current-semester-number fields, validates completion on the database side, and keeps profile policies scoped to `auth.uid()`. It is additive and leaves existing completed profiles usable. This local migration must be reviewed and applied separately; local builds and tests do not apply it to Supabase.

## Google OAuth

1. Configure the Google provider in Supabase Authentication.
2. Create OAuth credentials in Google Cloud.
3. Add the Supabase callback URL to the Google OAuth configuration.
4. Add the application callback/redirect URLs to Supabase Auth.
5. Use this browser-safe redirect convention: `https://<your-domain>/dashboard`.
6. Test new-user login, returning-user login, cancellation and sign-out.

The Google OAuth integration is intentionally blocked until real Supabase credentials are supplied.

## Environment variables

- `VITE_SUPABASE_URL`: public Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: browser-safe Supabase anon/publishable key

## Commands

- `npm run dev` - start Vite
- `npm run build` - type-check and build
- `npm run lint` - run lint checks
- `npm test` - run unit tests
- `npm run preview` - preview the production build

## Deployment

Deploy the Vite output to Vercel. The included `vercel.json` rewrites SPA routes to `index.html`.

Configure the two `VITE_SUPABASE_*` values in Vercel environment variables. Configure the final production domain in Supabase Auth and Google OAuth.

Do not deploy until a real Supabase project and redirect URLs have been verified.

## SEO and Search Console

The public sitemap currently has no URLs because no production domain was supplied. Add canonical public URLs only after the production origin is confirmed.

Google Search Console verification requires owner DNS or account access and must not be fabricated. Submit the sitemap only after canonical public URLs are final.

## Brand

- Product name: USTAD1
- Descriptor: Your Academic Workspace
- Developer attribution: Built by Jahanzaib Ahmad — Web Developer

The developer photograph placeholder reserves `public/assets/developer-photo.webp`.
The file is intentionally not created until the owner supplies it.
