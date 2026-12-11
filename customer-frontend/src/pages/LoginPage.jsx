import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/profile';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ identifier, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
      <div className="bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div>
          <p className="font-label text-label-sm text-primary uppercase tracking-wider">
            Welcome Back
          </p>
          <h1 className="font-headline text-headline-md text-on-surface mt-1">Sign In</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Access your Swastik Interior account with your email or phone number.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Email or Phone Number</span>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com or 98XXXXXXXX"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">Password</span>
              <Link to="/forgot-password" className="font-label text-label-sm text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <Button type="submit" disabled={submitting} className="w-full mt-2">
            {submitting ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <p className="font-body text-body-sm text-on-surface-variant text-center pt-2 border-t border-outline-variant">
          New to Swastik Interior?{' '}
          <Link to="/register" className="font-label text-label-md text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
