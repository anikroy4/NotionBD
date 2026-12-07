import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { fetchCurrentUser } from './store/slices/authSlice';
import { syncThemeFromStorage } from './store/slices/uiSlice';
import { subscribeThemeStorage } from './lib/theme';
import { NotionLogoMark } from './pages/auth/AuthShell';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';

import WorkspaceLayout from './components/layout/WorkspaceLayout';
import TasksWorkspacePage from './pages/workspace/TasksWorkspacePage';
import TrashPage from './pages/workspace/TrashPage';
import SettingsPage from './pages/workspace/SettingsPage';

function BootScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-ink">
      <NotionLogoMark size={34} />
      <p className="text-[13px] text-ink-muted">Loading workspace...</p>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const status = useSelector((s) => s.auth.status);
  if (status === 'idle' || status === 'checking') return <BootScreen />;
  if (status !== 'authenticated') return <Navigate to="/login" replace />;
  return children;
}

function GuestOnlyRoute({ children }) {
  const status = useSelector((s) => s.auth.status);
  if (status === 'idle' || status === 'checking') return <BootScreen />;
  if (status === 'authenticated') return <Navigate to="/workspace/today" replace />;
  return children;
}

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCurrentUser());
    return subscribeThemeStorage((next) => dispatch(syncThemeFromStorage(next)));
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Auth Routes */}
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <LoginPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <RegisterPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestOnlyRoute>
              <ForgotPasswordPage />
            </GuestOnlyRoute>
          }
        />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

        {/* Protected Notion Workspace Routes */}
        <Route
          path="/workspace"
          element={
            <ProtectedRoute>
              <WorkspaceLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/workspace/today" replace />} />
          <Route path="inbox" element={<TasksWorkspacePage smartView="inbox" />} />
          <Route path="today" element={<TasksWorkspacePage smartView="today" />} />
          <Route path="upcoming" element={<TasksWorkspacePage smartView="upcoming" />} />
          <Route path="all" element={<TasksWorkspacePage smartView="all" />} />
          <Route path="favorites" element={<TasksWorkspacePage smartView="favorites" />} />
          <Route path="page/:pageId" element={<TasksWorkspacePage />} />
          <Route path="trash" element={<TrashPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/workspace/today" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
