import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  fetchCustomOrders,
  fetchInstallations,
  fetchReturnRequests,
  reviewReturnRequest,
  scheduleInstallation,
  updateCustomProduction,
  updateInstallationStatus,
} from '../services/operationsService';

export function FulfillmentPage() {
  const queryClient = useQueryClient();
  const [instForm, setInstForm] = useState({
    orderId: '',
    scheduledDate: '',
    technicianName: '',
    technicianPhone: '',
  });
  const [feedback, setFeedback] = useState('');

  const { data: installations = [] } = useQuery({
    queryKey: ['admin-installations'],
    queryFn: fetchInstallations,
  });

  const { data: customOrders = [] } = useQuery({
    queryKey: ['admin-custom-orders'],
    queryFn: fetchCustomOrders,
  });

  const { data: returns = [] } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: fetchReturnRequests,
  });

  const instMutation = useMutation({
    mutationFn: scheduleInstallation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-installations'] });
      setInstForm({ orderId: '', scheduledDate: '', technicianName: '', technicianPhone: '' });
      setFeedback('Installation appointment scheduled.');
    },
  });

  const instStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateInstallationStatus(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-installations'] }),
  });

  const customStatusMutation = useMutation({
    mutationFn: ({ id, productionStatus }) =>
      updateCustomProduction(id, { productionStatus }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-custom-orders'] }),
  });

  const returnMutation = useMutation({
    mutationFn: ({ id, status }) => reviewReturnRequest(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-returns'] }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          Furniture Fulfillment
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Schedule installations, track made-to-order production, and review return requests.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {feedback}
        </div>
      )}

      {/* Installations */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
          Installation Scheduling
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            instMutation.mutate({
              orderId: Number(instForm.orderId),
              scheduledDate: new Date(instForm.scheduledDate).toISOString(),
              technicianName: instForm.technicianName || null,
              technicianPhone: instForm.technicianPhone || null,
            });
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <input
            type="number"
            required
            placeholder="Order ID *"
            value={instForm.orderId}
            onChange={(e) => setInstForm((f) => ({ ...f, orderId: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
          />
          <input
            type="datetime-local"
            required
            value={instForm.scheduledDate}
            onChange={(e) => setInstForm((f) => ({ ...f, scheduledDate: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <input
            type="text"
            placeholder="Technician Name"
            value={instForm.technicianName}
            onChange={(e) => setInstForm((f) => ({ ...f, technicianName: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <button
            type="submit"
            className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md"
          >
            Schedule
          </button>
        </form>

        <div className="flex flex-col gap-3">
          {installations.map((inst) => (
            <div key={inst.id} className="p-4 bg-surface rounded-lg flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-sm">
                <strong className="font-mono">{inst.order_number}</strong> •{' '}
                {new Date(inst.scheduled_date).toLocaleString()} • {inst.technician_name || 'TBD'}
              </span>
              <select
                value={inst.status}
                onChange={(e) =>
                  instStatusMutation.mutate({ id: inst.id, status: e.target.value })
                }
                className="px-2.5 py-1 bg-surface border border-outline-variant rounded text-body-sm"
              >
                {['scheduled', 'in_progress', 'completed', 'cancelled'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Custom / Made-to-Order Production */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
          Custom &amp; Made-to-Order Production ({customOrders.length})
        </h2>
        <div className="flex flex-col gap-3">
          {customOrders.map((c) => (
            <div key={c.id} className="p-4 bg-surface rounded-lg flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-title text-title-md">{c.title}</p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {c.customer_name} • {c.dimensions || 'Custom'} • {c.material || 'Solid Wood'}
                </p>
              </div>
              <select
                value={c.production_status}
                onChange={(e) =>
                  customStatusMutation.mutate({ id: c.id, productionStatus: e.target.value })
                }
                className="px-2.5 py-1 bg-surface border border-outline-variant rounded text-body-sm"
              >
                {[
                  'design_review',
                  'material_sourcing',
                  'in_production',
                  'finishing',
                  'quality_check',
                  'ready',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {customOrders.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">
              No custom furniture orders yet.
            </p>
          )}
        </div>
      </section>

      {/* Return Requests */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
          Return Requests ({returns.length})
        </h2>
        <div className="flex flex-col gap-3">
          {returns.map((r) => (
            <div key={r.id} className="p-4 bg-surface rounded-lg flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-mono-sm text-primary">
                  {r.order_number} — {r.customer_name}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">{r.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge variant="neutral">{r.status.toUpperCase()}</StatusBadge>
                {r.status === 'requested' && (
                  <>
                    <button
                      type="button"
                      onClick={() => returnMutation.mutate({ id: r.id, status: 'approved' })}
                      className="px-3 py-1 bg-success text-on-success rounded font-label text-label-sm"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => returnMutation.mutate({ id: r.id, status: 'rejected' })}
                      className="px-3 py-1 bg-error text-on-error rounded font-label text-label-sm"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {returns.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">
              No return requests submitted.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
