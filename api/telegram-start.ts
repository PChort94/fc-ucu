// Крок 1 входу: перенаправляє користувача на сторінку входу Telegram.
// Адреса: /api/telegram-start?invite=КОД (код запрошення необов'язковий)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { env, siteOrigin, randomString, pkceChallenge, sealCookie, LOGIN_COOKIE } from './_lib/server.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const invite = typeof req.query.invite === 'string' ? req.query.invite.slice(0, 64) : null;
    const state = randomString(24);
    const verifier = randomString(48);
    const redirectUri = `${siteOrigin(req)}/api/telegram-callback`;

    const cookie = sealCookie({ state, verifier, invite, t: Date.now() });
    res.setHeader(
      'Set-Cookie',
      `${LOGIN_COOKIE}=${encodeURIComponent(cookie)}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    );

    const url = new URL('https://oauth.telegram.org/auth');
    url.searchParams.set('client_id', env('TELEGRAM_CLIENT_ID'));
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid profile');
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge', pkceChallenge(verifier));
    url.searchParams.set('code_challenge_method', 'S256');

    res.redirect(302, url.toString());
  } catch (e) {
    console.error(e);
    res.redirect(302, `/login?error=config`);
  }
}
