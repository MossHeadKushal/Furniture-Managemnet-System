import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { apiClient } from '../services/apiClient';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiClient.post('/auth/forgot-password', { identifier });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit reset request right now.');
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
            Forgot Password
          </h1>
          <p className="font-body text-[15px] leading-[1.45] text-on-surface-variant">
            Enter your registered email address or phone number to request a password reset.
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-success-container text-on-success-container font-body text-[14px] flex flex-col gap-2">
            <p className="font-label text-label-md">Reset Request Recorded</p>
            <p className="text-[14px]">
              If an account matches <span className="font-semibold">{identifier}</span>, a password
              reset request has been logged. Please check with our support team or try again later.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-error-container text-on-error-container font-body text-[14px]">
                {error}
              </div>
            )}
            <label className="flex flex-col gap-2">
              <span className="font-label text-[14px] font-semibold text-on-surface">
                Email or Phone Number
              </span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@example.com or 98XXXXXXXX"
                className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
              />
            </label>

            <Button type="submit" disabled={submitting} className="w-full py-3.5 mt-1 text-[15px]">
              {submitting ? 'Submitting...' : 'Request Reset Instructions'}
            </Button>
          </form>
        )}

        <p className="font-body text-[14px] text-on-surface-variant text-center pt-1">
          Remembered your password?{' '}
          <Link to="/login" className="font-label text-[14px] font-semibold text-primary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
