# Verification report

Tested locally on Windows with Node.js 24.6.0 and Chrome, 6 December 2026.

| Check | Observed result |
| --- | --- |
| TypeScript and Vite production build | Passed. Public and administration routes produce separate bundles. |
| Vitest PostgreSQL and file-validation suites | 20 passed. The optional Supabase HTTP test was skipped because a connected disposable Supabase stack was unavailable. |
| Playwright Chromium browser suite | 16 passed across desktop and emulated mobile. |
| Homepage width checks | No horizontal overflow at 320, 375, 390, 430, 768, 1024, 1280, 1440 or 1920 CSS pixels. |
| Visual inspection | Desktop homepage rendered with the editorial hero, branding, contact actions and genuine catalogue count. |
| Initial catalogue | 26 makeup, 43 hair, 60 skin and beauty, 39 additional services. All 168 have unique IDs, English/Hindi names and inquiry pricing. |

## What ran

The database suite applies the versioned migrations and seed to PGlite's PostgreSQL engine. It provides isolated fixtures for Supabase's Auth identities, roles, JWT claims and Storage metadata. It issues SQL under anonymous, authenticated non-admin, administrator and service roles. Checks include public write denial, role promotion denial, draft and archived visibility, inactive categories, storage paths, MFA requirements, audit protection, price/package publication, conflicting reorder attempts, atomic placement, retry receipts, reference protection and orphan cleanup. File validation tests exercise signature/MIME mismatches, executable or unsafe names, unsupported types, empty files and configured limits.

The browser suite visits the running React application. It verifies signed-out admin deep links and refreshes, password visibility and recovery navigation, complete service counts, Hindi search and language persistence, responsive layouts, contact links and appointment validation. It inspects the generated WhatsApp destination and message in the browser without sending a customer inquiry.

The production build also scans generated browser artifacts for privileged Supabase credentials and private-key markers. This pattern scan is one release check.

## Connected acceptance checks

| Workflow | Coverage achieved here | Check on the owner's connected staging project |
| --- | --- | --- |
| Photo and video upload | File validation, private bucket rules, transactional metadata and display position | Real phone selection, TUS upload/pause/resume, video playback and thumbnails |
| Categories and ordering | Actual SQL visibility and ordering, fifth-to-first move, independent scopes, conflict rejection | Save in the dashboard and inspect the public gallery after refresh |
| Draft privacy | Anonymous/non-admin metadata and object-access policy checks | Call the deployed signer for draft/published/unpublished media and check 120-second expiry |
| Replacement and deletion | Old references preserved, obsolete objects queued, used cover deletion blocked | Replace a published object and run the deployed cleanup function |
| Pricing and packages | SQL updates, visibility, inclusions, audit rows, public pricing presentation | Edit and publish production-approved content through the owner account |
| Authentication and persistence | Logged-out routes, role checks, second-factor assurance, seed idempotence | Real sign-in, wrong credentials, recovery email, MFA, sign-out/back-in and restart on the same backend |
| Mobile administration | Signed-out mobile flows and responsive layout | Authenticated upload, reorder and publish from the owner's actual device |

Full provider Auth, email, TUS transport, signed delivery, quota handling, hosted storage deletion and recovery were not exercised against a live Supabase project. No real appointment was confirmed, social message sent, or Lighthouse score measured.

Run `npm test`, `npm run test:browser` and `npm run build` to repeat local verification. On Windows with installed Chrome, run `$env:PLAYWRIGHT_CHANNEL='chrome'` before the browser suite. See [Supabase setup](SUPABASE_SETUP.md) for the opt-in local HTTP integration test.
