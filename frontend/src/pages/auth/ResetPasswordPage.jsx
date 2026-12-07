import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthShell from './AuthShell';
import { api, getApiError, TOKEN_STORAGE_KEY } from '../../lib/api';
import { setUser } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Choose new password | NotionBD';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      } catch {
        // ignore
      }
      dispatch(setUser(data.user));
      dispatch(addToast({ message: 'Password updated successfully.' }));
      navigate('/workspace/today', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Could not reset password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter a new password for your NotionBD account."
      footer={
        <Link to="/login" className="font-medium text-ink underline underline-offset-4 hover:text-accent">
          Return to sign in
        </Link>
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
          <label htmlFor="new-pwd" className="block text-[12px] font-medium text-ink-secondary mb-1.5">
            New password
          </label>
          <input
            id="new-pwd"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="confirm-pwd" className="block text-[12px] font-medium text-ink-secondary mb-1.5">
            Confirm new password
          </label>
          <input
            id="confirm-pwd"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password"
            className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-accent"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="h-9 w-full rounded-[6px] bg-accent px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {submitting ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </AuthShell>
  );
}
