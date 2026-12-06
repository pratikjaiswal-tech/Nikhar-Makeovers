# Connect Supabase

## Project and database

1. Create a Supabase project in the studio owner's account. Store the database password in the owner's password manager.
2. Install the Supabase CLI and sign in on a trusted workstation. Run these commands in the project directory. Replace the reference with the reference from the project's dashboard.

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --include-seed
supabase functions deploy media-url --no-verify-jwt
supabase functions deploy cleanup-media --no-verify-jwt
```

The migrations create all tables, RLS policies, private buckets, dynamic categories, audit triggers, transactional editors and reorder functions. The seed inserts the original catalogue and public settings. Its conflict handling preserves existing edits. Apply the files in timestamp order if using the SQL editor, then execute `supabase/seed.sql`.

The public signer performs an anonymous, RLS-filtered lookup before signing. The maintenance function passes the caller's token to the database and checks the administrator role before using the server credential. Both functions use Supabase-managed server environment variables. Keep the standard project URL, anonymous key and service-role key available in the function runtime.

## Authentication and the first owner

1. In Authentication settings enable email/password and disable new user sign-ups and anonymous sign-ins. Configure a verified SMTP sender for real recovery emails.
2. Set Site URL to the exact production HTTPS origin. Allow the exact `https://YOUR-DOMAIN/admin/reset-password` redirect. Add the local equivalent for local testing. Enable TOTP enrollment and verification if the owner wants an authenticator.
3. In Authentication → Users, create a confirmed user for the owner's chosen **private login email**. Use a strong random password in the dashboard or the supported invitation and recovery process. Copy the user's UUID.
4. Run this in the trusted SQL editor after substituting the UUID. The foreign key requires a real Auth account. No public or authenticated browser role can grant this privilege.

```sql
insert into public.admin_profiles (user_id, display_name, role, active)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'Studio owner', 'admin', true)
on conflict (user_id) do update set active = true, role = 'admin';
```

To revoke access, set that profile's `active` to false in the SQL editor and revoke the user's sessions in Authentication. Supabase applies role checks at the database on each privileged request. Decide who retains trusted project access before enabling MFA.

## Browser configuration

Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to the HTTPS project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its publishable or legacy anon key. Restart Vite. Put the same two values into the hosting provider's build environment. The site embeds Vite variables into assets at build time. Never put a secret/service-role key into these variables.

## Verify the connection

- Open the catalogue in a signed-out browser and verify 168 services. Open `/admin` and sign in with the provisioned user.
- Upload a disposable draft, preview it, and confirm another signed-out browser cannot see or sign it. Publish it, check the gallery and unpublish it again.
- Test a recovery email from the actual site and confirm the exact redirect. Activate MFA using the owner's authenticator and verify a fresh sign-in requires a code.
- Reconcile files from the dashboard after testing, and verify local and production environment settings separately.

## Local integration testing

With Docker and the Supabase CLI installed, run `supabase start` from this project. The local config applies migrations and seed on initial setup. Run `supabase functions serve --no-verify-jwt` in another terminal. Use only disposable local credentials for the opt-in HTTP tests. Set `NIKHAR_TEST_LOCAL_SUPABASE=1`, `NIKHAR_TEST_PUBLISHABLE_KEY` and `NIKHAR_TEST_SERVICE_ROLE_KEY` in the test process environment and run `npm test`. The HTTP suite targets only `http://127.0.0.1:54321`. It creates temporary test accounts and removes its test records. The browser build does not read these test variables.
