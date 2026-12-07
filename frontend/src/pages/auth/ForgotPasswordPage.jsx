import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MailCheck } from 'lucide-react';
import AuthShell from './AuthShell';
import { api, getApiError } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentInfo, setSentInfo] = useState(null);

  useEffect(() => {
    document.title = 'Reset password | NotionBD';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSentInfo(data);
    } catch (err) {
      setError(getApiError(err, 'Could not process request'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address and we will send you a password reset link via Nodemailer."
      footer={
        <p>
          Remembered your password?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4 hover:text-accent">
            Back to sign in
          </Link>
        </p>
      }
    >
      {sentInfo ? (
        <div className="rounded-lg border border-hairline bg-subtle p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
            <MailCheck aria-hidden="true" className="h-4 w-4 text-[var(--status-done-dot)]" />
            <span>Check your inbox</span>
          </div>
          <p className="text-[13px] text-ink-secondary">{sentInfo.message}</p>
          {sentInfo.emailPreviewUrl && (
            <a
              href={sentInfo.emailPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline"
            >
              Open Ethereal email preview
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      ) : (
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
            <label htmlFor="forgot-email" className="block text-[12px] font-medium text-ink-secondary mb-1.5">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-9 w-full rounded-[6px] border border-hairline bg-canvas px-3 text-[14px] text-ink placeholder:text-ink-muted transition-colors focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-9 w-full rounded-[6px] bg-accent px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? 'Sending reset link...' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
