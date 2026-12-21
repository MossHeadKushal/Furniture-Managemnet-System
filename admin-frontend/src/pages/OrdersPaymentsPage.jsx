import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  assignDelivery,
  confirmPayment,
  createPayment,
  fetchAdminOrders,
  fetchDeliveries,
  fetchPayments,
  refundPayment,
  updateDeliveryStatus,
} from '../services/operationsService';
import { formatNPR } from '../utils/formatCurrency';

export function OrdersPaymentsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('orders');
  const [driverInputs, setDriverInputs] = useState({});
  const [manualPayForm, setManualPayForm] = useState({
    orderId: '',
    paymentMethod: 'cash',
    provider: 'cod',
    amount: '',
    paymentReference: '',
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => fetchAdminOrders('all'),
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => fetchPayments(),
  });

  const { data: deliveries = [] } = useQuery({
    queryKey: ['admin-deliveries'],
    queryFn: fetchDeliveries,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
    queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] });
  };

  const assignDelivMutation = useMutation({
    mutationFn: assignDelivery,
    onSuccess: () => {
      invalidateAll();
      setFeedback({ type: 'success', text: 'Delivery assigned.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: err.response?.data?.message || 'Error' }),
  });

  const delivStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateDeliveryStatus(id, { status }),
    onSuccess: () => {
      invalidateAll();
      setFeedback({ type: 'success', text: 'Delivery status updated.' });
    },
  });

  const confirmPayMutation = useMutation({
    mutationFn: ({ id, status, paymentReference }) =>
      confirmPayment(id, { status, paymentReference }),
    onSuccess: () => {
      invalidateAll();
      setFeedback({ type: 'success', text: 'Payment status updated.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update payment' }),
  });

  const recordAndConfirmMutation = useMutation({
    mutationFn: async ({ order, method, provider, amount }) => {
      const payment = await createPayment({
        orderId: order.id,
        paymentMethod: method,
        provider,
        amount,
        paymentReference: `${provider.toUpperCase()}-${order.orderNumber}`,
      });
      return confirmPayment(payment.id, {
        status: 'successful',
        notes: 'Verified by administrator',
      });
    },
    onSuccess: () => {
      invalidateAll();
      setFeedback({ type: 'success', text: 'Payment recorded and verified.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Verification failed' }),
  });

  const createPayMutation = useMutation({
    mutationFn: createPayment,
    onSuccess: () => {
      invalidateAll();
      setManualPayForm({
        orderId: '',
        paymentMethod: 'cash',
        provider: 'cod',
        amount: '',
        paymentReference: '',
      });
      setFeedback({ type: 'success', text: 'Pending payment recorded. Confirm it below.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to record payment' }),
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, amount, reason }) => refundPayment(id, { amount, reason }),
    onSuccess: () => {
      invalidateAll();
      setFeedback({ type: 'success', text: 'Refund processed.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Refund failed' }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          Orders, Payments &amp; Deliveries
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage customer &amp; B2B orders, verify COD/eSewa/Khalti/bank payments, process refunds,
          and dispatch deliveries.
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { id: 'orders', label: `Orders (${orders.length})` },
          { id: 'deliveries', label: `Deliveries (${deliveries.length})` },
          { id: 'payments', label: `Payments (${payments.length})` },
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

      {tab === 'orders' && (
        <div className="flex flex-col gap-4">
          {orders.map((o) => {
            const pendingPayment = payments.find(
              (p) => p.orderId === o.id && p.status === 'pending'
            );
            return (
              <div
                key={o.id}
                className="bg-surface-container-low rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono text-mono-md text-primary">
                    {o.orderNumber} ({o.orderType.toUpperCase()})
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {o.customerName} • {o.shippingStreetAddress}, {o.shippingCity} •{' '}
                    <span className="font-mono">{formatNPR(o.totalAmount)}</span> • Method:{' '}
                    <span className="font-mono uppercase">{o.paymentMethod}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <StatusBadge variant="neutral">Order: {o.orderStatus}</StatusBadge>
                    <StatusBadge
                      variant={
                        o.paymentStatus === 'paid'
                          ? 'success'
                          : o.paymentStatus === 'failed'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      Payment: {o.paymentStatus}
                    </StatusBadge>
                    <StatusBadge variant="neutral">Delivery: {o.deliveryStatus}</StatusBadge>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {o.paymentStatus !== 'paid' && o.paymentStatus !== 'refunded' && (
                    <button
                      type="button"
                      disabled={
                        confirmPayMutation.isPending || recordAndConfirmMutation.isPending
                      }
                      onClick={() => {
                        if (pendingPayment) {
                          confirmPayMutation.mutate({
                            id: pendingPayment.id,
                            status: 'successful',
                          });
                        } else {
                          const method =
                            o.paymentMethod === 'cod' ? 'cash' : o.paymentMethod;
                          const provider = o.paymentMethod === 'cod' ? 'cod' : o.paymentMethod;
                          recordAndConfirmMutation.mutate({
                            order: o,
                            method,
                            provider,
                            amount: o.totalAmount,
                          });
                        }
                      }}
                      className="px-3.5 py-1.5 bg-success text-on-success rounded font-label text-label-sm hover:opacity-90"
                    >
                      {o.paymentMethod === 'cod' ? 'Verify COD Collected' : 'Verify Payment'}
                    </button>
                  )}

                  {!o.deliveryId && (
                    <>
                      <input
                        type="text"
                        placeholder="Driver Name"
                        value={driverInputs[o.id] || ''}
                        onChange={(e) =>
                          setDriverInputs((prev) => ({ ...prev, [o.id]: e.target.value }))
                        }
                        className="px-3 py-1.5 bg-surface border border-outline-variant rounded text-body-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          assignDelivMutation.mutate({
                            orderId: o.id,
                            driverName: driverInputs[o.id] || 'Swastik Fleet',
                          })
                        }
                        className="px-3.5 py-1.5 bg-primary text-on-primary rounded font-label text-label-sm"
                      >
                        Assign Delivery
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'deliveries' && (
        <div className="flex flex-col gap-4">
          {deliveries.map((d) => (
            <div
              key={d.id}
              className="bg-surface-container-low rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono text-mono-md text-primary">
                  {d.orderNumber} — {d.driverName || 'Unassigned'}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {d.deliveryAddress} • Recipient: {d.recipientName} ({d.recipientPhone})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge variant={d.status === 'delivered' ? 'success' : 'warning'}>
                  {d.status.toUpperCase()}
                </StatusBadge>
                <select
                  value={d.status}
                  onChange={(e) =>
                    delivStatusMutation.mutate({ id: d.id, status: e.target.value })
                  }
                  className="px-3 py-1.5 bg-surface border border-outline-variant rounded text-body-sm"
                >
                  {[
                    'pending',
                    'assigned',
                    'dispatched',
                    'in_transit',
                    'delivered',
                    'failed',
                    'returned',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
          {deliveries.length === 0 && (
            <p className="p-6 font-body text-body-sm text-on-surface-variant">
              No deliveries assigned yet.
            </p>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="flex flex-col gap-6">
          {/* Record Manual / Partial Payment */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createPayMutation.mutate({
                orderId: Number(manualPayForm.orderId),
                paymentMethod: manualPayForm.paymentMethod,
                provider: manualPayForm.provider,
                amount: Number(manualPayForm.amount),
                paymentReference: manualPayForm.paymentReference.trim() || null,
              });
            }}
            className="bg-surface-container-low border border-outline-variant rounded p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Order *</span>
              <select
                required
                value={manualPayForm.orderId}
                onChange={(e) => setManualPayForm((f) => ({ ...f, orderId: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="">Select order...</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} ({formatNPR(o.totalAmount)})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Method / Gateway</span>
              <select
                value={manualPayForm.provider}
                onChange={(e) => {
                  const prov = e.target.value;
                  const method =
                    prov === 'cod'
                      ? 'cash'
                      : prov === 'bank_transfer'
                        ? 'bank_transfer'
                        : 'digital_payment';
                  setManualPayForm((f) => ({ ...f, provider: prov, paymentMethod: method }));
                }}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="cod">Cash on Delivery (COD)</option>
                <option value="esewa">eSewa</option>
                <option value="khalti">Khalti</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Amount (NPR) *</span>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={manualPayForm.amount}
                onChange={(e) => setManualPayForm((f) => ({ ...f, amount: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Reference</span>
              <input
                type="text"
                placeholder="Txn / Receipt #"
                value={manualPayForm.paymentReference}
                onChange={(e) =>
                  setManualPayForm((f) => ({ ...f, paymentReference: e.target.value }))
                }
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <button
              type="submit"
              className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md"
            >
              Record Payment
            </button>
          </form>

          <div className="flex flex-col gap-4">
            {payments.map((p) => (
              <div
                key={p.id}
                className="bg-surface-container-low rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono text-mono-md text-primary">
                    {p.orderNumber} — {formatNPR(p.amount)} ({p.paymentMethod})
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Provider: {p.provider || 'manual'} • Ref: {p.paymentReference || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    variant={
                      p.status === 'successful'
                        ? 'success'
                        : p.status === 'failed'
                          ? 'error'
                          : 'warning'
                    }
                  >
                    {p.status.toUpperCase()}
                  </StatusBadge>
                  {p.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          confirmPayMutation.mutate({ id: p.id, status: 'successful' })
                        }
                        className="px-3 py-1.5 bg-success text-on-success rounded font-label text-label-sm"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmPayMutation.mutate({ id: p.id, status: 'failed' })}
                        className="px-3 py-1.5 bg-error text-on-error rounded font-label text-label-sm"
                      >
                        Fail
                      </button>
                    </>
                  )}
                  {p.status === 'successful' && (
                    <button
                      type="button"
                      onClick={() =>
                        refundMutation.mutate({
                          id: p.id,
                          amount: p.amount,
                          reason: 'Admin issued full refund',
                        })
                      }
                      className="px-3 py-1.5 border border-error text-error rounded font-label text-label-sm"
                    >
                      Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
            {payments.length === 0 && (
              <p className="p-6 font-body text-body-sm text-on-surface-variant">
                No payment records yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
