# v0.3.1 Business Account setup

The `package.json` version stays at 1.1.0. "v0.3.1" is the name of this feature release; writing it into `package.json` would read as a downgrade.

## Before you start
- Use a **new** Supabase project, or check that no `profiles`, `organizations`, `organization_members`, `organization_invitations` or `organization_reports` tables, `org_role` type or `org-logos` bucket already exist. The migrations are not written to merge with existing ones.
- Back up any project that holds real data.

## 1. Database
Either paste the two files in `supabase/migrations/` into the SQL Editor, in filename order, or:

```bash
npx supabase login
npx supabase init          # once; keeps the existing migrations and function
npx supabase link --project-ref YOUR_REF
npx supabase db push
```

## 2. Auth (dashboard)
- Sign In / Providers → Email: enable it and keep **Confirm email ON**. Minimum password length: 8.
- URL Configuration:
  - Site URL: `https://your-domain.pages.dev/`
  - Redirect URLs: `https://your-domain.pages.dev/**` and `http://localhost:5173/**`
- Emails → SMTP: **set up your own SMTP provider.** Supabase's built-in sender only delivers to your project team and is tightly rate limited, so real users would not get verification or reset emails.

Verification and password-reset links must be opened in the same browser that requested them (PKCE flow). A verification link opened elsewhere still confirms the address; the user then signs in manually.

## 3. Environment

Local: copy `.env.example` to `.env.local` and fill in both values (Project Settings → API).

```
VITE_SUPABASE_URL=https://YOUR_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your anon or publishable key
```

Never use a `service_role` or `sb_secret_` key. The app refuses to start the account features with one, but it would still be embedded in the built files.

## 4. Invitation email (Edge Function + Resend)
Create a Resend account, verify a sending domain, then:

```bash
npx supabase secrets set RESEND_API_KEY=... INVITE_FROM="CompanyLoss AI <invite@your-domain.mn>" APP_URL=https://your-domain.pages.dev/
npx supabase functions deploy send-invitation
```

`APP_URL` also sets the allowed browser origin, so invitations sent from `localhost` or a preview URL will not email. Without the function, invitations still work: the app says the email was not sent and shows a link to pass on yourself.

## 5. Cloudflare Pages
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables (Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22.13.0`
- Redeploy after changing any `VITE_` variable; they are fixed at build time.

Preview deployments need their URL added to the Redirect URLs.

## 6. Check on the real project (not yet done)
1. Sign up, confirm by email, log in, reload, log out.
2. Reset a password.
3. Create an organization and upload a logo.
4. Invite a second address as Viewer, accept, confirm it cannot edit or delete.
5. Save a report to the organization and open it as the second user.
6. With a third account in another organization, confirm none of the above is visible.

## Permissions

| Action | Owner | Admin | Analyst | Viewer |
|---|---|---|---|---|
| Read organization reports and member list | yes | yes | yes | yes |
| Save reports to the organization | yes | yes | yes | no |
| Edit or delete reports | all | all | own | no |
| Edit organization, logo | yes | yes | no | no |
| Invite, change roles, remove members | yes | not owners | no | no |
| Delete organization | yes | no | no | no |

The last owner cannot leave or be demoted. Anyone else can leave. Invitations expire after 7 days, one pending invitation per email, 50 per inviter per day. Removing or demoting an inviter cancels their pending invitations.

## Known limits
- Uploading and analysing documents runs in the browser and needs no account, so roles govern only what is **saved to an organization**. Source files are never uploaded.
- Saved reports contain the figures, report text, confirmed values and source file names.
- Local (not signed in) data stays in the browser after logout.
- Deleting a user in the Supabase dashboard who is the sole owner leaves that organization without an owner. Assign another owner first.
- Saved reports cannot be renamed or edited in the UI yet, only opened and deleted.
