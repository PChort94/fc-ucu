import type { Role } from '../lib/types';

export function RoleChips({ roleIds, roles }: { roleIds: string[]; roles: Role[] }) {
  const mine = roles.filter((r) => roleIds.includes(r.id));
  if (mine.length === 0) return <span className="muted small">Без ролі</span>;
  return (
    <div className="chips">
      {mine.map((r) => (
        <span key={r.id} className={`chip chip-${r.access_level}`}>
          {r.name}
        </span>
      ))}
    </div>
  );
}
