export type AccessLevel = 'viewer' | 'member' | 'admin';

export interface Role {
  id: string;
  name: string;
  access_level: AccessLevel;
  sort_order: number;
  is_system: boolean;
}

export interface Member {
  id: string;
  telegram_id: number;
  telegram_username: string | null;
  first_name: string;
  last_name: string;
  nickname: string | null;
  birth_date: string | null;
  photo_url: string | null;
  phone: string | null;
  jersey_number: number | null;
  bio: string | null;
  is_active: boolean;
  created_at: string;
}

export interface MemberWithRoles extends Member {
  member_roles: { role_id: string }[];
}

export interface AppSettings {
  team_name: string;
  emblem_url: string | null;
}

export interface Invite {
  id: string;
  token: string;
  note: string | null;
  default_role_id: string | null;
  max_uses: number;
  uses: number;
  expires_at: string;
  revoked: boolean;
  created_at: string;
}

export const ACCESS_LABELS: Record<AccessLevel, string> = {
  admin: 'Адміністратор (повне керування)',
  member: 'Учасник (участь і голосування)',
  viewer: 'Лише перегляд',
};

export const ACCESS_RANK: Record<AccessLevel, number> = { viewer: 0, member: 1, admin: 2 };

export function effectiveAccess(roleIds: string[], roles: Role[]): AccessLevel {
  let best: AccessLevel = 'viewer';
  for (const r of roles) {
    if (roleIds.includes(r.id) && ACCESS_RANK[r.access_level] > ACCESS_RANK[best]) best = r.access_level;
  }
  return best;
}
