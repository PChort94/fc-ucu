import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/format';
import type { Invite } from '../../lib/types';

export function AdminInvitesPage() {
  const { roles, me } = useAuth();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [note, setNote] = useState('Чат команди');
  const [roleId, setRoleId] = useState('');
  const [maxUses, setMaxUses] = useState(30);
  const [days, setDays] = useState(14);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('invites').select('*').order('created_at', { ascending: false });
    setInvites(data ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!roleId && roles.length) setRoleId(roles.find((r) => r.name === 'Польовий')?.id ?? roles[0].id);
  }, [roles, roleId]);

  const link = (i: Invite) => `${window.location.origin}/invite/${i.token}`;

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await supabase.from('invites').insert({
      note: note.trim() || null,
      default_role_id: roleId || null,
      max_uses: maxUses,
      expires_at: new Date(Date.now() + days * 86_400_000).toISOString(),
      created_by: me?.id,
    });
    if (error) setError(error.message);
    await load();
  }

  async function copy(i: Invite) {
    try {
      await navigator.clipboard.writeText(link(i));
      setCopied(i.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt('Скопіюйте посилання', link(i));
    }
  }

  async function revoke(i: Invite) {
    if (!window.confirm('Скасувати це запрошення? Посилання перестане працювати.')) return;
    await supabase.from('invites').update({ revoked: true }).eq('id', i.id);
    await load();
  }

  const isValid = (i: Invite) => !i.revoked && i.uses < i.max_uses && new Date(i.expires_at) > new Date();

  return (
    <div className="stack">
      <form className="card form" onSubmit={create}>
        <h3>Нове посилання-запрошення</h3>
        <label>Примітка<input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <label>
          Роль для нових учасників
          <select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <div className="row">
          <label>Скільки людей<input type="number" min={1} max={200} value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} /></label>
          <label>Дійсне днів<input type="number" min={1} max={90} value={days} onChange={(e) => setDays(Number(e.target.value))} /></label>
        </div>
        {error && <p className="alert">{error}</p>}
        <button className="btn">Створити посилання</button>
        <p className="muted small">Надішліть посилання в Telegram-чат команди. Кожен, хто його відкриє, зможе зареєструватися.</p>
      </form>

      <ul className="list">
        {invites.map((i) => (
          <li key={i.id} className={`card invite ${isValid(i) ? '' : 'inactive'}`}>
            <div className="name">{i.note || 'Без примітки'}</div>
            <div className="muted small">
              Використано {i.uses} з {i.max_uses} · до {formatDateTime(i.expires_at)}
              {i.revoked && ' · скасовано'}
              {' · роль: '}{roles.find((r) => r.id === i.default_role_id)?.name ?? '—'}
            </div>
            {isValid(i) && (
              <div className="row">
                <button className="btn small" onClick={() => copy(i)}>{copied === i.id ? 'Скопійовано ✓' : 'Копіювати посилання'}</button>
                <button className="btn btn-ghost small" onClick={() => revoke(i)}>Скасувати</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
