# Glow & Bloom — corrected release

This release serves the storefront (`/`), admin dashboard (`/admin/`) and API (`/api`) from one Node.js service. The backend serves the sibling `frontend/` and `admin/` directories, so deploy the **whole folder** as one unit.

## Runtime
- Node.js 20 or newer
- Start command: `npm start`
- Health check: `/api/health`
- Root directory in Railway: this folder (`web/`)

## Required server environment variables
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server only; never expose in browser)
- `SUPABASE_ANON_KEY` (public Supabase anon key, used by the server login endpoint)
- `NODE_ENV=production`
- `CORS_ORIGIN` (comma-separated trusted storefront origins; same-origin is used by default)
- Optional WhatsApp settings: `WHATSAPP_ENABLED`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_ADMIN_NUMBER`

The existing Supabase database is preserved. The compatibility migration in `database/migrations/012_additive_compatibility.sql` only adds missing product/category fields and indexes; it does not drop or reset existing customer, order, or product data. It has already been applied to the connected project for this release. Do **not** run the supplied legacy migrations `001`–`011`, seed scripts, or RLS scripts against the existing production database.

## Main routes
- Storefront: `/`
- Admin login: `/admin/login.html`
- Admin dashboard: `/admin/`
- API health: `/api/health`
- Public products/categories: `/api/products`, `/api/categories`
- Checkout: `POST /api/orders`
- Tracking: `GET /api/orders/:orderNumber`

Product prices are stored per product currency in the existing database (PKR, SAR, USD). UAE is displayed as USD because the current database schema does not support AED.
