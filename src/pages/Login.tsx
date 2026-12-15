import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Emblem } from '../components/Emblem';
import { isConfigured } from '../lib/supabase';

const ERRORS: Record<string, string> = {
  no_invite: 'Ви ще не зареєстровані. Відкрийте посилання-запрошення з чату команди.',
  bad_invite: 'Запрошення недійсне або прострочене. Попросіть у адміністратора нове.',
  inactive: 'Ваш профіль деактивовано. Зверніться до адміністратора.',
  expired: 'Час входу минув. Спробуйте ще раз.',
  cancelled: 'Вхід скасовано.',
  telegram: 'Telegram не підтвердив вхід. Спробуйте ще раз.',
  config: 'Сервер не налаштований: перевірте змінні середовища (див. README).',
  server: 'Помилка сервера. Спробуйте пізніше.',
};

export function LoginPage() {
  const { session, me, loading, settings } = useAuth();
  const [params] = useSearchParams();
  const error = params.get('error');

  if (!loading && session && me?.is_active) return <Navigate to="/" replace />;

  return (
    <div className="center-screen login">
      <div className="login-box">
        <Emblem size={120} />
        <h1>{settings.team_name}</h1>
        <p className="muted">Застосунок футзального клубу</p>
        {!isConfigured && <p className="alert">Не задано адресу Supabase. Див. README.</p>}
        {error && <p className="alert">{ERRORS[error] ?? 'Не вдалося увійти.'}</p>}
        <a className="btn btn-telegram" href="/api/telegram-start">
          Увійти через Telegram
        </a>
        <p className="muted small">Реєстрація лише за запрошенням від адміністратора.</p>
      </div>
    </div>
  );
}
