import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { registerBusiness } from '../services/businessService';

export function BusinessRegisterPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    businessName: '',
    registrationNumber: '',
    panNumber: '',
    businessAddress: '',
    contactName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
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
      await registerBusiness(form);
      await refreshUser();
      navigate('/business/status', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit business registration');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-3xl mx-auto bg-surface-container-low border border-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <p className="font-label text-label-sm text-primary uppercase tracking-wider">
              B2B Wholesale Portal
            </p>
            <h1 className="font-headline text-headline-md text-on-surface mt-1">
              Business Registration
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Submit your business details for admin verification and wholesale access.
            </p>
          </div>
          <Link to="/business/status" className="font-label text-label-md text-primary hover:underline">
            Check Existing Status →
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Business Name</span>
            <input
              type="text"
              name="businessName"
              required
              value={form.businessName}
              onChange={handleChange}
              placeholder="Himalayan Hospitality Pvt. Ltd."
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Registration Number</span>
            <input
              type="text"
              name="registrationNumber"
              required
              value={form.registrationNumber}
              onChange={handleChange}
              placeholder="REG-2082-00412"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">PAN Number</span>
            <input
              type="text"
              name="panNumber"
              required
              value={form.panNumber}
              onChange={handleChange}
              placeholder="601234567"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Business Address</span>
            <input
              type="text"
              name="businessAddress"
              required
              value={form.businessAddress}
              onChange={handleChange}
              placeholder="Durbar Marg, Kathmandu"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Contact Name</span>
            <input
              type="text"
              name="contactName"
              required
              value={form.contactName}
              onChange={handleChange}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Business Phone</span>
            <input
              type="tel"
              name="phone"
              required
              value={form.phone}
              onChange={handleChange}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Business Email</span>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <div className="sm:col-span-2 pt-2">
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting Application...' : 'Submit Business Registration'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
