import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Emblem } from './Emblem';

export function Layout() {
  const { settings, access } = useAuth();
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <Emblem size={36} />
          <span>{settings.team_name}</span>
        </NavLink>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <nav className="bottomnav">
        <NavLink to="/" end>
          <span className="ico">🏠</span>Головна
        </NavLink>
        <NavLink to="/team">
          <span className="ico">👥</span>Команда
        </NavLink>
        <NavLink to="/profile">
          <span className="ico">👤</span>Профіль
        </NavLink>
        {access === 'admin' && (
          <NavLink to="/admin">
            <span className="ico">⚙️</span>Адмін
          </NavLink>
        )}
      </nav>
    </div>
  );
}
