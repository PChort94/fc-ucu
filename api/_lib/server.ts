// Спільний код серверних функцій (Vercel). Файли в теці _lib не стають окремими адресами.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createHash, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import type { VercelRequest } from '@vercel/node';

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Не задано змінну середовища ${name}`);
  return v;
}

export function supabaseAdmin(): SupabaseClient {
  return createClient(env('VITE_SUPABASE_URL'), env('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function supabasePublic(): SupabaseClient {
  return createClient(env('VITE_SUPABASE_URL'), env('VITE_SUPABASE_PUBLISHABLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Адреса сайту, з якої прийшов запит (https://назва.vercel.app) */
export function siteOrigin(req: VercelRequest): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  return `${proto}://${host}`;
}

export function randomString(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

// --- Підписані cookie (щоб ніхто не підмінив state/код запрошення) ---
function sign(value: string): string {
  return createHmac('sha256', env('TELEGRAM_CLIENT_SECRET')).update(value).digest('base64url');
}

export function sealCookie(data: object): string {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function openCookie<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()) as T;
  } catch {
    return null;
  }
}

export function readCookie(req: VercelRequest, name: string): string | undefined {
  const header = req.headers.cookie ?? '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export const LOGIN_COOKIE = 'fcucu_login';
