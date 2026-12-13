import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rows = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));
test('IDs are unique and seed has one profile', () => {
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
    assert.equal(rows.filter(r => r.kind === 'profile').length, 1);
});
test('Three real projects are featured; no fabricated screenshots or links', () => {
    assert.equal(rows.filter(r => r.kind === 'project' && r.featured).length, 3);
    assert.ok(rows.filter(r => r.kind === 'project').every(r => r.image_path === '' && r.link === ''));
});
test('Every entry has all required columns and valid links', () => {
    for (const r of rows) {
        assert.ok(r.title.trim());
        assert.ok(Array.isArray(r.tags));
        assert.equal(typeof r.published, 'boolean');
        for (const l of [r.link, r.secondary_link]) if (l) assert.ok(['https:', 'http:'].includes(new URL(l).protocol));
    }
});
