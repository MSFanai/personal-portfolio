# Pre-publication security checks

Use a fresh Supabase project and disposable test records. The SQL schema supplies the authorization policies; the browser admin screen alone is not security. The public bucket is deliberately public for recruiter-visible materials.

- Ensure public signup is disabled and only your own Auth UUID appears in `public.portfolio_admins`. Never expose the service-role key. Confirm `.env.local` is ignored using `git check-ignore .env.local`.
- From SQL Editor, impersonate anonymous and authenticated roles in a transaction (replace sample UUID with an actual non-admin user ID). Each block must be run separately; expected failed writes may abort the transaction, then execute `rollback;`.

```sql
begin;
set local role anon;
select count(*) from public.entries where published;
select public.is_portfolio_admin(); -- false
update public.entries set title='unauthorized' where kind='profile'; -- denied
rollback;
```

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000000',true);
select public.is_portfolio_admin(); -- false (use real non-admin UUID if testing a created user)
select count(*) from public.entries where not published; -- zero
update public.entries set title='unauthorized' where kind='profile' returning id; -- zero rows
rollback;
```

- In an incognito browser, log in as a non-allowlisted test account; admin access must be denied. Use a test REST request with the publishable key and non-admin token to verify insert, update and delete cannot change content. For update/delete, RLS may return success with zero affected rows; verify data did not change. Verify Storage upload/remove are denied for that user and anonymous callers. Owner operations must succeed. Remove test user and test content.
- Check Security Advisor, review other policies if using an existing project, enable MFA on your Supabase/GitHub dashboard accounts, rotate exposed credentials, keep npm dependencies current, and take backups. Public document URLs remain public until removed; cached copies cannot be recalled.

- Owner password-only session (AAL1) must fail every mutation and draft read. Owner plus authenticator (AAL2) must succeed. Check both `is_portfolio_owner()` and `is_portfolio_admin()` independently; the latter must be false until MFA is verified. Check that signing out and closing the tab ends the local admin session.
- Public file URLs are intentionally not protected by authentication. Never upload confidential files or personal identifiers that should remain private.
