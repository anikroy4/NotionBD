import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Send,
  Sun,
} from 'lucide-react';
import Topbar from '../../components/layout/Topbar';
import { api, getApiError } from '../../lib/api';
import { getSystemTheme } from '../../lib/theme';
import { logoutUser, updateProfile } from '../../store/slices/authSlice';
import { sendDailyDigest } from '../../store/slices/tasksSlice';
import { addToast, setTheme } from '../../store/slices/uiSlice';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((s) => s.auth.user);
  const theme = useSelector((s) => s.ui.theme);

  const [name, setName] = useState(user?.name || '');
  const [remindersEnabled, setRemindersEnabled] = useState(user?.emailRemindersEnabled ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingDigest, setSendingDigest] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [healthInfo, setHealthInfo] = useState(null);
  const [systemScheme, setSystemScheme] = useState(getSystemTheme());

  useEffect(() => {
    document.title = 'Settings | NotionBD';
    api
      .get('/health')
      .then(({ data }) => setHealthInfo(data))
      .catch(() => {});

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMedia = () => setSystemScheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', onMedia);
    return () => media.removeEventListener('change', onMedia);
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setRemindersEnabled(user.emailRemindersEnabled ?? true);
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || savingProfile) return;
    setSavingProfile(true);
    const res = await dispatch(
      updateProfile({
        name: name.trim(),
        emailRemindersEnabled: remindersEnabled,
      })
    );
    setSavingProfile(false);
    if (updateProfile.fulfilled.match(res)) {
      dispatch(addToast({ message: 'Workspace settings saved.' }));
    } else {
      dispatch(addToast({ message: res.payload || 'Failed to save settings', tone: 'error' }));
    }
  };

  const handleThemeSelect = (nextTheme) => {
    dispatch(setTheme(nextTheme));
    dispatch(updateProfile({ preferences: { theme: nextTheme } }));
  };

  const handleSendDigest = async () => {
    if (sendingDigest) return;
    setSendingDigest(true);
    const res = await dispatch(sendDailyDigest());
    setSendingDigest(false);
    if (sendDailyDigest.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: res.payload.message,
          tone: 'mail',
          actionLabel: res.payload.emailPreviewUrl ? 'Preview digest email' : null,
          actionUrl: res.payload.emailPreviewUrl || null,
        })
      );
    } else {
      dispatch(addToast({ message: res.payload || 'Failed to send digest', tone: 'error' }));
    }
  };

  const handleResendVerification = async () => {
    if (resendingVerify) return;
    setResendingVerify(true);
    try {
      const { data } = await api.post('/auth/resend-verification');
      dispatch(
        addToast({
          message: data.message,
          tone: 'mail',
          actionLabel: data.emailPreviewUrl ? 'Preview verification email' : null,
          actionUrl: data.emailPreviewUrl || null,
        })
      );
    } catch (err) {
      dispatch(addToast({ message: getApiError(err), tone: 'error' }));
    } finally {
      setResendingVerify(false);
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Topbar icon="⚙️" title="Settings" />

      <main id="workspace-main" className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[740px] px-5 sm:px-12 py-10 space-y-10">
          <div>
            <h1 tabIndex={-1} className="text-[28px] font-bold tracking-[-0.025em] text-ink">
              Workspace Settings
            </h1>
            <p className="mt-1 text-[13.5px] text-ink-secondary">
              Manage your profile, appearance preference, and Nodemailer email notifications.
            </p>
          </div>

          {/* Account & Profile */}
          <section aria-labelledby="settings-account-heading" className="space-y-4">
            <h2
              id="settings-account-heading"
              className="text-[12px] font-semibold uppercase tracking-[0.05em] text-ink-muted border-b border-hairline pb-2"
            >
              Account
            </h2>

            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-[440px]">
              <div>
                <label htmlFor="settings-name" className="block text-[12.5px] font-medium text-ink-secondary mb-1.5">
                  Display name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink focus:border-accent"
                />
              </div>

              <div>
                <span className="block text-[12.5px] font-medium text-ink-secondary mb-1">
                  Email address
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] text-ink">{user?.email}</span>
                  {user?.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-[4px] pill-status-done px-2 py-0.5 text-[11.5px] font-medium">
                      <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resendingVerify}
                      className="rounded-[4px] border border-hairline bg-subtle px-2 py-0.5 text-[11.5px] font-medium text-accent hover:bg-hover"
                    >
                      {resendingVerify ? 'Sending...' : 'Send verification email'}
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remindersEnabled}
                  onChange={(e) => setRemindersEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-blue)]"
                />
                <span className="text-[13.5px] text-ink">
                  Enable task reminders &amp; daily focus digest emails
                </span>
              </label>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex h-8 items-center rounded-[6px] bg-accent px-3.5 text-[13px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </section>

          {/* Appearance (3-state System / Light / Dark following Modern Web Guidance) */}
          <section aria-labelledby="settings-appearance-heading" className="space-y-4">
            <h2
              id="settings-appearance-heading"
              className="text-[12px] font-semibold uppercase tracking-[0.05em] text-ink-muted border-b border-hairline pb-2"
            >
              Appearance
            </h2>
            <p className="text-[13.5px] text-ink-secondary">
              Choose how NotionBD looks on this device. System follows your operating system automatically.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-[540px]">
              {[
                {
                  id: 'system',
                  label: 'System',
                  sub: `Currently ${systemScheme}`,
                  icon: Monitor,
                },
                {
                  id: 'light',
                  label: 'Light',
                  sub: 'Crisp alabaster white',
                  icon: Sun,
                },
                {
                  id: 'dark',
                  label: 'Dark',
                  sub: 'Deep midnight obsidian',
                  icon: Moon,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleThemeSelect(opt.id)}
                    className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft/50 text-ink'
                        : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4 mb-0.5" strokeWidth={1.75} />
                    <span className="text-[13.5px] font-medium text-ink">{opt.label}</span>
                    <span className="text-[11.5px] text-ink-muted">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Nodemailer & Backend Diagnostics */}
          <section aria-labelledby="settings-mail-heading" className="space-y-4">
            <h2
              id="settings-mail-heading"
              className="text-[12px] font-semibold uppercase tracking-[0.05em] text-ink-muted border-b border-hairline pb-2"
            >
              Email &amp; System Status
            </h2>

            <div className="rounded-lg border border-hairline bg-subtle p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 text-accent shrink-0" />
                  <div>
                    <p className="text-[13.5px] font-medium text-ink">Nodemailer Daily Digest</p>
                    <p className="text-[12.5px] text-ink-secondary">
                      Send a formatted summary of your overdue, today, and upcoming tasks right now.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSendDigest}
                  disabled={sendingDigest}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-hairline bg-canvas px-3 text-[12.5px] font-medium text-ink hover:bg-hover disabled:opacity-50"
                >
                  <Send aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                  {sendingDigest ? 'Sending...' : 'Send digest now'}
                </button>
              </div>

              {healthInfo && (
                <div className="flex flex-wrap gap-3 border-t border-hairline pt-3 text-[12px] text-ink-muted font-mono">
                  <span>DB: {healthInfo.database?.mode || 'connected'}</span>
                  <span>·</span>
                  <span>
                    Mail: {healthInfo.mail?.configuredSmtp ? 'Custom SMTP (.env)' : 'Ethereal Dev Preview'}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Sign Out */}
          <section aria-labelledby="settings-session-heading" className="space-y-3">
            <h2
              id="settings-session-heading"
              className="text-[12px] font-semibold uppercase tracking-[0.05em] text-ink-muted border-b border-hairline pb-2"
            >
              Session
            </h2>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--danger-ink)]/30 bg-danger-soft px-3.5 text-[13px] font-medium text-danger hover:opacity-90"
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              Sign out
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
