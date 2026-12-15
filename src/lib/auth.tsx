import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { effectiveAccess, type AccessLevel, type AppSettings, type Member, type Role } from './types';

interface AuthState {
  loading: boolean;
  memberChecked: boolean;
  session: Session | null;
  me: Member | null;
  myRoleIds: string[];
  roles: Role[];
  access: AccessLevel | null;
  settings: AppSettings;
  reload: () => Promise<void>;
  reloadSettings: () => Promise<void>;
  signOut: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = { team_name: 'ФК УКУ', emblem_url: null };

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Member | null>(null);
  const [memberChecked, setMemberChecked] = useState(false);
  const [myRoleIds, setMyRoleIds] = useState<string[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const reloadSettings = useCallback(async () => {
    const { data } = await supabase.from('app_settings').select('team_name, emblem_url').maybeSingle();
    if (data) {
      setSettings(data);
      document.title = data.team_name;
    }
  }, []);

  const loadMember = useCallback(async (s: Session | null) => {
    if (!s) {
      setMemberChecked(true);
      setMe(null);
      setMyRoleIds([]);
      setRoles([]);
      return;
    }
    const [memberRes, rolesRes, myRolesRes] = await Promise.all([
      supabase.from('members').select('*').eq('id', s.user.id).maybeSingle(),
      supabase.from('roles').select('*').order('sort_order'),
      supabase.from('member_roles').select('role_id').eq('member_id', s.user.id),
    ]);
    setMe(memberRes.data ?? null);
    setRoles(rolesRes.data ?? []);
    setMyRoleIds((myRolesRes.data ?? []).map((r) => r.role_id));
    setMemberChecked(true);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setSession(data.session);
      await Promise.all([loadMember(data.session), reloadSettings()]);
      if (active) setLoading(false);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setMemberChecked(false);
        // виклик поза обробником, щоб не блокувати клієнт Supabase
        setTimeout(() => void loadMember(s), 0);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadMember, reloadSettings]);

  const value: AuthState = {
    loading,
    memberChecked,
    session,
    me,
    myRoleIds,
    roles,
    access: me && me.is_active ? effectiveAccess(myRoleIds, roles) : null,
    settings,
    reload: () => loadMember(session),
    reloadSettings,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth поза AuthProvider');
  return ctx;
}
