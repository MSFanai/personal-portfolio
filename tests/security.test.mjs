import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sql = read('supabase/01-schema.sql');
// Static regression checks; these do not replace live RLS/MFA integration tests.
test('admin authorization requires allowlisted UUID and AAL2', () => {
    assert.match(sql, /where user_id = \(select auth.uid\(\)\)/);
    assert.match(sql, /public.is_portfolio_owner\(\)\) and coalesce\(\(select auth.jwt\(\)\)->>'aal' = 'aal2',false\)/);
});
test('every content and file mutation policy is restricted to authenticated admins', () => {
    for (const name of [
        'entries_insert',
        'entries_update',
        'entries_delete',
        'portfolio_files_insert',
        'portfolio_files_delete'
    ]) {
        const policy = sql.match(new RegExp('create policy ' + name + '[^;]+;'))?.[0];
        assert.ok(policy, name);
        assert.match(policy, /to authenticated/);
        assert.match(policy, /is_portfolio_admin\(\)/);
    }
});
test('draft reads are restricted and owner allowlist is not publicly editable', () => {
    assert.match(sql, /using \(published or \(select public.is_portfolio_admin\(\)\)\)/);
    assert.match(sql, /revoke all on public.portfolio_admins from anon, authenticated/);
    assert.match(read('.gitignore'), /^\.env\.\*$/m);
});
