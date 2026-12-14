# Glow & Bloom deployment (free-tier setup)

This repository is split across four services:

- **GitHub** stores the source code and triggers deployments.
- **Supabase** provides Postgres, Auth, and Storage.
- **Render** runs the Express API from the repository root.
- **Netlify** publishes the storefront and admin panel as static files.

## Render (API)

Create a Node web service from this repository with:

- Region: Singapore
- Plan: Free
- Build command: `npm --prefix backend install --omit=dev`
- Start command: `npm --prefix backend start`
- Health check: `/api/health`

The repository includes `render.yaml` with these settings. Set these environment variables in Render:

- `SUPABASE_URL` — already listed in `render.yaml`
- `SUPABASE_ANON_KEY` — Supabase publishable/legacy anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase secret/service-role key; keep private
- `FRONTEND_URL` — exact Netlify site origin, e.g. `https://your-site.netlify.app`
- `ADMIN_URL` — same Netlify origin when the admin panel is on the same site

The API health check can pass before credentials are entered, but application API routes return HTTP 503 until all three Supabase variables are present.

## Netlify (storefront + admin)

Connect the same GitHub repository to a new Netlify site. The repository's `netlify.toml` runs `node scripts/build-netlify.js` and publishes `dist/`. Set this Netlify environment variable:

- `BACKEND_URL` — the HTTPS origin of the Render API, without a trailing slash

The build script copies `frontend/` to the site root and `admin/` to `/admin/`, injects the API origin before the app scripts, and deliberately excludes backend source and SQL files from the public deploy.

## Supabase setup

The API expects the schema and buckets documented in `backend/README.md` and the SQL files in `database/`:

1. Apply `database/schema.sql`.
2. Apply `database/rls_policies.sql`.
3. Create a public Storage bucket named `product-images`.
4. Create a private Storage bucket named `payment-proofs`.
5. The singleton `public.store_settings` row is created by `schema.sql`; verify it exists before opening the store.
6. Create the admin user in Supabase Auth and add a matching row to `public.profiles` with `role = 'admin'`. The admin panel will reject login until a matching admin profile exists for the Auth user.
7. The live project has already received the hardening migration in `database/migrations/20261215_harden_rls.sql`.
8. Optionally apply `database/seed.sql` for demo categories and products; remove demo products before launch.

Do not put the service-role/secret key in frontend code, Netlify variables, or this repository. It belongs only in Render's server-side environment variables.

## Free-tier limitations

- Render Free web services spin down after 15 minutes without inbound traffic; the next request can take about a minute to wake the API.
- Supabase Free projects can pause after a week of low database activity.
- Netlify Free includes a monthly credit allowance and hard limit; monitor usage in the Netlify dashboard.

These free tiers are suitable for testing and small projects, but they do not provide production-grade uptime guarantees. See the providers' current plan pages before relying on them for business-critical orders.
