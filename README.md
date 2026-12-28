# MySpace private app foundation

This starter contains the security and cloud persistence base for the single-user MySpace app. It uses Next.js with Supabase Auth, PostgreSQL and a private Storage bucket. The UI currently provides the private sign-in flow, account recovery, MFA enrollment, a small protected dashboard, and JSON export. The life-OS sections still need their CRUD interfaces and record-specific schemas.

## Supabase setup

1. Create a new Supabase project. Keep it private and use a strong database password.
2. In **Authentication → Providers → Email**, disable **Allow new users to sign up**. The app has no registration route.
3. Run `src/db/001_private_single_user.sql` in SQL Editor. It allowlists `ashrithareddy1404@gmail.com`; an auth trigger rejects every other email, and RLS checks the JWT email and row owner on database operations.
4. Create/invite your email from Supabase Auth after the allowlist migration is installed. Confirm the address and set a unique password.
5. In Auth → Multi-factor Authentication, allow TOTP and set the minimum assurance level to AAL2. Visit `/mfa` after signing in to enroll an authenticator. The RLS policies also require AAL2. Keep recovery codes in your password manager.
6. In Auth URL configuration, set the production Site URL and add the exact local and production callback URLs ending in `/auth/callback`.
7. Add `.env.local` with the project URL and the publishable/anon key from Supabase. These are public client configuration values; never use a `service_role` key in this app.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Install dependencies with `npm install`, then use `npm run dev`. Add the same three values to the deployment host's encrypted environment settings. `NEXT_PUBLIC_SITE_URL` should be the final HTTPS origin in production.

## Private data and export

The migration creates `public.app_records`, with RLS enabled and forced, owner-only CRUD policies, and allowlist checks. New domain data can use this table with a meaningful `record_type`; do not create tables without RLS policies. The `myspace-private` Storage bucket is non-public and only permits the authorized user to access objects under `{auth.uid()}/...`. Never create public signed links for personal files.

While signed in, download a JSON copy at `/api/export`. This exports app records. Storage files need a separate download/archive path before they are included in an export.

## Backups

Supabase backup retention and point-in-time recovery depend on the project plan. For a free project, make a recurring manual database export from the Supabase dashboard or use `pg_dump` from a trusted machine with the database connection string stored in a local secret manager. Store encrypted copies somewhere separate from the live project. The in-app JSON export is useful for records but does not include Auth users, database schema, or Storage files. Restore procedures should be tested on a separate project.

## Open-source hosting

The app source is open and the included `Dockerfile` can be deployed with Coolify (AGPL-3.0) on a machine you control. Coolify itself is free; it does not provide the server, domain, uptime or network connection. On an existing always-on home server this can have no additional hosting cost, but remote access needs a secure public route and HTTPS. A free managed host may provide a convenient URL but is not open-source infrastructure and may change its free-tier limits. For a stable public URL available from anywhere, use a host and domain you control; do not publish this app until the allowlist, Auth redirect URLs, build-time public Supabase values and HTTPS are configured.

In Coolify, create an application from this repository, choose the included Dockerfile, set the three `NEXT_PUBLIC_*` variables as build arguments/environment values, deploy, and then add the resulting HTTPS URL to Supabase Auth's Site URL and redirect allowlist. The anonymous key and project URL are public identifiers; never add a service-role or database password to build arguments or browser code.

## Password vault

MySpace intentionally does not save website passwords. Use an established password manager and keep its recovery codes there. The Vault navigation item is only a security reminder in this foundation; do not add plaintext credentials to `app_records`.
