import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase, readEntries, upload, asset, bucket, safeLink } from './api';
import { blank, kinds, names } from './types';
import type { Entry, Kind } from './types';

const message = (e: unknown) => typeof e === 'object' && e !== null && 'message' in e ? String(e.message) : String(e);

export default function Admin({ onSaved }: { onSaved: () => Promise<void> }) {
    const [authorized, setAuthorized] = useState(false);
    const [mfaNeeded, setMfaNeeded] = useState(false);
    const [factorId, setFactorId] = useState('');
    const [secret, setSecret] = useState('');
    const [code, setCode] = useState('');
    const [checking, setChecking] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const [entries, setEntries] = useState<Entry[]>([]);
    const [kind, setKind] = useState<Kind>('project');
    const [editing, setEditing] = useState<Entry | null>(null);
    const [tags, setTags] = useState('');
    const [files, setFiles] = useState<string[]>([]);
    const [filePage, setFilePage] = useState(0);
    const [hasNext, setHasNext] = useState(false);
    const refresh = async () => setEntries(await readEntries(true));
    const refreshFiles = async (page = 0) => {
        if (!supabase) return;
        const { data, error } = await supabase.storage.from(bucket).list('', { limit: 51, offset: page * 50, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw error;
        setFiles((data || []).slice(0, 50).map(f => f.name));
        setHasNext((data || []).length > 50);
        setFilePage(page);
    };
    useEffect(() => {
        if (!supabase) {
            setChecking(false);
            return;
        }
        const client = supabase;
        let alive = true;
        let sequence = 0;
        const check = async () => {
            const n = ++sequence;
            setChecking(true);
            try {
                const { data: { session }, error } = await client.auth.getSession();
                if (error) throw error;
                if (!session) {
                    if (alive && n === sequence) {
                        setAuthorized(false);
                        setMfaNeeded(false);
                        setFactorId('');
                        setSecret('');
                        setEntries([]);
                    }
                    return;
                }
                const result = await client.rpc('is_portfolio_owner');
                if (result.error) throw result.error;
                if (!alive || n !== sequence) return;
                if (result.data !== true) {
                    setAuthorized(false);
                    setMfaNeeded(false);
                    setSecret('');
                    setFactorId('');
                    setEntries([]);
                    setError('This account is not authorized.');
                    await client.auth.signOut();
                    return;
                }
                const admin = await client.rpc('is_portfolio_admin');
                if (admin.error) throw admin.error;
                if (!alive || n !== sequence) return;
                if (admin.data !== true) {
                    const factors = await client.auth.mfa.listFactors();
                    if (factors.error) throw factors.error;
                    if (!alive || n !== sequence) return;
                    if (factors.data.totp[0]) setFactorId(factors.data.totp[0].id);
                    setMfaNeeded(true);
                    setAuthorized(false);
                    setEntries([]);
                    return;
                }
                setMfaNeeded(false);
                setSecret('');
                setCode('');
                const rows = await readEntries(true);
                if (alive && n === sequence) {
                    setAuthorized(true);
                    setEntries(rows);
                }
            } catch (e) {
                if (alive && n === sequence) {
                    setAuthorized(false);
                    setMfaNeeded(false);
                    setError(message(e));
                }
            } finally {
                if (alive && n === sequence) setChecking(false);
            }
        };
        const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION' || event === 'MFA_CHALLENGE_VERIFIED' || event === 'TOKEN_REFRESHED') setTimeout(() => {
                if (alive) void check();
            }, 0);
        });
        return () => {
            alive = false;
            subscription.unsubscribe();
        };
    }, []);
    useEffect(() => {
        if (authorized) refreshFiles().catch(e => setError(message(e)));
    }, [authorized]);
    async function login(e: FormEvent) {
        e.preventDefault();
        if (!supabase) return;
        setBusy(true);
        setError('');
        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            setPassword('');
        } catch (e) {
            setError(message(e));
        } finally {
            setBusy(false);
        }
    }
    function edit(row: Entry) {
        setEditing({ ...row });
        setTags(row.tags.join(', '));
        setError('');
        setNotice('');
    }
    function update<K extends keyof Entry>(key: K, value: Entry[K]) {
        setEditing(prev => prev ? { ...prev, [key]: value } : prev);
    }
    async function perform(fn: () => Promise<void>) {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await fn();
        } catch (e) {
            setError(message(e));
        } finally {
            setBusy(false);
        }
    }
    async function save(e: FormEvent) {
        e.preventDefault();
        if (!editing || !supabase) return;
        const client = supabase;
        const row = {
            ...editing,
            title: editing.title.trim(),
            tags: tags.split(',').map(t => t.trim()).filter(Boolean)
        };
        await perform(async () => {
            if (!row.title) throw Error('Title is required.');
            if (row.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.contact_email)) throw Error('Enter a valid public email.');
            if ([row.link, row.secondary_link].some(u => u && !safeLink(u))) throw Error('Use valid http or https links.');
            const { error } = await client.from('entries').upsert(row);
            if (error) throw error;
            setEditing(null);
            await refresh();
            await onSaved();
            setNotice('Saved successfully.');
        });
    }
    async function remove(row: Entry) {
        if (!supabase || !window.confirm('Delete ' + row.title + '? Uploaded files remain in storage until removed separately.')) return;
        const client = supabase;
        await perform(async () => {
            const { error } = await client.from('entries').delete().eq('id', row.id).select('id').single();
            if (error) throw error;
            await refresh();
            await onSaved();
            if (editing?.id === row.id) setEditing(null);
            setNotice('Entry deleted.');
        });
    }
    async function uploadInto(file: File | undefined, field: 'image_path' | 'file_path') {
        if (!file) return;
        if (field === 'image_path' && !file.type.startsWith('image/')) {
            setError('Choose an image for screenshots.');
            return;
        }
        await perform(async () => {
            const path = await upload(file);
            update(field, path);
            await refreshFiles();
            setNotice('Public file uploaded. Save the entry to attach it.');
        });
    }
    async function removeFile(path: string) {
        if (!supabase) return;
        if (entries.some(e => e.image_path === path || e.file_path === path) || editing?.image_path === path || editing?.file_path === path) {
            setError('Detach this file from all entries and save first.');
            return;
        }
        if (!window.confirm('Permanently delete this public file?')) return;
        const client = supabase;
        await perform(async () => {
            const { error } = await client.storage.from(bucket).remove([path]);
            if (error) throw error;
            await refreshFiles();
            setNotice('File removed.');
        });
    }
    if (!supabase) return <main className="page admin">
        <h1>Admin setup required</h1>
        <p>Connect your Supabase project using the README instructions. Local preview is read-only.</p>
    </main>;
    if (checking) return <main className="page" role="status">Checking admin access…</main>;
    async function startMfa() {
        if (!supabase) return;
        const client = supabase;
        await perform(async () => {
            const factors = await client.auth.mfa.listFactors();
            if (factors.error) throw factors.error;
            const existing = factors.data.totp[0];
            if (existing) {
                setFactorId(existing.id);
                return;
            }
            for (const f of factors.data.all.filter(f => f.factor_type === 'totp' && f.status === 'unverified')) {
                const removed = await client.auth.mfa.unenroll({ factorId: f.id });
                if (removed.error) throw removed.error;
            }
            const enrolled = await client.auth.mfa.enroll({ factorType: 'totp' });
            if (enrolled.error) throw enrolled.error;
            setFactorId(enrolled.data.id);
            setSecret(enrolled.data.totp.secret);
        });
    }
    async function verifyMfa(e: FormEvent) {
        e.preventDefault();
        if (!supabase) return;
        const client = supabase;
        await perform(async () => {
            const result = await client.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
            if (result.error) throw result.error;
            const admin = await client.rpc('is_portfolio_admin');
            if (admin.error || admin.data !== true) throw Error('Admin verification failed. Sign out and try again.');
            await refresh();
            setSecret('');
            setCode('');
            setMfaNeeded(false);
            setAuthorized(true);
        });
    }
    if (mfaNeeded && !authorized) return <main className="page admin">
        <div className="login-panel">
            <span className="eyebrow">OWNER VERIFICATION</span>
            <h1>Two-step verification</h1>
            <p>Use an authenticator app to protect your admin account.</p>
            {
                !factorId ? <button
                    className="btn primary"
                    disabled={busy}
                    onClick={startMfa}
                >Set up authenticator</button> : <form onSubmit={verifyMfa}>
                    {
                        secret && <div className="mfa-secret">
                            <p>In your authenticator app, choose manual setup and enter this time-based key. Keep it private.</p>
                            <code>{secret}</code>
                        </div>
                    }
                    <label>Six-digit code<input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                        value={code}
                        onChange={e => setCode(e.target.value)}
                    />
                    </label>
                    <button className="btn primary" disabled={busy}>Verify</button>
                </form>
            }
            {error && <p className="error" role="alert">{error}</p>}
            <button
                className="btn neutral"
                disabled={busy}
                onClick={() => perform(async () => {
                    const { error } = await supabase!.auth.signOut();
                    if (error) throw error;
                    setSecret('');
                    setFactorId('');
                    setMfaNeeded(false);
                })}
            >Sign out</button>
        </div>
    </main>;
    if (!authorized) return <main className="page admin">
        <div className="login-panel">
            <span className="eyebrow">PRIVATE WORKSPACE</span>
            <h1>Admin sign in</h1>
            <form onSubmit={login}>
                <label>Email<input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                />
                </label>
                <label>Password<input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                />
                </label>
                {error && <p role="alert" className="error">{error}</p>}
                <button className="btn primary" disabled={busy}>Sign in</button>
            </form>
        </div>
    </main>;
    return <main className="page admin">
        <div className="admin-top">
            <div>
                <span className="eyebrow">OWNER ONLY</span>
                <h1>Content manager</h1>
            </div>
            <button
                className="btn neutral"
                disabled={busy}
                onClick={() => perform(async () => {
                    const { error } = await supabase!.auth.signOut();
                    if (error) throw error;
                    setEditing(null);
                    setAuthorized(false);
                })}
            >Sign out</button>
        </div>
        <p>Changes appear on the public portfolio after saving. Uploaded files are public; redact sensitive details before uploading.</p>
        {error && <p role="alert" className="error">{error}</p>}
        {notice && <p role="status" className="notice">{notice}</p>}
        <div className="admin-tabs">
            {
                kinds.map(k => <button
                    key={k}
                    disabled={busy}
                    className={k === kind ? 'selected' : ''}
                    onClick={() => {
                        setKind(k);
                        setEditing(null);
                    }}
                >{names[k]}</button>)
            }
        </div>
        <div className="admin-layout">
            <section className="admin-list">
                <div className="admin-top">
                    <h2>{names[kind]}</h2>
                    {
                        (kind !== 'profile' || !entries.some(e => e.kind === 'profile')) && <button
                            className="btn primary"
                            disabled={busy}
                            onClick={() => edit(blank(kind))}
                        >+ Add</button>
                    }
                </div>
                {
                    entries.filter(e => e.kind === kind).map(e => <div className="admin-row" key={e.id}>
                        <div>
                            <strong>{e.title}</strong>
                            <small>{e.published ? 'Published' : 'Unpublished'}</small>
                        </div>
                        <button disabled={busy} onClick={() => edit(e)}>Edit</button>
                        {kind !== 'profile' && <button disabled={busy} onClick={() => remove(e)}>Delete</button>}
                    </div>)
                }
            </section>
            <section className="editor">
                {
                    editing ? <form onSubmit={save}>
                        <h2>Edit {names[editing.kind]}
                        </h2>
                        <fieldset disabled={busy}>
                            <label>Title<input
                                required
                                value={editing.title}
                                onChange={e => update('title', e.target.value)}
                            />
                            </label>
                            <label>Subtitle / category<input value={editing.subtitle} onChange={e => update('subtitle', e.target.value)} />
                            </label>
                            <label>Description<textarea
                                rows={6}
                                value={editing.description}
                                onChange={e => update('description', e.target.value)}
                            />
                            </label>
                            <label>Tags (comma separated)<input value={tags} onChange={e => setTags(e.target.value)} />
                            </label>
                            <label>
                                {kind === 'profile' ? 'GitHub URL' : kind === 'project' ? 'Repository URL' : 'Primary / verification URL'}
                                <input
                                    type="url"
                                    value={editing.link}
                                    onChange={e => update('link', e.target.value)}
                                />
                            </label>
                            <label>
                                {kind === 'profile' ? 'LinkedIn URL' : kind === 'project' ? 'Live demo URL' : 'Secondary URL'}
                                <input
                                    type="url"
                                    value={editing.secondary_link}
                                    onChange={e => update('secondary_link', e.target.value)}
                                />
                            </label>
                            {
                                kind === 'profile' && <label>Public contact email (optional)<input
                                    type="email"
                                    value={editing.contact_email || ''}
                                    onChange={e => update('contact_email', e.target.value)}
                                />
                                </label>
                            }
                            <label>Screenshot / image<input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={e => {
                                    void uploadInto(e.target.files?.[0], 'image_path');
                                    e.target.value = '';
                                }}
                            />
                            </label>
                            {
                                editing.image_path && <div className="file-attached">
                                    <a
                                        href={asset(editing.image_path)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >View image</a>
                                    <button type="button" onClick={() => update('image_path', '')}>Detach</button>
                                </div>
                            }
                            <label>
                                {kind === 'profile' ? 'Resume PDF' : 'Certificate / supporting PDF or image'}
                                <input
                                    type="file"
                                    accept="application/pdf,image/png,image/jpeg,image/webp"
                                    onChange={e => {
                                        void uploadInto(e.target.files?.[0], 'file_path');
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                            {
                                editing.file_path && <div className="file-attached">
                                    <a
                                        href={asset(editing.file_path)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >View document</a>
                                    <button type="button" onClick={() => update('file_path', '')}>Detach</button>
                                </div>
                            }
                            <label>Display order<input
                                type="number"
                                step="1"
                                required
                                value={editing.position}
                                onChange={e => update('position', Number(e.target.value))}
                            />
                            </label>
                            <label className="check">
                                <input
                                    type="checkbox"
                                    checked={editing.published}
                                    onChange={e => update('published', e.target.checked)}
                                /> Published</label>
                            {
                                kind === 'project' && <label className="check">
                                    <input
                                        type="checkbox"
                                        checked={editing.featured}
                                        onChange={e => update('featured', e.target.checked)}
                                    /> Featured on home</label>
                            }
                            <div className="card-actions">
                                <button className="btn primary" type="submit">Save changes</button>
                                <button
                                    className="btn neutral"
                                    type="button"
                                    onClick={() => setEditing(null)}
                                >Cancel</button>
                            </div>
                        </fieldset>
                    </form> : <p>Select an entry or create a new one.</p>
                }
            </section>
        </div>
        <section className="admin-list">
            <div className="admin-top">
                <h2>Public file manager</h2>
                <button disabled={busy} onClick={() => perform(() => refreshFiles())}>Refresh</button>
            </div>
            <p>Files stay public even if their entry is unpublished. Detach before deleting. Maximum upload: 10 MB per file.</p>
            {
                files.map(f => <div className="admin-row" key={f}>
                    <a
                        href={asset(f)}
                        target="_blank"
                        rel="noreferrer"
                    >{f}</a>
                    <button disabled={busy} onClick={() => removeFile(f)}>Delete</button>
                </div>)
            }
            <div className="card-actions">
                <button disabled={busy || filePage === 0} onClick={() => perform(() => refreshFiles(filePage - 1))}>Previous</button>
                <button disabled={busy || !hasNext} onClick={() => perform(() => refreshFiles(filePage + 1))}>Next</button>
            </div>
        </section>
    </main>
}
