// Крок 2 входу: Telegram повертає користувача сюди з кодом.
// Перевіряємо підпис Telegram, знаходимо або створюємо учасника (лише за запрошенням)
// і відкриваємо сесію Supabase.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import {
  env, siteOrigin, supabaseAdmin, supabasePublic, openCookie, readCookie, LOGIN_COOKIE,
} from './_lib/server.js';

const JWKS = createRemoteJWKSet(new URL('https://oauth.telegram.org/.well-known/jwks.json'));

type LoginCookie = { state: string; verifier: string; invite: string | null; t: number };
type TelegramClaims = JWTPayload & {
  id?: number | string;
  name?: string;
  given_name?: string;
  family_name?: string;
  preferred_username?: string;
  picture?: string;
};

class LoginError extends Error {}

function fail(res: VercelResponse, code: string) {
  res.setHeader('Set-Cookie', `${LOGIN_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  res.redirect(302, `/login?error=${encodeURIComponent(code)}`);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (typeof req.query.error === 'string') return fail(res, 'cancelled');

    const code = typeof req.query.code === 'string' ? req.query.code : null;
    const state = typeof req.query.state === 'string' ? req.query.state : null;
    const saved = openCookie<LoginCookie>(readCookie(req, LOGIN_COOKIE));
    if (!code || !state || !saved || saved.state !== state || Date.now() - saved.t > 10 * 60_000) {
      return fail(res, 'expired');
    }

    // 1) Обмінюємо код на id_token
    const clientId = env('TELEGRAM_CLIENT_ID');
    const redirectUri = `${siteOrigin(req)}/api/telegram-callback`;
    const tokenRes = await fetch('https://oauth.telegram.org/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(`${clientId}:${env('TELEGRAM_CLIENT_SECRET')}`).toString('base64'),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: saved.verifier,
      }),
    });
    if (!tokenRes.ok) {
      console.error('Telegram token error', tokenRes.status, await tokenRes.text());
      return fail(res, 'telegram');
    }
    const { id_token } = (await tokenRes.json()) as { id_token?: string };
    if (!id_token) return fail(res, 'telegram');

    // 2) Перевіряємо підпис Telegram
    const { payload } = await jwtVerify<TelegramClaims>(id_token, JWKS, {
      issuer: 'https://oauth.telegram.org',
      audience: clientId,
    });
    const telegramId = Number(payload.id ?? payload.sub);
    if (!Number.isSafeInteger(telegramId)) return fail(res, 'telegram');

    // 3) Знаходимо або створюємо учасника
    const memberId = await findOrCreateMember(telegramId, payload, saved.invite);

    // 4) Відкриваємо сесію Supabase для цього учасника
    const admin = supabaseAdmin();
    const { data: userData, error: userErr } = await admin.auth.admin.getUserById(memberId);
    if (userErr || !userData.user?.email) throw userErr ?? new Error('user without email');
    const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: userData.user.email,
    });
    if (linkErr) throw linkErr;
    const { data: otp, error: otpErr } = await supabasePublic().auth.verifyOtp({
      token_hash: link.properties.hashed_token,
      type: 'magiclink',
    });
    if (otpErr || !otp.session) throw otpErr ?? new Error('no session');

    res.setHeader('Set-Cookie', `${LOGIN_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    const hash = new URLSearchParams({
      access_token: otp.session.access_token,
      refresh_token: otp.session.refresh_token,
    });
    res.redirect(302, `/auth/callback#${hash.toString()}`);
  } catch (e) {
    if (e instanceof LoginError) return fail(res, e.message);
    console.error(e);
    return fail(res, 'server');
  }
}

async function findOrCreateMember(telegramId: number, tg: TelegramClaims, inviteToken: string | null) {
  const admin = supabaseAdmin();

  const { data: existing, error: findErr } = await admin
    .from('members')
    .select('id, is_active')
    .eq('telegram_id', telegramId)
    .maybeSingle();
  if (findErr) throw findErr;
  if (existing) {
    if (!existing.is_active) throw new LoginError('inactive');
    return existing.id as string;
  }

  // Новий учасник. Перший учасник у системі стає адміністратором.
  const { count, error: countErr } = await admin.from('members').select('id', { count: 'exact', head: true });
  if (countErr) throw countErr;
  const isFirst = (count ?? 0) === 0;

  let invite: { id: string; uses: number; default_role_id: string | null } | null = null;
  if (!isFirst) {
    if (!inviteToken) throw new LoginError('no_invite');
    const { data, error } = await admin
      .from('invites')
      .select('id, uses, max_uses, expires_at, revoked, default_role_id')
      .eq('token', inviteToken)
      .maybeSingle();
    if (error) throw error;
    if (!data || data.revoked || data.uses >= data.max_uses || new Date(data.expires_at) < new Date()) {
      throw new LoginError('bad_invite');
    }
    invite = data;
  }

  // Обліковий запис Supabase (пошта технічна, листи на неї не надсилаються)
  const email = `tg${telegramId}@users.fc-ucu.example.com`;
  let userId: string;
  const created = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { telegram_id: telegramId },
  });
  if (created.data.user) {
    userId = created.data.user.id;
  } else {
    // Можливо, обліковий запис уже є після невдалої попередньої спроби
    const { data: link, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
    if (error || !link.user) throw created.error ?? error;
    userId = link.user.id;
  }

  const firstName = tg.given_name ?? tg.name?.split(' ')[0] ?? '';
  const lastName = tg.family_name ?? tg.name?.split(' ').slice(1).join(' ') ?? '';
  const { error: insErr } = await admin.from('members').insert({
    id: userId,
    telegram_id: telegramId,
    telegram_username: tg.preferred_username ?? null,
    first_name: firstName,
    last_name: lastName,
    photo_url: tg.picture ?? null,
  });
  if (insErr) throw insErr;

  // Початкова роль
  let roleId = invite?.default_role_id ?? null;
  if (!roleId) {
    const { data: role } = await admin
      .from('roles')
      .select('id')
      .eq('name', isFirst ? 'Адмін' : 'Польовий')
      .maybeSingle();
    roleId = role?.id ?? null;
  }
  if (roleId) {
    const { error } = await admin.from('member_roles').insert({ member_id: userId, role_id: roleId });
    if (error) throw error;
  }

  if (invite) {
    await admin.from('invites').update({ uses: invite.uses + 1 }).eq('id', invite.id);
  }
  return userId;
}
