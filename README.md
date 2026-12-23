# Body Fixer Fitness

React + TypeScript + Vite + Tailwind CSS + Supabase. The gym-owner upgrade retains the fitness website and adds a membership sales funnel, trial enquiries, a secure owner portal, daily attendance, renewal tracking, and an improved member saved-plan experience.

## 1. Run the sales demo locally (Node.js 22+)

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The default configuration is **demo mode**. The membership prices and dashboard records are sample data. The demo contact and visit forms do not send or retain information. Use sample data only.

- `/#membership` — sample membership packages
- `/#trial` — demo booking/enquiry
- `/#owner-demo` — interactive sample dashboard (status, members, renewals and attendance; resets on leaving/reload)
- `/#owner` — real owner sign-in and access check
- `/#my-plans` — member's saved plans, available after authenticated sign-in

Member login, persistent plans, and water tracking require a real Supabase project even in sales-demo mode.

## 2. Configure Supabase for real member accounts and owner access

1. Create or open the Supabase project for this gym.
2. In Supabase SQL Editor, apply the files in `supabase/migrations/` in timestamp order **once**. Existing projects should only apply missing migrations. Back up an existing production database first.
3. Copy `.env.example` to `.env` and replace `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with your project's URL and public anon/publishable key. Never put a service-role or secret key in Vite environment variables. Restart Vite.
4. Configure Email authentication and your site's URL/allowed redirects. Register the owner with an actual verified email. Copy their UUID from Authentication → Users.
5. In the SQL Editor, as the database administrator, grant the owner access (replace the placeholder with the real verified UUID):

```sql
insert into public.gym_owners(user_id)
values ('REPLACE_WITH_OWNER_USER_UUID')
on conflict (user_id) do nothing;
```

6. To revoke access use `delete from public.gym_owners where user_id = 'REPLACE_WITH_OWNER_USER_UUID';`. Normal members cannot grant themselves owner permissions. The database enforces owner-only reads, updates and deletes via RLS; anonymous visitors may only submit enquiries.

## 3. Set the gym's real branding and offer

Use the public settings in `.env.example` (or configure identical build environment variables in Netlify). Set the gym name, actual address and opening hours, WhatsApp phone including country code, approved plan prices, optional logo and facility photo. Use images supplied or licensed by the gym. Prices are total amounts for the duration; a missing price in live mode displays “Enquire.” The visit form requests a date, rather than guaranteeing an appointment. Confirm requests manually from the owner dashboard.

Set `VITE_GYM_LIVE=true` only once the real gym details, privacy notice, backend and owner access have been configured and tested. The real forms then send records to Supabase, and the sample dashboard becomes unavailable. The app uses one Supabase project per gym; it is not a multi-tenant SaaS. The owner membership register is separate from self-service member login, so registering online does not automatically create a paid membership.

**Before accepting public enquiries:** add server-side anti-spam/rate-limiting (or a verified CAPTCHA through a server endpoint), publish a gym-specific privacy and retention policy, configure Supabase backups, and test email delivery. Only collect necessary contact data. Do not store health notes in enquiry forms. No online payment, SMS/WhatsApp reminder delivery or QR attendance is included: renewals and attendance are managed manually. The WhatsApp link opens the gym's chat if configured.

## 4. Deploy on Netlify

Import the GitHub repository and select the branch containing the upgrade. The included `netlify.toml` specifies `npm run build`, output `dist`, Node 22 and SPA fallback. Add the environment variables from section 2/3 in Netlify's project settings, then deploy. Demo mode is the default. Confirm the deployed URL is in Supabase Authentication URL configuration. Connect your client's domain only after acceptance testing.

## 5. Verification

```bash
npm run build
npm test
npm run lint
```

Tests cover date boundaries in India, expiry classifications, dashboard metrics, phone validation and plan prices. On a configured deployment, smoke-test registration, email confirmation, login/logout, click Save while signed out (after sign-in the chosen plan should be saved and My Plans should open), saved plan removal and reload, the water goal and logging, enquiry submit, owner-only access, status changes, renew/edit/delete member and daily attendance. Test both a normal member account and a verified gym owner, plus mobile layout. Failed writes must show an error rather than report false success.

The calorie tool now shows adult maintenance estimates only, not weight-loss or gain prescriptions, and nutrition cards are meal ideas rather than fixed calorie targets.

Never commit `.env` or real user/member data.
