# Supabase backend for the VSK admin panel

This backend foundation is additive. It does not change the current public pages, styles, animations, routes, or the existing EmailJS form flow. The current website continues to operate as before until the separate frontend integration step is completed.

## Architecture

- **Supabase Auth** — employee sign-in and invitations.
- **Postgres** — requests, profiles, roles, notes, and audit history.
- **Row Level Security (RLS)** — protects employee and request data at the database layer.
- **Edge Functions** — public request intake, staff invitations, and role changes.
- **EmailJS** — sends notification emails after a request has been safely saved.

Roles:
- `admin`: manage staff, roles, requests, assignments, notes, and exports.
- `manager`: read and process requests, assign requests, and add notes.
- `viewer`: read requests and their notes/activity; cannot change data.

Physical deletion of requests is intentionally not exposed. Use the `archived` status instead.

## 1. Create a Supabase project

1. Create a project in the Supabase Dashboard.
2. Select a region approved by the organization for its personal-data processing requirements. Do not select a region based only on latency.
3. Save the project reference, Project URL, and publishable key. Never put a secret/service-role key in the React application or GitHub Pages build.
4. In **Authentication → URL Configuration**, add the deployed website URL to the allowed redirect URLs:
   `https://leonid895.github.io/hackathon/`

The public website is still hosted at GitHub Pages. No public page changes are required for this setup stage.

## 2. Link the repository and apply the migration

Install or run the Supabase CLI, then from the repository root:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

This applies `supabase/migrations/20261204170000_initial_admin_schema.sql`.

The migration creates:
- `profiles` and `user_roles`;
- `requests`, `request_notes`, and append-only `request_activity`;
- a hashed-key rate-limit table for the public form intake;
- role helper functions and RLS policies;
- database triggers for profile creation, timestamps, and request audit events;
- guarded role-management and rate-limit RPCs.

## 3. Bootstrap the first administrator

The first administrator must be created manually from the Supabase Dashboard. This avoids a public or self-service path that could grant administrator privileges.

1. Open **Authentication → Users**.
2. Add the first employee account and confirm it.
3. Open **SQL Editor** and execute the following, replacing the email and display name:

```sql
insert into public.profiles (id, display_name)
select id, 'Имя администратора'
from auth.users
where lower(email) = lower('ADMIN_EMAIL')
on conflict (id) do update
set display_name = excluded.display_name;

insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where lower(email) = lower('ADMIN_EMAIL')
on conflict (user_id) do update
set role = 'admin'::public.app_role,
    granted_by = null,
    updated_at = now();
```

Confirm that exactly the intended account has the `admin` role. Never share the administrator password in chat, code, or repository files.

New accounts created by Supabase Auth receive the least-privileged `viewer` role automatically. Only an administrator can invite staff or change their roles.

## 4. Configure Edge Function secrets

Before deploying the functions, set these values in the Supabase project:

```bash
npx supabase secrets set \
  ALLOWED_ORIGINS=https://leonid895.github.io,http://localhost:5173 \
  INVITE_REDIRECT_URL=https://leonid895.github.io/hackathon/ \
  EMAILJS_SERVICE_ID=YOUR_EMAILJS_SERVICE_ID \
  EMAILJS_TEMPLATE_ID=YOUR_EMAILJS_TEMPLATE_ID \
  EMAILJS_PUBLIC_KEY=YOUR_EMAILJS_PUBLIC_KEY
```

Supabase automatically provides `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS`, and `SUPABASE_SECRET_KEYS` to Edge Functions. The code prefers the modern publishable/secret key maps and falls back to the legacy `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` variables for older projects. Do not copy a secret key into this repository or set it as a `VITE_*` variable.

The EmailJS public key is not a private key, but it is kept in function configuration here so the public website can submit requests through one backend endpoint. No EmailJS Private Key is needed. Supabase-injected API key maps are platform variables; do not try to add them with `supabase secrets set`.

## 5. Deploy the functions

```bash
npx supabase functions deploy create-request
npx supabase functions deploy invite-staff
npx supabase functions deploy update-staff-role
```

The `create-request` function is intentionally public because website visitors are not signed in. It validates the submission, checks the existing honeypot field, applies a per-source rate limit, stores consent and the request, then attempts the EmailJS notification. A notification failure does not discard the saved request.

The staff functions require a valid Supabase user session and independently check that the caller has the administrator role. Role changes are checked again in a database function; the last administrator cannot be demoted.

## 6. Frontend connection (next implementation step)

The next code change will:
- add Supabase client configuration using `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`;
- connect the current contact and internship forms to `create-request`, without changing their appearance or wording;
- add the hidden `/#/admin/*` routes and sign-in flow;
- build the request dashboard and staff management interface.

Until this frontend integration is deliberately enabled, the public forms continue to use their existing EmailJS flow and the admin panel is not yet available.

For GitHub Pages, add the **public** Project URL and publishable/anon key as repository/environment variables for the Pages build. They are browser-visible by design and are safe only when RLS is correctly configured. Never add a Supabase secret/service-role key to GitHub variables used by Vite.

## Security notes

- Keep `private` out of the list of exposed PostgREST schemas.
- Do not grant `anon` direct access to requests, roles, notes, profiles, activity, or rate-limit rows.
- The only public write path for a request is the validated `create-request` Edge Function.
- `user_roles` is read-only to browser clients. Role changes go through administrator-only Edge Functions.
- Request notes and activity history are append-only for employees.
- Choose retention, backups, employee access, and data-processing arrangements with the organization before collecting real applicants' personal data.
