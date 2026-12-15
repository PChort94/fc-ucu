import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { useTeam } from '../../lib/useTeam';
import { supabase } from '../../lib/supabase';
import { Avatar } from '../../components/Avatar';
import { Loading } from '../../components/Guards';
import { fullName, formatDate } from '../../lib/format';
import type { MemberWithRoles } from '../../lib/types';

export function AdminMembersPage() {
  const { roles, me, reload: reloadMe } = useAuth();
  const { members, loading, reload } = useTeam(true);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggleRole(m: MemberWithRoles, roleId: string) {
    setError(null);
    const has = m.member_roles.some((r) => r.role_id === roleId);
    const { error } = has
      ? await supabase.from('member_roles').delete().eq('member_id', m.id).eq('role_id', roleId)
      : await supabase.from('member_roles').insert({ member_id: m.id, role_id: roleId });
    if (error) setError(error.message);
    await reload();
    if (m.id === me?.id) await reloadMe();
  }

  async function toggleActive(m: MemberWithRoles) {
    const msg = m.is_active
      ? `Деактивувати ${fullName(m)}? Учасник більше не зможе увійти.`
      : `Повернути ${fullName(m)} до клубу?`;
    if (!window.confirm(msg)) return;
    const { error } = await supabase.from('members').update({ is_active: !m.is_active }).eq('id', m.id);
    if (error) setError(error.message);
    await reload();
  }

  if (loading) return <Loading />;

  return (
    <div className="stack">
      <p className="muted small">
        Натисніть на учасника, щоб змінити ролі. Щоб зробити когось адміністратором, додайте йому роль «Адмін».
      </p>
      {error && <p className="alert">{error}</p>}
      <ul className="list">
        {members.map((m) => {
          const ids = m.member_roles.map((r) => r.role_id);
          return (
            <li key={m.id} className={`card admin-member ${m.is_active ? '' : 'inactive'}`}>
              <button className="list-item plain" onClick={() => setOpen(open === m.id ? null : m.id)}>
                <Avatar url={m.photo_url} name={fullName(m)} size={40} />
                <div className="grow left">
                  <div className="name">{fullName(m)} {!m.is_active && <span className="muted small">(неактивний)</span>}</div>
                  <div className="muted small">
                    {roles.filter((r) => ids.includes(r.id)).map((r) => r.name).join(', ') || 'Без ролі'}
                  </div>
                </div>
                <span>{open === m.id ? '▲' : '▼'}</span>
              </button>
              {open === m.id && (
                <div className="member-edit">
                  <p className="muted small">
                    Народження: {formatDate(m.birth_date)}
                    {m.telegram_username && <> · @{m.telegram_username}</>}
                  </p>
                  <div className="checks">
                    {roles.map((r) => (
                      <label key={r.id} className="check">
                        <input type="checkbox" checked={ids.includes(r.id)} onChange={() => toggleRole(m, r.id)} />
                        {r.name}
                      </label>
                    ))}
                  </div>
                  {m.id !== me?.id && (
                    <button className="btn btn-ghost small" onClick={() => toggleActive(m)}>
                      {m.is_active ? 'Деактивувати' : 'Активувати'}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
