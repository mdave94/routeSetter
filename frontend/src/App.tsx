import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/store/auth';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { HomePage } from '@/pages/HomePage';
import { WallNewPage } from '@/pages/WallNewPage';
import { WallDetailPage } from '@/pages/WallDetailPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { RouteEditorPage } from '@/components/RouteEditor/RouteEditor';
import { RouteViewPage } from '@/pages/RouteViewPage';
import { ToastViewport } from '@/components/ui';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const token = useAuth((s) => s.token);
  if (token) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            <RedirectIfAuthed>
              <LoginPage />
            </RedirectIfAuthed>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuthed>
              <RegisterPage />
            </RedirectIfAuthed>
          }
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/walls/new"
          element={
            <RequireAuth>
              <WallNewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/walls/:id"
          element={
            <RequireAuth>
              <WallDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/walls/:id/routes/new"
          element={
            <RequireAuth>
              <RouteEditorPage />
            </RequireAuth>
          }
        />
        <Route
          path="/walls/:id/routes/:routeId"
          element={
            <RequireAuth>
              <RouteViewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/walls/:id/routes/:routeId/edit"
          element={
            <RequireAuth>
              <RouteEditorPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastViewport />
    </>
  );
}
