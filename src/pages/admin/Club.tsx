import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { uploadImage } from '../../lib/upload';
import { Emblem } from '../../components/Emblem';

export function AdminClubPage() {
  const { settings, reloadSettings } = useAuth();
  const [name, setName] = useState(settings.team_name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => setName(settings.team_name), [settings.team_name]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase.from('app_settings').update({ team_name: name.trim() }).eq('id', true);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'Назву збережено' });
    await reloadSettings();
  }

  async function onEmblem(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const url = await uploadImage('branding', 'emblem', file, { maxSize: 512, keepTransparency: true });
      const { error } = await supabase.from('app_settings').update({ emblem_url: url }).eq('id', true);
      if (error) throw error;
      await reloadSettings();
      setMsg({ ok: true, text: 'Емблему оновлено' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="card center">
        <Emblem size={140} />
        <label className="btn btn-outline">
          {busy ? 'Завантаження…' : 'Завантажити емблему'}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => onEmblem(e.target.files?.[0])} />
        </label>
        <p className="muted small">Найкраще підходить квадратний PNG з прозорим фоном.</p>
      </div>
      <form className="card form" onSubmit={save}>
        <label>Назва клубу<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn">Зберегти</button>
      </form>
      {msg && <p className={msg.ok ? 'success' : 'alert'}>{msg.text}</p>}
    </div>
  );
}
