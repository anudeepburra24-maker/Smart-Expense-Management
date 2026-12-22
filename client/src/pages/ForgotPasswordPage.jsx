import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export function ForgotPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const mode = initialToken ? 'reset' : 'request';

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setRequestSent(true);
      if (data.devResetToken) {
        setDevResetToken(data.devResetToken);
      }
      toast.info('Password reset instructions generated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast.success('Password reset successfully! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 dark:bg-[#0B1120]">
      <div className="mb-8">
        <Link to="/">
          <Logo size="lg" />
        </Link>
      </div>

      <div className="w-full max-w-md fintrack-card p-7 sm:p-8">
        {mode === 'request' ? (
          <>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Enter your account email and we&apos;ll send you a secure password reset token.
            </p>

            {requestSent ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>
                    If an account exists for <strong>{email}</strong>, a reset link valid for 1
                    hour has been generated.
                  </p>
                </div>

                {devResetToken && (
                  <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-900/50 dark:bg-brand-500/10">
                    <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                      Development Mode Reset Preview
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      No email server is configured locally. Click below to open the reset form with
                      your generated token.
                    </p>
                    <Button
                      size="sm"
                      className="mt-3 w-full"
                      onClick={() => {
                        setToken(devResetToken);
                        setSearchParams({ token: devResetToken });
                      }}
                    >
                      Proceed to Reset Password
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleRequest} className="mt-6 space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  icon={Mail}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400">
                    {error}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" loading={submitting}>
                  Send Reset Link
                </Button>
              </form>
            )}
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Choose a new password
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Use at least 8 characters with both letters and numbers.
            </p>

            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <Input
                label="Reset Token"
                icon={KeyRound}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                icon={Lock}
                placeholder="Min 8 chars, letters & numbers"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                icon={Lock}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                Reset Password
              </Button>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
