# Supabase setup for Тихий ход

The browser uses only the project's **publishable key** from `supabase-config.js`. Never put a database password, `service_role` key, or other server secret in the repository or browser code.

## 1. Create the profile table

In Supabase Dashboard, open **SQL Editor → New query**. Copy and run:

`supabase/migrations/202612070001_profiles.sql`

The migration creates the public profile table, a profile-on-signup trigger, and row-level security. Profiles contain a public username, display name, short bio, and optional HTTPS avatar URL; email addresses remain in Supabase Auth and are not exposed through the profile table.

## 2. Configure email authentication redirects

In **Authentication → URL Configuration**:

- Site URL: `https://mcmaxic.github.io/quiet-step-projects/`
- Add this Redirect URL: `https://mcmaxic.github.io/quiet-step-projects/account/`
- Keep email confirmation enabled. The site should only show a signed-in profile after Supabase confirms the email when confirmation is required.

In **Authentication → Providers → Email**, make sure email/password sign-up is enabled. Supabase Auth sends confirmation and recovery messages; deliverability depends on the project's email settings and limits.

## 3. Verify

After deploying the account page, create a test account with an email address you control, confirm the email, sign out, sign in again, and save a profile edit. Confirm the profile row appears in `public.profiles`. Do not test with another person's email.

## Security notes

- The publishable key is public by design; row-level security is mandatory and is configured by the migration.
- The account email and password are handled by Supabase Auth, not by the site's profile table.
- No service-role key is needed in the browser or in GitHub Pages.
- Friend requests, rooms, chat, achievements, leaderboards, and admin permissions are not enabled by this first account milestone. They require separate schema, policies, and server-side validation before they can be exposed.
