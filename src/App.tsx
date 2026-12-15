import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { Layout } from './components/Layout';
import { RequireAdmin, RequireMember } from './components/Guards';
import { LoginPage } from './pages/Login';
import { InvitePage } from './pages/Invite';
import { AuthCallbackPage } from './pages/AuthCallback';
import { HomePage } from './pages/Home';
import { TeamPage } from './pages/Team';
import { MemberPage } from './pages/Member';
import { ProfilePage } from './pages/Profile';
import { AdminLayout } from './pages/admin/Admin';
import { AdminMembersPage } from './pages/admin/Members';
import { AdminRolesPage } from './pages/admin/Roles';
import { AdminInvitesPage } from './pages/admin/Invites';
import { AdminClubPage } from './pages/admin/Club';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route element={<RequireMember />}>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="members/:id" element={<MemberPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route element={<RequireAdmin />}>
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminMembersPage />} />
                  <Route path="roles" element={<AdminRolesPage />} />
                  <Route path="invites" element={<AdminInvitesPage />} />
                  <Route path="club" element={<AdminClubPage />} />
                </Route>
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
