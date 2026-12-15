import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function Loading() {
  return (
    <div className="center-screen">
      <div className="spinner" aria-label="Завантаження" />
    </div>
  );
}

/** Пускає лише учасників клубу. Без дати народження відправляє заповнити профіль. */
export function RequireMember() {
  const { loading, memberChecked, session, me, signOut } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  if (!me && !memberChecked) return <Loading />;
  if (!me) {
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h2>Профіль не знайдено</h2>
          <p className="muted">Ваш обліковий запис не прив'язаний до клубу. Попросіть у адміністратора нове посилання-запрошення.</p>
          <button className="btn" onClick={() => void signOut()}>Вийти</button>
        </div>
      </div>
    );
  }
  if (!me.is_active) return <Navigate to="/login?error=inactive" replace />;
  if (!me.birth_date && location.pathname !== '/profile') {
    return <Navigate to="/profile?welcome=1" replace />;
  }
  return <Outlet />;
}

export function RequireAdmin() {
  const { access } = useAuth();
  if (access !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}
