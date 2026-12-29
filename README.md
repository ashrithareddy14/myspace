# MySpace private app foundation

This starter contains the security and cloud persistence base for the single-user MySpace app. It uses Next.js with Supabase Auth, PostgreSQL and a private Storage bucket. It provides email/password sign-in, account recovery, a top navigation bar, a protected dashboard, JSON export, and basic searchable item CRUD for the data sections. Richer section-specific forms and schemas are still future work.

## Supabase setup

1. Create a new Supabase project. Keep it private and use a strong database password.
2. In **Authentication → Providers → Email**, disable **Allow new users to sign up**. The app has no registration route.
3. For a new database only, run `src/db/001_private_single_user.sql` once. It allowlists `ashrithareddy1404@gmail.com`; an auth trigger rejects every other email, and RLS checks the JWT email and row owner on database operations. If your existing project already ran migration `001`, do not run it again.
4. In Auth → Providers → Email, keep public sign-up disabled. Use the already created authorized account; this app signs in with email and password and does not require MFA.
5. For an existing project that ran migration `001`, run `src/db/002_password_only_access.sql` once in SQL Editor. It replaces only the eight MySpace data policies to remove their AAL2 clauses and confirms the existing bucket stays private. It does not modify users, the allowlist, or account credentials. See the procedure below.
6. In Auth URL configuration, set the production Site URL and add the exact local and production callback URLs ending in `/auth/callback`.
7. Add `.env.local` with the project URL and the publishable/anon key from Supabase. These are public client configuration values; never use a `service_role` key in this app.

### Apply the password-only policy update

In your Supabase project, open **SQL Editor → New query**, paste the complete contents of `src/db/002_password_only_access.sql`, and select **Run**. This is the follow-up migration for a database where `001_private_single_user.sql` has already succeeded. Do not rerun migration `001`, and do not delete or recreate your Auth user. The transaction replaces the four `app_records` policies and four `storage.objects` policies, retaining the authorized-email function and owner/folder checks while removing only the AAL2 checks. It then verifies that the existing `myspace-private` bucket is present and sets it to private. If the bucket is missing, the transaction raises an error and rolls back.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Install dependencies with `npm install`, then use `npm run dev`. Add the same three values to the deployment host's encrypted environment settings. `NEXT_PUBLIC_SITE_URL` should be the final HTTPS origin in production.

## Private data and export

The migration creates `public.app_records`, with RLS enabled and forced, owner-only CRUD policies, and allowlist checks. The top navigation opens every section; Prep, Companies, Certifications, To-do, Goals, Vision Board, Calendar, Reminders, and Notes currently support basic item CRUD against this table. To-do items require a date and can be filtered or viewed grouped by date. The Password Vault section does not store credentials. Do not create tables without RLS policies. The `myspace-private` Storage bucket is non-public and only permits the authorized user to access objects under `{auth.uid()}/...`. Never create public signed links for personal files.

While signed in, download a JSON copy at `/api/export`. This exports app records. Storage files need a separate download/archive path before they are included in an export.

## Backups

Supabase backup retention and point-in-time recovery depend on the project plan. For a free project, make a recurring manual database export from the Supabase dashboard or use `pg_dump` from a trusted machine with the database connection string stored in a local secret manager. Store encrypted copies somewhere separate from the live project. The in-app JSON export is useful for records but does not include Auth users, database schema, or Storage files. Restore procedures should be tested on a separate project.

## Open-source hosting

The app source is open and the included `Dockerfile` can be deployed with Coolify (AGPL-3.0) on a machine you control. Coolify itself is free; it does not provide the server, domain, uptime or network connection. On an existing always-on home server this can have no additional hosting cost, but remote access needs a secure public route and HTTPS. A free managed host may provide a convenient URL but is not open-source infrastructure and may change its free-tier limits. For a stable public URL available from anywhere, use a host and domain you control; do not publish this app until the allowlist, Auth redirect URLs, build-time public Supabase values and HTTPS are configured.

In Coolify, create an application from this repository, choose the included Dockerfile, set the three `NEXT_PUBLIC_*` variables as build arguments/environment values, deploy, and then add the resulting HTTPS URL to Supabase Auth's Site URL and redirect allowlist. The anonymous key and project URL are public identifiers; never add a service-role or database password to build arguments or browser code.

## Password vault

MySpace intentionally does not save website passwords. Use an established password manager and keep its recovery codes there. The Vault navigation item is only a security reminder in this foundation; do not add plaintext credentials to `app_records`.
