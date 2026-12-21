import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  convertQuotationToOrder,
  fetchAdminQuotationDetail,
  fetchAdminQuotations,
  reviewAdminQuotation,
} from '../services/b2bAdminService';
import { formatNPR } from '../utils/formatCurrency';

export function AdminQuotationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [quotedPrices, setQuotedPrices] = useState({});
  const [discountAmount, setDiscountAmount] = useState('0');
  const [validUntil, setValidUntil] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [convertPaymentMethod, setConvertPaymentMethod] = useState('bank_transfer');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ['admin-quotations', statusFilter],
    queryFn: () => fetchAdminQuotations(statusFilter),
  });

  const { data: detail } = useQuery({
    queryKey: ['admin-quotation', selectedId],
    queryFn: () => fetchAdminQuotationDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  useEffect(() => {
    if (detail) {
      const prices = {};
      for (const item of detail.items) {
        const defaultPrice =
          item.quotedUnitPrice !== null
            ? item.quotedUnitPrice
            : item.catalogUnitPrice !== null
              ? item.catalogUnitPrice
              : '';
        prices[item.id] = defaultPrice !== '' ? String(defaultPrice) : '';
      }
      setQuotedPrices(prices);
      setDiscountAmount(String(detail.discountAmount || 0));
      setAdminNotes(detail.adminNotes || '');
      setValidUntil(
        detail.validUntil ? new Date(detail.validUntil).toISOString().slice(0, 16) : ''
      );
    }
  }, [detail]);

  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => reviewAdminQuotation(id, payload),
    onSuccess: (qt) => {
      queryClient.invalidateQueries({ queryKey: ['admin-quotations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-quotation', qt.id] });
      setFeedback({ type: 'success', text: `Quotation ${qt.quotationNumber} updated (${qt.status}).` });
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    },
  });

  const convertMutation = useMutation({
    mutationFn: ({ id, payload }) => convertQuotationToOrder(id, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['admin-quotations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-quotation', selectedId] });
      setFeedback({
        type: 'success',
        text: `Quotation converted to Order ${order.orderNumber}!`,
      });
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Conversion failed' });
    },
  });

  const handleSendQuotation = (status) => {
    if (!detail) return;
    setFeedback({ type: '', text: '' });
    const items = detail.items
      .filter((it) => quotedPrices[it.id] !== '')
      .map((it) => ({
        id: it.id,
        quotedUnitPrice: Number(quotedPrices[it.id]),
      }));

    reviewMutation.mutate({
      id: detail.id,
      payload: {
        status,
        discountAmount: Number(discountAmount || 0),
        validUntil: validUntil ? new Date(validUntil).toISOString() : null,
        adminNotes: adminNotes.trim() || null,
        items,
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">B2B Quotations</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Review wholesale quotation requests, set unit prices, send quotes, and convert accepted
            quotes into orders.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded text-body-sm"
        >
          <option value="all">All Statuses</option>
          <option value="requested">Requested</option>
          <option value="under_review">Under Review</option>
          <option value="sent">Sent</option>
          <option value="accepted">Accepted</option>
          <option value="converted">Converted</option>
          <option value="rejected">Rejected</option>
        </select>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 flex flex-col gap-3 h-fit">
          {isLoading ? (
            <div className="bg-surface-container-low rounded-xl p-6 font-body text-body-sm text-on-surface-variant">Loading...</div>
          ) : quotations.length === 0 ? (
            <div className="bg-surface-container-low rounded-xl p-6 font-body text-body-sm text-on-surface-variant">
              No quotations found.
            </div>
          ) : (
            quotations.map((q) => (
              <div
                key={q.id}
                onClick={() => setSelectedId(q.id)}
                className={`rounded-xl p-5 cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                  selectedId === q.id ? 'bg-surface-container' : 'bg-surface-container-low hover:bg-surface-container'
                }`}
              >
                <div>
                  <p className="font-mono text-mono-md text-primary">{q.quotationNumber}</p>
                  <p className="font-body text-body-sm text-on-surface">{q.businessName}</p>
                </div>
                <StatusBadge
                  variant={
                    q.status === 'accepted' || q.status === 'converted'
                      ? 'success'
                      : q.status === 'rejected'
                        ? 'error'
                        : 'warning'
                  }
                >
                  {q.status.toUpperCase()}
                </StatusBadge>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {!detail ? (
            <div className="bg-surface-container-low border border-outline-variant rounded p-8 text-center font-body text-body-md text-on-surface-variant">
              Select a quotation from the list to review and price items.
            </div>
          ) : (
            <div className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {detail.quotationNumber} — {detail.businessName}
                  </h2>
                  {detail.requirements && (
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      Requirements: {detail.requirements}
                    </p>
                  )}
                </div>
                <StatusBadge variant="neutral">{detail.status.toUpperCase()}</StatusBadge>
              </div>

              <div className="flex flex-col gap-3">
                {detail.items.map((item) => {
                  const activeUnitPrice = Number(quotedPrices[item.id] || 0);
                  const lineTotal = activeUnitPrice * item.requestedQty;
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 bg-surface border border-outline-variant rounded-lg flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-title text-title-md text-on-surface">
                          {item.productName} ({item.variantName})
                        </p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          SKU: {item.sku} • Requested Qty: {item.requestedQty}
                          {item.catalogUnitPrice !== null && (
                            <> • Catalog Unit: {formatNPR(item.catalogUnitPrice)}</>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2">
                          <span className="font-label text-label-sm">Unit Price (NPR):</span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            disabled={detail.status === 'converted'}
                            value={quotedPrices[item.id] ?? ''}
                            onChange={(e) =>
                              setQuotedPrices((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            className="w-32 px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm"
                          />
                        </label>
                        <div className="text-right min-w-[110px]">
                          <span className="block font-label text-label-sm text-on-surface-variant">
                            Line Total
                          </span>
                          <span className="font-mono text-mono-md font-semibold text-on-surface">
                            {formatNPR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Discount (NPR)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    disabled={detail.status === 'converted'}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Valid Until</span>
                  <input
                    type="datetime-local"
                    disabled={detail.status === 'converted'}
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                </label>
                <label className="sm:col-span-2 flex flex-col gap-1">
                  <span className="font-label text-label-sm">Admin Notes</span>
                  <textarea
                    rows={2}
                    disabled={detail.status === 'converted'}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                </label>
              </div>

              {(() => {
                const liveSubtotal = detail.items.reduce(
                  (sum, it) => sum + Number(quotedPrices[it.id] || 0) * it.requestedQty,
                  0
                );
                const liveDiscount = Number(discountAmount || 0);
                const liveTotal = Math.max(0, liveSubtotal - liveDiscount);
                return (
                  <div className="p-4 bg-surface border border-outline-variant rounded-lg flex flex-col gap-1.5">
                    <div className="flex justify-between font-body text-body-sm text-on-surface-variant">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatNPR(liveSubtotal)}</span>
                    </div>
                    {liveDiscount > 0 && (
                      <div className="flex justify-between font-body text-body-sm text-success">
                        <span>Discount</span>
                        <span className="font-mono">- {formatNPR(liveDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-title text-title-md text-on-surface pt-1.5 border-t border-outline-variant">
                      <span>Total Quotation Price</span>
                      <span className="font-mono font-bold">{formatNPR(liveTotal)}</span>
                    </div>
                  </div>
                );
              })()}

              {detail.status !== 'converted' && detail.status !== 'accepted' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendQuotation('under_review')}
                    className="px-4 py-2 border border-outline-variant rounded font-label text-label-md"
                  >
                    Mark Under Review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendQuotation('sent')}
                    className="px-4 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
                  >
                    Send Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendQuotation('rejected')}
                    className="px-4 py-2 bg-error text-on-error rounded font-label text-label-md"
                  >
                    Reject
                  </button>
                </div>
              )}

              {detail.status === 'accepted' && (
                <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center gap-3">
                  <select
                    value={convertPaymentMethod}
                    onChange={(e) => setConvertPaymentMethod(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="credit">Business Credit (Net-30)</option>
                    <option value="cod">Cash on Delivery</option>
                  </select>
                  <button
                    type="button"
                    disabled={convertMutation.isPending}
                    onClick={() =>
                      convertMutation.mutate({
                        id: detail.id,
                        payload: { paymentMethod: convertPaymentMethod, deliveryMethod: 'white_glove' },
                      })
                    }
                    className="px-5 py-2.5 bg-success text-on-success rounded font-label text-label-md"
                  >
                    {convertMutation.isPending ? 'Converting...' : 'Convert to Order'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
