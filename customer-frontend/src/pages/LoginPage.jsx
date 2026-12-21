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
      <div className="bg-surface rounded-2xl p-8 sm:p-10 flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="font-label text-[12px] font-semibold text-primary uppercase tracking-wider">
            Welcome Back
          </p>
          <h1 className="font-headline text-[34px] sm:text-[36px] font-bold leading-tight text-on-surface">
            Sign In
          </h1>
          <p className="font-body text-[15px] leading-[1.45] text-on-surface-variant">
            Access your Swastik Interior account with your email or phone number.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container font-body text-[14px]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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

          <label className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-[14px] font-semibold text-on-surface">
                Password
              </span>
              <Link
                to="/forgot-password"
                className="font-label text-[13px] font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
            />
          </label>

          <Button type="submit" disabled={submitting} className="w-full py-3.5 mt-1 text-[15px]">
            {submitting ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <p className="font-body text-[14px] text-on-surface-variant text-center pt-1">
          New to Swastik Interior?{' '}
          <Link to="/register" className="font-label text-[14px] font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
