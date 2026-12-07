import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import AuthShell from './AuthShell';
import { clearAuthError, registerUser } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    document.title = 'Create account | NotionBD';
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(registerUser({ name, email, password }));
    if (registerUser.fulfilled.match(result)) {
      const previewUrl = result.payload.emailPreviewUrl;
      dispatch(
        addToast({
          message: 'Workspace ready! Welcome verification email sent.',
          tone: 'mail',
          actionLabel: previewUrl ? 'Preview email' : null,
          actionUrl: previewUrl || null,
        })
      );
      navigate('/workspace/today', { replace: true });
    }
  };

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="A calm, minimal Notion-style home for your tasks, checklists, and daily focus."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4 hover:text-accent">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-[var(--danger-ink)]/25 bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="block text-[12px] font-medium text-ink-secondary mb-1.5">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rahman"
            className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-[12px] font-medium text-ink-secondary mb-1.5">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-[12px] font-medium text-ink-secondary mb-1">
            Password
          </label>
          <p id="reg-password-hint" className="text-[11.5px] text-ink-muted mb-1.5">
            Minimum 6 characters.
          </p>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            aria-describedby="reg-password-hint"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] bg-accent px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          <span>{loading ? 'Setting up workspace...' : 'Create workspace'}</span>
          {!loading && <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />}
        </button>
      </form>
    </AuthShell>
  );
}
