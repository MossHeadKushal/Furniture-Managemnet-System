import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/profile', { replace: true });
    } catch (err) {
      const apiDetails = err.response?.data?.details;
      if (Array.isArray(apiDetails) && apiDetails.length > 0) {
        setError(apiDetails.map((d) => d.message).join(', '));
      } else {
        setError(err.response?.data?.message || 'Registration failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
      <div className="bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div>
          <p className="font-label text-label-sm text-primary uppercase tracking-wider">
            Customer Account
          </p>
          <h1 className="font-headline text-headline-md text-on-surface mt-1">Create Account</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Provide at least an email or phone number to register.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Full Name</span>
            <input
              type="text"
              name="fullName"
              required
              value={form.fullName}
              onChange={handleChange}
              placeholder="Aarav Shrestha"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Email Address</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="aarav@example.com"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Phone Number</span>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="9841000000"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Password</span>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <Button type="submit" disabled={submitting} className="w-full mt-2">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="font-body text-body-sm text-on-surface-variant text-center pt-2 border-t border-outline-variant">
          Already have an account?{' '}
          <Link to="/login" className="font-label text-label-md text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
