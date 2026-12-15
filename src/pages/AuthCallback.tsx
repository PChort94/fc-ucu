import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loading } from '../components/Guards';

/** Сервер повертає сюди токени сесії після входу через Telegram */
export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    window.history.replaceState(null, '', '/auth/callback');
    if (!access_token || !refresh_token) {
      navigate('/login?error=server', { replace: true });
      return;
    }
    supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) navigate('/login?error=server', { replace: true });
      else navigate('/', { replace: true });
    });
  }, [navigate]);

  return <Loading />;
}
