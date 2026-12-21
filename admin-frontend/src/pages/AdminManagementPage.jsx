import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  createStaffAccount,
  fetchAdminSettings,
  fetchAuditLogs,
  fetchRoles,
  fetchStaffAccounts,
  updateAdminSettings,
  updateStaffAccount,
} from '../services/reportsService';

export function AdminManagementPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('staff');
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'staff',
  });
  const [settingValues, setSettingValues] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: staff = [] } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: fetchStaffAccounts,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: fetchRoles,
  });

  const { data: auditData } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => fetchAuditLogs({ limit: 30 }),
    enabled: tab === 'audit',
  });

  const { data: settings = [] } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: fetchAdminSettings,
    enabled: tab === 'settings',
  });

  const createStaffMutation = useMutation({
    mutationFn: createStaffAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
      setStaffForm({ fullName: '', email: '', phone: '', password: '', role: 'staff' });
      setFeedback({ type: 'success', text: 'Staff account created.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to create staff' }),
  });

  const toggleStaffMutation = useMutation({
    mutationFn: ({ id, isActive }) => updateStaffAccount(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-staff'] }),
  });

  const settingsMutation = useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      setFeedback({ type: 'success', text: 'Settings saved.' });
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          Administration &amp; Security
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage staff accounts, role permissions, audit logs, and platform settings.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'staff', label: 'Staff & Roles' },
          { id: 'audit', label: 'Audit Log Viewer' },
          { id: 'settings', label: 'Admin Settings' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded font-label text-label-md ${
              tab === t.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div
          className={`p-3 rounded border border-outline-variant font-body text-body-sm ${
            feedback.type === 'success'
              ? 'bg-success-container text-on-success-container'
              : 'bg-error-container text-on-error-container'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'staff' && (
        <div className="flex flex-col gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createStaffMutation.mutate(staffForm);
            }}
            className="bg-surface-container-low border border-outline-variant rounded p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <input
              type="text"
              required
              placeholder="Full Name *"
              value={staffForm.fullName}
              onChange={(e) => setStaffForm((f) => ({ ...f, fullName: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <input
              type="email"
              required
              placeholder="Email *"
              value={staffForm.email}
              onChange={(e) => setStaffForm((f) => ({ ...f, email: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (min 8) *"
              value={staffForm.password}
              onChange={(e) => setStaffForm((f) => ({ ...f, password: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm((f) => ({ ...f, role: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md"
            >
              Create Staff Account
            </button>
          </form>

          <div className="flex flex-col gap-4">
            {staff.map((s) => (
              <div
                key={s.id}
                className="bg-surface-container-low rounded-xl p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-title text-title-md">
                    {s.fullName} ({s.role})
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">{s.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleStaffMutation.mutate({ id: s.id, isActive: !s.isActive })}
                >
                  <StatusBadge variant={s.isActive ? 'success' : 'error'}>
                    {s.isActive ? 'Active' : 'Disabled'}
                  </StatusBadge>
                </button>
              </div>
            ))}
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded p-6">
            <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
              Role Permissions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {roles.map((r) => (
                <div key={r.id} className="p-4 bg-surface border border-outline-variant rounded">
                  <p className="font-title text-title-md uppercase">{r.name}</p>
                  <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
                    {r.permissions.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="flex flex-col gap-4">
          {(auditData?.logs || []).map((log) => (
            <div
              key={log.id}
              className="bg-surface-container-low rounded-xl p-5 flex flex-wrap items-center justify-between gap-2 text-body-sm"
            >
              <div>
                <p className="font-mono text-primary">
                  {log.action} ({log.entity_type} #{log.entity_id || '—'})
                </p>
                <p className="text-on-surface-variant">
                  Actor: {log.actor_email || 'System'} ({log.actor_role || '—'})
                </p>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </div>
          ))}
          {(auditData?.logs || []).length === 0 && (
            <p className="p-6 text-body-sm text-on-surface-variant">No audit logs recorded yet.</p>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            settingsMutation.mutate(settingValues);
          }}
          className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 max-w-2xl"
        >
          {settings.map((s) => {
            const val =
              settingValues[s.key] !== undefined ? settingValues[s.key] : s.value;
            return (
              <label key={s.key} className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">{s.key}</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {s.description}
                </span>
                <input
                  type="text"
                  value={String(val)}
                  onChange={(e) =>
                    setSettingValues((prev) => ({
                      ...prev,
                      [s.key]: Number.isNaN(Number(e.target.value))
                        ? e.target.value
                        : Number(e.target.value),
                    }))
                  }
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
            );
          })}
          <button
            type="submit"
            className="w-fit px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md"
          >
            Save Settings
          </button>
        </form>
      )}
    </div>
  );
}
