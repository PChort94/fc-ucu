import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { MemberWithRoles } from '../lib/types';
import { Avatar } from '../components/Avatar';
import { RoleChips } from '../components/RoleChips';
import { Loading } from '../components/Guards';
import { ageFrom, formatDate, fullName, yearsWord } from '../lib/format';

export function MemberPage() {
  const { id } = useParams();
  const { roles, me } = useAuth();
  const [member, setMember] = useState<MemberWithRoles | null | undefined>(undefined);

  useEffect(() => {
    supabase
      .from('members')
      .select('*, member_roles(role_id)')
      .eq('id', id!)
      .maybeSingle()
      .then(({ data }) => setMember((data as MemberWithRoles) ?? null));
  }, [id]);

  if (member === undefined) return <Loading />;
  if (member === null) return <p className="muted">Учасника не знайдено.</p>;

  const age = ageFrom(member.birth_date);

  return (
    <div className="stack">
      <Link to="/team" className="back">← Команда</Link>
      <section className="profile-head">
        <Avatar url={member.photo_url} name={fullName(member)} size={112} />
        <h1>
          {fullName(member)}
          {member.jersey_number != null && <span className="jersey big">#{member.jersey_number}</span>}
        </h1>
        {member.nickname && <p className="muted">«{member.nickname}»</p>}
        <RoleChips roleIds={member.member_roles.map((r) => r.role_id)} roles={roles} />
      </section>

      <dl className="card details">
        <dt>Дата народження</dt>
        <dd>
          {formatDate(member.birth_date)}
          {age != null && <span className="muted"> · {age} {yearsWord(age)}</span>}
        </dd>
        {member.telegram_username && (
          <>
            <dt>Telegram</dt>
            <dd>
              <a href={`https://t.me/${member.telegram_username}`} target="_blank" rel="noreferrer">
                @{member.telegram_username}
              </a>
            </dd>
          </>
        )}
        {member.phone && (
          <>
            <dt>Телефон</dt>
            <dd><a href={`tel:${member.phone}`}>{member.phone}</a></dd>
          </>
        )}
        {member.bio && (
          <>
            <dt>Про себе</dt>
            <dd className="pre">{member.bio}</dd>
          </>
        )}
      </dl>

      {me?.id === member.id && (
        <Link to="/profile" className="btn btn-outline">Редагувати мій профіль</Link>
      )}
    </div>
  );
}
