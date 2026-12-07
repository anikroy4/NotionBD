import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import AuthShell from './AuthShell';
import { clearAuthError, loginUser } from '../../store/slices/authSlice';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    document.title = 'Sign in | NotionBD';
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(result)) {
      navigate('/workspace/today', { replace: true });
    }
  };

  const handleDemoLogin = async () => {
    const result = await dispatch(
      loginUser({ email: 'demo@notionbd.app', password: 'password123' })
    );
    if (loginUser.fulfilled.match(result)) {
      navigate('/workspace/today', { replace: true });
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to a calmer, faster task workspace built for daily flow."
      footer={
        <p>
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent hover:underline">
            Create your free workspace
          </Link>
        </p>
      }
    >
      {/* Instant 1-Click Demo Access */}
      <button
        type="button"
        disabled={loading}
        onClick={handleDemoLogin}
        className="mb-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent-soft px-4 text-[13.5px] font-semibold text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-60"
      >
        <Sparkles aria-hidden="true" className="h-4 w-4" />
        <span>Try Demo Workspace (1-Click)</span>
      </button>

      <div className="relative mb-5 flex items-center">
        <div className="flex-1 border-t border-hairline" />
        <span className="px-3 text-[11.5px] uppercase tracking-wider text-ink-muted">or email</span>
        <div className="flex-1 border-t border-hairline" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--danger-ink)]/25 bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-[12px] font-semibold text-ink-secondary mb-1.5">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="demo@notionbd.app"
            className="h-9.5 w-full rounded-lg border border-hairline bg-subtle px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:bg-canvas"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="text-[12px] font-semibold text-ink-secondary">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-[12px] text-ink-muted hover:text-accent transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="h-9.5 w-full rounded-lg border border-hairline bg-subtle px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:bg-canvas"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          <span>{loading ? 'Signing in…' : 'Sign in'}</span>
          {!loading && <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />}
        </button>
      </form>
    </AuthShell>
  );
}
