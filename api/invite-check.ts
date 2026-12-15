// Перевіряє, чи посилання-запрошення ще дійсне (для сторінки /invite/КОД)
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabaseAdmin } from './_lib/server.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = typeof req.query.token === 'string' ? req.query.token.slice(0, 64) : '';
  if (!token) return res.status(400).json({ valid: false });
  try {
    const { data } = await supabaseAdmin()
      .from('invites')
      .select('uses, max_uses, expires_at, revoked')
      .eq('token', token)
      .maybeSingle();
    const valid =
      !!data && !data.revoked && data.uses < data.max_uses && new Date(data.expires_at) > new Date();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ valid });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ valid: false });
  }
}
