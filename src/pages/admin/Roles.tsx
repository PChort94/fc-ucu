import { useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { ACCESS_LABELS, type AccessLevel, type Role } from '../../lib/types';

export function AdminRolesPage() {
  const { roles, reload } = useAuth();
  const [name, setName] = useState('');
  const [level, setLevel] = useState<AccessLevel>('member');
  const [error, setError] = useState<string | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    const { error } = await supabase
      .from('roles')
      .insert({ name: name.trim(), access_level: level, sort_order: 100 + roles.length });
    if (error) setError(error.code === '23505' ? 'Така роль уже існує' : error.message);
    else setName('');
    await reload();
  }

  async function rename(r: Role) {
    const next = window.prompt('Нова назва ролі', r.name)?.trim();
    if (!next || next === r.name) return;
    const { error } = await supabase.from('roles').update({ name: next }).eq('id', r.id);
    if (error) setError(error.message);
    await reload();
  }

  async function changeLevel(r: Role, l: AccessLevel) {
    const { error } = await supabase.from('roles').update({ access_level: l }).eq('id', r.id);
    if (error) setError(error.message);
    await reload();
  }

  async function remove(r: Role) {
    if (!window.confirm(`Видалити роль «${r.name}»? Її буде знято з усіх учасників.`)) return;
    const { error } = await supabase.from('roles').delete().eq('id', r.id);
    if (error) setError(error.message);
    await reload();
  }

  return (
    <div className="stack">
      <p className="muted small">
        Роль — це ярлик (наприклад «Воротар»), а права визначає її рівень доступу. Якщо в учасника кілька ролей,
        діє найвищий рівень.
      </p>
      {error && <p className="alert">{error}</p>}
      <ul className="list">
        {roles.map((r) => (
          <li key={r.id} className="card role-row">
            <div className="grow">
              <div className="name">{r.name} {r.is_system && <span className="muted small">· системна</span>}</div>
              {r.is_system ? (
                <div className="muted small">{ACCESS_LABELS[r.access_level]}</div>
              ) : (
                <select value={r.access_level} onChange={(e) => changeLevel(r, e.target.value as AccessLevel)}>
                  {(Object.keys(ACCESS_LABELS) as AccessLevel[]).map((l) => (
                    <option key={l} value={l}>{ACCESS_LABELS[l]}</option>
                  ))}
                </select>
              )}
            </div>
            <button className="icon-btn" onClick={() => rename(r)} title="Перейменувати">✏️</button>
            {!r.is_system && <button className="icon-btn" onClick={() => remove(r)} title="Видалити">🗑️</button>}
          </li>
        ))}
      </ul>

      <form className="card form" onSubmit={add}>
        <h3>Нова роль</h3>
        <label>Назва<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Напр. Капітан" /></label>
        <label>
          Права
          <select value={level} onChange={(e) => setLevel(e.target.value as AccessLevel)}>
            {(Object.keys(ACCESS_LABELS) as AccessLevel[]).map((l) => (
              <option key={l} value={l}>{ACCESS_LABELS[l]}</option>
            ))}
          </select>
        </label>
        <button className="btn">Додати роль</button>
      </form>
    </div>
  );
}
