import { NavLink, Outlet } from 'react-router-dom';

export function AdminLayout() {
  return (
    <div className="stack">
      <h1>Адміністрування</h1>
      <div className="tabs">
        <NavLink to="/admin" end>Учасники</NavLink>
        <NavLink to="/admin/roles">Ролі</NavLink>
        <NavLink to="/admin/invites">Запрошення</NavLink>
        <NavLink to="/admin/club">Клуб</NavLink>
      </div>
      <Outlet />
    </div>
  );
}
