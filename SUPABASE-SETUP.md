# Supabase setup for Тихий ход

The browser uses only the project's **publishable key** from `supabase-config.js`. Never put a database password, `service_role` key, or other server secret in the repository or browser code.

## 1. Create the profile table

In Supabase Dashboard, open **SQL Editor → New query**. Run the migrations in order:

- `supabase/migrations/202612070001_profiles.sql`
- `supabase/migrations/202612070002_friends.sql`
- `supabase/migrations/202612070003_admin_panel.sql`
- `supabase/migrations/202612070004_player_data_events.sql`
- `supabase/migrations/202612070005_rooms_chat.sql`
- `supabase/migrations/202612070006_direct_messages.sql`
- `supabase/migrations/202612070007_presence_invites.sql`
- `supabase/migrations/202612070008_achievements_leaderboard.sql`
- `supabase/migrations/202612070009_progress_sync.sql`
- `supabase/migrations/202612070010_progress_lists.sql`

The first migration creates the profile table, profile-on-signup trigger, and row-level security. The second creates friend requests, accepted friendships, and block lists with RLS and authenticated-only RPCs. Profile discovery is bounded to ten nickname-prefix results; email addresses are never returned by profile or friend RPCs. The third adds a private admin-role table and server-checked admin RPCs. The fourth adds player event telemetry and global or player-targeted announcements. The fifth adds rooms, room chat and a server-validated two-player tic-tac-toe game; its tables are published to Supabase Realtime. The sixth adds friend-only private messages and in-app social notifications. The seventh adds friend presence heartbeats and room invitations. The eighth records server-verified tic-tac-toe results and awards achievements; browser-reported scores from other games are not used in the leaderboard. The ninth and tenth add opt-in cross-device counters and game/favorite lists; they deliberately exclude tracker notes, calorie logs, passwords, emails, and tokens.

## First administrator

Create and confirm your own account first. Then, as the project owner in SQL Editor, grant the role only to that verified Auth user UUID (never by a display name or a client-side value):

```sql
insert into public.user_roles (user_id, role, granted_by)
select id, 'admin', id
from auth.users
where id = 'REPLACE_WITH_VERIFIED_AUTH_USER_UUID'
  and email_confirmed_at is not null
on conflict (user_id, role) do nothing;
```

The admin page can inspect player activity and publish global or player-specific plain-text events. User bans and game-catalog changes are intentionally not exposed until their server-side enforcement is implemented.

Game-event rows contain only the player ID, event type, game slug, optional reported score, and server timestamp. The browser can falsify score reports; use them for activity summaries, not prizes or trusted leaderboards. Platform announcements are plain text and are rendered as text, never HTML.

## 2. Configure email authentication redirects

In **Authentication → URL Configuration**:

- Site URL: `https://mcmaxic.github.io/quiet-step-projects/`
- Add this Redirect URL: `https://mcmaxic.github.io/quiet-step-projects/account/`
- Keep email confirmation enabled. The site should only show a signed-in profile after Supabase confirms the email when confirmation is required.

In **Authentication → Providers → Email**, make sure email/password sign-up is enabled. Supabase Auth sends confirmation and recovery messages; deliverability depends on the project's email settings and limits.

The built-in email sender on this project is currently limited to **2 emails per hour**. To raise practical delivery limits, configure a custom SMTP provider in Supabase; simply raising the dashboard counter does not increase the built-in provider's capacity.

## 3. Verify

After deploying the account page, create a test account with an email address you control, confirm the email, sign out, sign in again, save a profile edit, and test requests with a second account you control. Confirm profile rows appear in `public.profiles`. Do not test with another person's email.

## Security notes

- The publishable key is public by design; row-level security is mandatory and is configured by the migration.
- The account email and password are handled by Supabase Auth, not by the site's profile table.
- No service-role key is needed in the browser or in GitHub Pages.
- Rooms, chat, achievements, leaderboards, and admin permissions are not enabled yet. They require separate schema, policies, and server-side validation before they can be exposed.
