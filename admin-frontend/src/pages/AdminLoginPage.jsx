import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

export function AdminLoginPage() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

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
      setError(err.response?.data?.message || err.message || 'Admin login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center gap-3 pb-4 border-b border-outline-variant">
          <span className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-headline text-headline-sm text-on-surface">
              Swastik Interior Admin
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              Authorized Operations Portal
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Admin Email or Phone</span>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@swastikinterior.com"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-6 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-charcoal-black transition-colors duration-state-change mt-2"
          >
            {submitting ? 'Verifying...' : 'Sign In to Admin Portal'}
          </button>
        </form>
      </div>
    </div>
  );
}
