import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTeam } from '../lib/useTeam';
import { Avatar } from '../components/Avatar';
import { RoleChips } from '../components/RoleChips';
import { Loading } from '../components/Guards';
import { fullName } from '../lib/format';

export function TeamPage() {
  const { roles } = useAuth();
  const { members, loading } = useTeam();
  const [filter, setFilter] = useState<string>('all');

  const shown = useMemo(
    () => (filter === 'all' ? members : members.filter((m) => m.member_roles.some((r) => r.role_id === filter))),
    [members, filter],
  );

  if (loading) return <Loading />;

  return (
    <div className="stack">
      <h1>Команда <span className="muted">({members.length})</span></h1>
      <div className="filter-row">
        <button className={`pill ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          Усі
        </button>
        {roles.map((r) => (
          <button key={r.id} className={`pill ${filter === r.id ? 'active' : ''}`} onClick={() => setFilter(r.id)}>
            {r.name}
          </button>
        ))}
      </div>
      <ul className="list">
        {shown.map((m) => (
          <li key={m.id}>
            <Link to={`/members/${m.id}`} className="list-item">
              <Avatar url={m.photo_url} name={fullName(m)} />
              <div className="grow">
                <div className="name">
                  {fullName(m)}
                  {m.jersey_number != null && <span className="jersey">#{m.jersey_number}</span>}
                </div>
                <RoleChips roleIds={m.member_roles.map((r) => r.role_id)} roles={roles} />
              </div>
            </Link>
          </li>
        ))}
        {shown.length === 0 && <li className="muted">Нікого не знайдено</li>}
      </ul>
    </div>
  );
}
