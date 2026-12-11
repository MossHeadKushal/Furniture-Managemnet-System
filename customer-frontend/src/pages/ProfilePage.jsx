import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { fetchUserProfile, updateUserProfile } from '../services/authService';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    preferredContact: 'phone',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUserProfile()
      .then((data) => {
        setProfile({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          preferredContact: data.preferredContact || 'phone',
        });
      })
      .catch(() => setError('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await updateUserProfile(profile);
      await refreshUser();
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await updateUserProfile(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setMessage('Password updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 font-body text-body-md text-on-surface-variant">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">My Account &amp; Profile</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your personal details, password, and B2B wholesale status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge variant="neutral">Role: {user?.role}</StatusBadge>
          {user?.businessStatus ? (
            <Link to="/business/status">
              <StatusBadge
                variant={
                  user.businessStatus === 'approved'
                    ? 'success'
                    : user.businessStatus === 'rejected'
                      ? 'error'
                      : 'warning'
                }
              >
                Business: {user.businessStatus}
              </StatusBadge>
            </Link>
          ) : (
            <Link
              to="/business/register"
              className="px-3.5 py-2 bg-surface-container-low border border-primary text-primary rounded font-label text-label-md hover:bg-primary-container"
            >
              Register Business (B2B)
            </Link>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSave}
          className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
            Profile Information
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Full Name</span>
            <input
              type="text"
              required
              value={profile.fullName}
              onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Email</span>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Phone</span>
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Preferred Contact</span>
            <select
              value={profile.preferredContact}
              onChange={(e) => setProfile((p) => ({ ...p, preferredContact: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="phone">Phone</option>
              <option value="email">Email</option>
            </select>
          </label>

          <Button type="submit" disabled={saving} className="mt-2">
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
        </form>

        {/* Password Change Form */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
            Change Password
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Current Password</span>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">New Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 8 characters"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <Button type="submit" variant="secondary" disabled={saving} className="mt-2">
            {saving ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
