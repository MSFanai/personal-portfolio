# M.S. Fanai — personal portfolio

React + TypeScript + Vite, React Router (hash routes compatible with GitHub Pages), Lucide icons, responsive custom CSS, Supabase Auth/Postgres/Storage. No paid API is required. The free tiers are subject to provider quotas and policies. Motion is implemented in CSS, not an extra package. Technology logos use Simple Icons (Java uses a generic coffee icon). The mountain is cropped from the selected mockup; project thumbnails are deliberately honest text placeholders until you upload real screenshots.

## 1. Run in VS Code (Windows)

Install Node.js 22 LTS or newer supported LTS and Git. Extract the ZIP, open the extracted `portfolio-source` folder in VS Code, then open Terminal > New Terminal. Run:

```powershell
npm install
npm run dev
```

Open the local address Vite prints (normally http://localhost:5173). Without Supabase, the site uses `src/seed.json` as a read-only local preview. Press Ctrl+C to stop. To test/build:

```powershell
npm test
npm run build
npm run preview
```

## 2. Set up the real database and admin (one time)

Use a fresh Supabase project. If upgrading a previously configured instance, back up content and rerun only 01-schema.sql to add the email field and enforce MFA. Do not reseed live content.

1. Create a **free** project at https://supabase.com/dashboard. Save its database password privately; it is NOT used by the website.
2. In SQL Editor, paste and execute `supabase/01-schema.sql`. Then run `supabase/02-seed.sql` once. This creates the content table, policies, public file bucket and initial content.
3. In Authentication > Users, create your own email/password user (confirm the email in the dashboard if offered). Use a strong unique password. Under Authentication configuration, disable new public signups; keep email/password sign-in enabled. Only allowlisted user IDs can write even if signup were accidentally enabled.
4. Copy your user's UUID from Authentication > Users. Open `supabase/03-admin.sql`, replace the all-zero UUID with YOUR real user UUID, then execute it in SQL Editor. Do not allowlist any other user.
5. Get the project URL and publishable key (or legacy anon key) from the Supabase Connect dialog / Project Settings > API Keys. Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`). Fill both variables:

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-OR-ANON-KEY
```

Never put the service-role/secret key, database password or your login password in frontend code, GitHub variables or a chat. Publishable/anon keys are intentionally public; database RLS is the security boundary. Restart `npm run dev` after editing env values.

6. Open the footer's **Admin access** (or `/#/admin`). Sign in using the email/password you created. The dashboard requires authenticator-app TOTP verification after password login. On first login choose Set up authenticator, enter the displayed time-based key manually in an authenticator app, then enter its six-digit code. Keep the key private. SQL policies independently require the owner UUID and an AAL2 session. Enable TOTP MFA in Supabase Auth settings if disabled. If you lose your authenticator, recover access using your secured Supabase project dashboard; no in-app recovery codes are provided. Go to Profile and upload your public résumé PDF. Add the exact repository URLs, screenshots, certificate PDFs and verification links. Save each record.

## 3. Content management

- Admin categories: Profile, Projects, Skills, Experience, Research, Education, Certifications, Achievements.
- Use Add/Edit/Delete, Published toggle, ordering and Featured on home. New entries are drafts by default. Empty navigation sections are hidden on the connected public site. Profile supports an optional public contact email. A published record is readable by visitors. Unpublished records are readable only by the admin. Project detail pages have repository/demo links and optional supporting files.
- PDF/PNG/JPEG/WebP uploads: up to 10 MB each (intentional app limit, lower than provider maximum). Files are in a PUBLIC bucket: anyone with a file URL can access it even if a record is unpublished. Redact certificate IDs, signatures, addresses and other sensitive details where appropriate. Do not upload private documents. File deletion is separate: detach from entries, save, then delete in the public file manager. Visitors cannot upload, list files through the Storage API or change content under the supplied policies. Public files can still be accessed by URL.
- Initial seed: 3 completed projects, education, four certificate titles from prior résumé information, one co-authored publication, and skills. Verify these against your actual records before publication. No actual certificate PDFs, real project screenshots or exact repo links were supplied; those fields are blank. Experience/achievements are empty rather than invented. Phone and email are not published by default. Contact links use GitHub and LinkedIn. Only profile and published content go on the public site.
- The MLOps hero label is a focus area, not a claim of professional experience. Customize all editable information through the dashboard; the hero focus labels and navigation/design are in `src/App.tsx` and `src/style.css`.

## 4. Publish on GitHub Pages

Create a new public repository e.g. `portfolio` on GitHub. In VS Code terminal from this folder:

```powershell
git init
git add .
git commit -m "Build personal AI ML portfolio"
git branch -M main
git remote add origin https://github.com/MSFanai/portfolio.git
git push -u origin main
```

Adjust the remote URL if your repository name differs. In repository Settings > Secrets and variables > Actions > Variables, create `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the same public values. In Settings > Pages, choose GitHub Actions as the source. Open Actions > Deploy portfolio > Run workflow (or push a commit). The deployment URL is displayed by GitHub, typically `https://msfanai.github.io/portfolio/`. Hash routes avoid static-host refresh 404s. No backend server hosting is required. After deployment, content changes in Supabase do not need a Git commit. Design changes do.

## 5. Verify before making public

- `npm test`, `npm run build`, `npm run preview`: check successful build and all routes, responsive layout and theme persistence.
- In a fresh private browser, visit home, project details, certificates and research; confirm public content and links. Attempt admin login with an unauthorized account (create a temporary non-allowlisted user in Supabase dashboard, then remove it). It must be denied. Confirm anonymous and non-admin writes are denied by RLS; see SECURITY-CHECKLIST.md. Log in with owner and test add/edit/unpublish/delete, PDF/image upload and deletion with a disposable test record. Refresh public browser to confirm changes. Test again on deployed Pages URL.
- Confirm all screenshots, project URLs, certificate titles/verification links, CGPA and research citation against your records. Add real public résumé PDF; review it for personal information. Review free quota and backup requirements periodically. Free hosted projects may pause under provider policies. Export database content and download media periodically; free tier is not a guaranteed always-on service.

## Structure

`src/App.tsx` public routes/layout; `src/Admin.tsx` authenticated admin CRUD; `src/api.ts` Supabase client and storage; `src/types.ts` content types; `src/seed.json` local seed; `src/style.css` responsive theme; `supabase/` schema and initial data; `.github/workflows/deploy.yml` hosting pipeline.

## Build status

Seed integrity and static security regression tests were run during packaging. The original version built successfully on your laptop. For this refined version, the packaging environment could not resolve the npm registry (EAI_AGAIN), so dependencies could not be installed; full TypeScript compilation, browser rendering and live Supabase/MFA integration must be verified locally. Run the above commands locally before publication. No live account, remote repository or deployment has been created by this package.
