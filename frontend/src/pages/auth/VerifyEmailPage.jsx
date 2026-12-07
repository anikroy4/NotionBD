import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import AuthShell from './AuthShell';
import { api, getApiError } from '../../lib/api';
import { setUser } from '../../store/slices/authSlice';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const [state, setState] = useState({ status: 'loading', message: 'Verifying your email...' });

  useEffect(() => {
    document.title = 'Verify email | NotionBD';
    let mounted = true;

    api
      .post('/auth/verify-email', { token })
      .then(({ data }) => {
        if (!mounted) return;
        if (data.user) dispatch(setUser(data.user));
        setState({ status: 'success', message: data.message || 'Email verified successfully.' });
      })
      .catch((err) => {
        if (!mounted) return;
        setState({
          status: 'error',
          message: getApiError(err, 'Verification link is invalid or expired.'),
        });
      });

    return () => {
      mounted = false;
    };
  }, [token, dispatch]);

  return (
    <AuthShell title="Email verification">
      <div className="rounded-lg border border-hairline bg-subtle p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          {state.status === 'success' && (
            <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-[var(--status-done-dot)] shrink-0 mt-0.5" />
          )}
          {state.status === 'error' && (
            <AlertCircle aria-hidden="true" className="h-5 w-5 text-danger shrink-0 mt-0.5" />
          )}
          <p className="text-[14px] text-ink">{state.message}</p>
        </div>

        <Link
          to="/workspace/today"
          className="inline-flex h-9 items-center justify-center rounded-[6px] bg-accent px-4 text-[13.5px] font-medium text-white no-underline hover:bg-accent-hover"
        >
          Go to workspace
        </Link>
      </div>
    </AuthShell>
  );
}
