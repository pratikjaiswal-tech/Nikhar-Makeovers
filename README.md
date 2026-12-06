# Nikhar Makeovers

A bilingual beauty studio website and private content manager for Pinky Jaiswal. The owner-supplied catalogue contains 26 makeup, 43 hair, 60 skin and beauty, and 39 additional services. All 168 start with inquiry-based pricing.

## Run locally

Use Node 22.12 or newer and npm. From this directory run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Visit `/admin` directly for Admin Studio. The public navigation contains no administration links.

Without a Supabase connection the public site displays the supplied initial business information and catalogue. This first-run preview includes the supplied owner portrait and illustrative editorial artwork. The gallery, packages and reviews await genuine published content. Admin mutations require the actual backend. Once connected, the database supplies the public content. A backend error displays a retry action.

## Connect and deploy

1. Follow [Supabase setup](SUPABASE_SETUP.md) to create the database, deploy both Edge Functions and provision the owner.
2. Follow [deployment](DEPLOYMENT_GUIDE.md) to configure the site URL, environment and hosting.
3. Use the [owner guide](ADMIN_USER_GUIDE.md) for daily edits and [content guide](HOW_TO_UPDATE_CONTENT.md) for common tasks.
4. Review the [security and backup notes](SECURITY_DOCUMENTATION.md) and [verification report](TEST_REPORT.md) before opening the connected site to customers.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/public/` | Bilingual public pages, catalogue, WhatsApp form and media viewer |
| `src/admin/` | Lazy-loaded login, dashboard, editors, ordering and account settings |
| `src/lib/data.ts` | Separate public and session-aware clients, caching and media URLs |
| `src/data/initial.json` | Owner-supplied initial preview content |
| `supabase/migrations/` | PostgreSQL tables, roles, ordering, storage policies and lifecycle functions |
| `supabase/seed.sql` | Original service categories, catalogue and studio settings |
| `supabase/functions/` | Published-media signer and administrator-authorised storage reconciliation |
| `tests/` | Database, upload validation, browser and optional local Supabase HTTP checks |

```sh
npm run build
npm run preview
npm test
npm run test:browser
node tests/browser-bundle-check.mjs
```

Browser tests require a Playwright Chromium installation or an installed Chrome selected with `PLAYWRIGHT_CHANNEL=chrome`. The optional HTTP suite uses a disposable local Supabase stack. The booking form opens a WhatsApp draft for the visitor to review and send.
