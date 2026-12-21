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
      <div className="bg-surface rounded-2xl p-8 sm:p-10 flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="font-label text-[12px] font-semibold text-primary uppercase tracking-wider">
            Customer Account
          </p>
          <h1 className="font-headline text-[34px] sm:text-[36px] font-bold leading-tight text-on-surface">
            Create Account
          </h1>
          <p className="font-body text-[15px] leading-[1.45] text-on-surface-variant">
            Provide at least an email or phone number to register.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container font-body text-[14px]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="font-label text-[14px] font-semibold text-on-surface">Full Name</span>
            <input
              type="text"
              name="fullName"
              required
              value={form.fullName}
              onChange={handleChange}
              placeholder="Aarav Shrestha"
              className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-label text-[14px] font-semibold text-on-surface">
              Email Address
            </span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="aarav@example.com"
              className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-label text-[14px] font-semibold text-on-surface">
              Phone Number
            </span>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="9841000000"
              className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-label text-[14px] font-semibold text-on-surface">Password</span>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              className="px-4 py-3.5 bg-surface rounded-xl text-[15px] text-on-surface placeholder:text-[#8c8c8c]"
            />
          </label>

          <Button type="submit" disabled={submitting} className="w-full py-3.5 mt-1 text-[15px]">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="font-body text-[14px] text-on-surface-variant text-center pt-1">
          Already have an account?{' '}
          <Link to="/login" className="font-label text-[14px] font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
