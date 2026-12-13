import { createClient } from '@supabase/supabase-js';
import type { Entry } from './types';
import seed from './seed.json';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const supabase = url && key ? createClient(url, key, { auth: { storage: sessionStorage } }) : null;
export const previewEntries = seed as Entry[];
export const bucket = 'portfolio-public';

export function safeLink(value: string) {
    try {
        const u = new URL(value);
        return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
    } catch {
        return '';
    }
}

export function asset(path: string) {
    return path && supabase ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : '';
}

export async function readEntries(admin = false) {
    if (!supabase) return previewEntries;
    let q = supabase.from('entries').select('*').order('position').order('title');
    if (!admin) q = q.eq('published', true);
    const { data, error } = await q;
    if (error) throw error;
    return data as Entry[];
}

export async function upload(file: File) {
    if (!supabase) throw Error('Backend not configured.');
    const ext: Record<string, string> = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
        'application/pdf': 'pdf'
    };
    if (!ext[file.type] || file.size === 0 || file.size > 10 * 1024 * 1024) throw Error('Use PDF, PNG, JPEG or WebP up to 10 MB.');
    const path = crypto.randomUUID() + '.' + ext[file.type];
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return path;
}
