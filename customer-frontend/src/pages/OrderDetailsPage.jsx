import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import {
  fetchOrderDetails,
  registerOrderWarranty,
  submitReturnRequest,
} from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

const TRACKING_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function OrderDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [returnReason, setReturnReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrderDetails(id),
  });

  const warrantyMutation = useMutation({
    mutationFn: registerOrderWarranty,
    onSuccess: (w) => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      setFeedback(`Warranty registered: ${w.serial_number}`);
    },
  });

  const returnMutation = useMutation({
    mutationFn: submitReturnRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      setReturnReason('');
      setFeedback('Return request submitted.');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 font-body text-body-md text-on-surface-variant">
        Loading order details...
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 font-body text-body-md text-error">
        Order not found.
      </div>
    );
  }

  const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus);
  const warrantiesByItem = new Map(
    (order.warranties || []).map((w) => [w.order_item_id, w])
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary w-fit"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My Orders</span>
      </Link>

      {feedback && (
        <div className="p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {feedback}
        </div>
      )}

      <div className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-mono-sm text-on-surface-variant">Order Number</p>
          <h1 className="font-headline text-headline-md text-on-surface">{order.orderNumber}</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge variant={order.orderStatus === 'delivered' ? 'success' : 'warning'}>
            Order: {order.orderStatus.toUpperCase()}
          </StatusBadge>
          <StatusBadge variant={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
            Payment: {order.paymentStatus.toUpperCase()}
          </StatusBadge>
        </div>
      </div>

      {/* Order Tracking */}
      {order.orderStatus !== 'cancelled' && (
        <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-surface">Order &amp; Delivery Tracking</h2>
            {order.delivery && (
              <span className="font-mono text-mono-sm text-primary">
                Delivery: {order.delivery.status.toUpperCase()}
                {order.delivery.driver_name ? ` • Driver: ${order.delivery.driver_name}` : ''}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TRACKING_STEPS.map((step, idx) => {
              const isCompleted = currentStepIdx >= idx;
              return (
                <div
                  key={step}
                  className={`p-3 rounded border ${
                    isCompleted
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-surface border-outline-variant text-on-surface-variant'
                  }`}
                >
                  <p className="font-label text-label-sm capitalize">
                    {idx + 1}. {step}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Items, Warranty & Shipping */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Order Items &amp; Warranty
          </h2>
          <div className="divide-y divide-outline-variant">
            {order.items.map((item) => {
              const warranty = warrantiesByItem.get(item.id);
              return (
                <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-title text-title-md text-on-surface">{item.productName}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.variantName} • SKU: <span className="font-mono">{item.sku}</span> • Qty:{' '}
                      {item.quantity}
                    </p>
                    {warranty ? (
                      <p className="font-mono text-mono-sm text-success mt-1">
                        Warranty: {warranty.serial_number} (Expires {warranty.expires_at})
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          warrantyMutation.mutate({ orderId: order.id, orderItemId: item.id })
                        }
                        className="mt-1 font-label text-label-sm text-primary hover:underline"
                      >
                        Register 10-Year Warranty
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums">
                    {formatNPR(item.lineTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 h-fit">
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Summary &amp; Delivery
          </h2>
          <div className="font-body text-body-sm text-on-surface-variant">
            <p className="font-title text-title-md text-on-surface">
              {order.shippingAddress.recipientName}
            </p>
            <p>
              {order.shippingAddress.streetAddress}, {order.shippingAddress.city}
            </p>
            <p className="font-mono text-mono-sm">{order.shippingAddress.phone}</p>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-outline-variant font-body text-body-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="font-mono">{formatNPR(order.subtotalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Delivery</span>
              <span className="font-mono">{formatNPR(order.deliveryCharge)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant font-title text-title-md text-on-surface">
              <span>Total</span>
              <span className="font-mono">{formatNPR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Installations & Return Request */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3">
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Installation Appointments
          </h2>
          {(order.installations || []).length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              No installation appointments scheduled yet.
            </p>
          ) : (
            order.installations.map((inst) => (
              <div key={inst.id} className="font-body text-body-sm">
                <p className="font-title text-title-md">
                  {new Date(inst.scheduled_date).toLocaleString()}
                </p>
                <p className="text-on-surface-variant">
                  Technician: {inst.technician_name || 'Assigned soon'} • Status: {inst.status}
                </p>
              </div>
            ))
          )}
        </section>

        <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3">
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Return Requests
          </h2>
          {(order.returns || []).map((r) => (
            <div key={r.id} className="p-2.5 bg-surface border border-outline-variant rounded text-body-sm">
              <span className="font-label text-label-sm uppercase text-primary">{r.status}</span>:{' '}
              {r.reason}
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (returnReason.trim().length >= 5) {
                returnMutation.mutate({ orderId: order.id, reason: returnReason.trim() });
              }
            }}
            className="flex gap-2 pt-1"
          >
            <input
              type="text"
              required
              minLength={5}
              placeholder="Reason for return request..."
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="flex-1 px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-primary text-on-primary rounded font-label text-label-sm"
            >
              Submit
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
