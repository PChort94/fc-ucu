import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { uploadImage } from '../lib/upload';
import { Avatar } from '../components/Avatar';
import { RoleChips } from '../components/RoleChips';
import { fullName } from '../lib/format';

export function ProfilePage() {
  const { me, roles, myRoleIds, reload, signOut } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const welcome = params.get('welcome') === '1' || !me?.birth_date;

  const [form, setForm] = useState({
    first_name: '', last_name: '', nickname: '', birth_date: '', jersey_number: '', phone: '', bio: '',
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!me) return;
    setForm({
      first_name: me.first_name,
      last_name: me.last_name,
      nickname: me.nickname ?? '',
      birth_date: me.birth_date ?? '',
      jersey_number: me.jersey_number?.toString() ?? '',
      phone: me.phone ?? '',
      bio: me.bio ?? '',
    });
    setPhoto(me.photo_url);
  }, [me]);

  if (!me) return null;

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onPhoto(file: File | undefined) {
    if (!file || !me) return;
    setBusy(true);
    setMsg(null);
    try {
      const url = await uploadImage('avatars', me.id, file);
      const { error } = await supabase.from('members').update({ photo_url: url }).eq('id', me.id);
      if (error) throw error;
      setPhoto(url);
      await reload();
      setMsg({ ok: true, text: 'Фото оновлено' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!me) return;
    if (!form.first_name.trim()) return setMsg({ ok: false, text: "Вкажіть ім'я" });
    if (!form.birth_date) return setMsg({ ok: false, text: 'Вкажіть дату народження' });
    setBusy(true);
    setMsg(null);
    const jersey = form.jersey_number.trim() === '' ? null : Number(form.jersey_number);
    const { error } = await supabase
      .from('members')
      .update({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        nickname: form.nickname.trim() || null,
        birth_date: form.birth_date,
        jersey_number: jersey,
        phone: form.phone.trim() || null,
        bio: form.bio.trim() || null,
      })
      .eq('id', me.id);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: 'Не вдалося зберегти: ' + error.message });
    const wasWelcome = !me.birth_date;
    await reload();
    if (wasWelcome) navigate('/', { replace: true });
    else setMsg({ ok: true, text: 'Збережено' });
  }

  return (
    <div className="stack">
      {welcome && (
        <div className="card highlight">
          <h2>Ласкаво просимо! 👋</h2>
          <p>Заповніть профіль, щоб команда знала, коли вас вітати з днем народження.</p>
        </div>
      )}

      <section className="profile-head">
        <label className="avatar-upload">
          <Avatar url={photo} name={fullName(me)} size={112} />
          <span className="avatar-edit">📷 Змінити фото</span>
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => onPhoto(e.target.files?.[0])} />
        </label>
        <RoleChips roleIds={myRoleIds} roles={roles} />
      </section>

      <form className="card form" onSubmit={onSubmit}>
        <label>Ім'я *<input value={form.first_name} onChange={set('first_name')} required /></label>
        <label>Прізвище<input value={form.last_name} onChange={set('last_name')} /></label>
        <label>Прізвисько<input value={form.nickname} onChange={set('nickname')} placeholder="Необов'язково" /></label>
        <label>
          Дата народження *
          <input type="date" value={form.birth_date} onChange={set('birth_date')} max={new Date().toISOString().slice(0, 10)} required />
        </label>
        <label>
          Ігровий номер
          <input type="number" min={0} max={99} inputMode="numeric" value={form.jersey_number} onChange={set('jersey_number')} />
        </label>
        <label>Телефон<input type="tel" value={form.phone} onChange={set('phone')} placeholder="+380…" /></label>
        <label>Про себе<textarea rows={3} value={form.bio} onChange={set('bio')} /></label>
        {msg && <p className={msg.ok ? 'success' : 'alert'}>{msg.text}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Зберігаємо…' : 'Зберегти'}</button>
      </form>

      <button className="btn btn-ghost" onClick={() => void signOut()}>Вийти з акаунта</button>
    </div>
  );
}
