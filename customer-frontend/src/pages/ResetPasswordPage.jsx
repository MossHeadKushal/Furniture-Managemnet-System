import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { apiClient } from '../services/apiClient';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Missing reset token. Please request a new password reset link.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/auth/reset-password', { token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
      <div className="bg-surface rounded-2xl p-8 sm:p-10 flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="font-label text-[12px] font-semibold text-primary uppercase tracking-wider">
            Account Recovery
          </p>
          <h1 className="font-headline text-[34px] sm:text-[36px] font-bold leading-tight text-on-surface">
            Set New Password
          </h1>
          <p className="font-body text-[15px] leading-[1.45] text-on-surface-variant">
            Choose a strong password of at least 8 characters.
          </p>
        </div>

        {done ? (
          <div className="p-4 rounded-xl bg-success-container text-on-success-container font-body text-[14px] flex flex-col gap-2">
            <p className="font-label text-label-md">Password Updated</p>
            <p className="text-[14px]">Your password has been reset. You can now sign in with your new password.</p>
            <Link to="/login" className="font-label text-[14px] font-semibold text-primary underline w-fit">
              Go to Sign In →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-error-container text-on-error-container font-body text-[14px]">
                {error}
              </div>
            )}
            <label className="flex flex-col gap-2">
              <span className="font-label text-[14px] font-semibold text-on-surface">New Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-label text-[14px] font-semibold text-on-surface">Confirm Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
              />
            </label>
            <Button type="submit" disabled={submitting} className="w-full py-3.5 mt-1 text-[15px]">
              {submitting ? 'Updating...' : 'Reset Password'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
