import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { MemberWithRoles } from './types';

/** Завантажує всіх учасників разом з їхніми ролями */
export function useTeam(includeInactive = false) {
  const [members, setMembers] = useState<MemberWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    let q = supabase.from('members').select('*, member_roles(role_id)').order('first_name');
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (error) setError(error.message);
    setMembers((data as MemberWithRoles[]) ?? []);
    setLoading(false);
  }, [includeInactive]);

  useEffect(() => {
    void load();
  }, [load]);

  return { members, loading, error, reload: load };
}
