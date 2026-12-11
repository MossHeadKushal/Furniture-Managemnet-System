import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
      <div className="bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div>
          <p className="font-label text-label-sm text-primary uppercase tracking-wider">
            Account Recovery
          </p>
          <h1 className="font-headline text-headline-md text-on-surface mt-1">
            Forgot Password
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Enter your registered email address or phone number to request a password reset.
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded bg-warning-container text-on-warning-container border border-outline-variant font-body text-body-sm flex flex-col gap-2">
            <p className="font-label text-label-md">Email / SMS Provider Not Configured</p>
            <p>
              Password reset delivery is currently unavailable because no email or SMS provider is
              configured in this environment. Please contact Swastik Interior support for manual
              assistance.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Email or Phone Number
              </span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@example.com or 98XXXXXXXX"
                className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>

            <Button type="submit" className="w-full">
              Request Reset Instructions
            </Button>
          </form>
        )}

        <p className="font-body text-body-sm text-on-surface-variant text-center pt-2 border-t border-outline-variant">
          Remembered your password?{' '}
          <Link to="/login" className="font-label text-label-md text-primary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
