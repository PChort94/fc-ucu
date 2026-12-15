import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Emblem } from '../components/Emblem';

export function InvitePage() {
  const { token = '' } = useParams();
  const { settings } = useAuth();
  const [state, setState] = useState<'checking' | 'valid' | 'invalid'>('checking');

  useEffect(() => {
    fetch(`/api/invite-check?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d: { valid: boolean }) => setState(d.valid ? 'valid' : 'invalid'))
      .catch(() => setState('invalid'));
  }, [token]);

  return (
    <div className="center-screen login">
      <div className="login-box">
        <Emblem size={120} />
        <h1>Вітаємо в {settings.team_name}!</h1>
        {state === 'checking' && <p className="muted">Перевіряємо запрошення…</p>}
        {state === 'invalid' && (
          <p className="alert">Запрошення недійсне або прострочене. Попросіть у адміністратора нове посилання.</p>
        )}
        {state === 'valid' && (
          <>
            <p>Вас запросили приєднатися до клубу. Увійдіть через Telegram, щоб створити профіль.</p>
            <a className="btn btn-telegram" href={`/api/telegram-start?invite=${encodeURIComponent(token)}`}>
              Приєднатися через Telegram
            </a>
          </>
        )}
      </div>
    </div>
  );
}
