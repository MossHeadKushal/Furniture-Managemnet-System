import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Check, FileText, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  createQuotationRequest,
  fetchB2BDashboard,
  fetchB2BOrders,
  fetchQuotationDetail,
  fetchQuotations,
  fetchWholesaleCatalog,
  respondToQuotation,
} from '../services/b2bService';
import { addCartItem } from '../services/shopService';
import { formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

export function B2BDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [bulkQtys, setBulkQtys] = useState({});
  const [quoteItems, setQuoteItems] = useState([]);
  const [quoteRequirements, setQuoteRequirements] = useState('');
  const [selectedQuoteId, setSelectedQuoteId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const isApproved = user?.businessStatus === 'approved';

  const { data: dashboard, isLoading: loadingDash } = useQuery({
    queryKey: ['b2b-dashboard'],
    queryFn: fetchB2BDashboard,
    enabled: isApproved,
  });

  const { data: catalog = [], isLoading: loadingCatalog } = useQuery({
    queryKey: ['b2b-catalog'],
    queryFn: () => fetchWholesaleCatalog(),
    enabled: isApproved,
  });

  const { data: ordersData } = useQuery({
    queryKey: ['b2b-orders'],
    queryFn: () => fetchB2BOrders({ limit: 20 }),
    enabled: isApproved,
  });

  const { data: quotations = [] } = useQuery({
    queryKey: ['b2b-quotations'],
    queryFn: fetchQuotations,
    enabled: isApproved,
  });

  const { data: selectedQuote } = useQuery({
    queryKey: ['b2b-quotation', selectedQuoteId],
    queryFn: () => fetchQuotationDetail(selectedQuoteId),
    enabled: Boolean(selectedQuoteId) && isApproved,
  });

  const bulkAddMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(['cart'], updatedCart);
      setFeedback({ type: 'success', text: 'Added bulk quantity to your cart.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to add to cart' });
    },
  });

  const quoteMutation = useMutation({
    mutationFn: createQuotationRequest,
    onSuccess: (qt) => {
      queryClient.invalidateQueries({ queryKey: ['b2b-quotations'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-dashboard'] });
      setQuoteItems([]);
      setQuoteRequirements('');
      setSelectedQuoteId(qt.id);
      setActiveTab('quotations');
      setFeedback({ type: 'success', text: `Quotation ${qt.quotationNumber} submitted.` });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit quotation',
      });
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }) => respondToQuotation(id, action),
    onSuccess: (qt) => {
      queryClient.invalidateQueries({ queryKey: ['b2b-quotations'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-quotation', qt.id] });
      setFeedback({ type: 'success', text: `Quotation ${qt.quotationNumber} ${qt.status}.` });
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Action failed' });
    },
  });

  if (!isApproved) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-surface-container-low border border-outline-variant rounded p-8 text-center flex flex-col items-center gap-4">
          <Building2 className="w-10 h-10 text-primary" />
          <h1 className="font-headline text-headline-md text-on-surface">
            Approved Business Account Required
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Only approved B2B accounts can access wholesale pricing, bulk ordering, quotations, and
            credit terms.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Link
              to="/business/status"
              className="btn-sweep px-5 py-2.5 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
            >
              Check Approval Status
            </Link>
            <Link
              to="/business/register"
              className="btn-sweep-secondary px-5 py-2.5 border border-primary text-primary rounded-full font-label text-label-md"
            >
              Register Business
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadingDash) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-on-surface-variant">
        Loading B2B Wholesale Portal...
      </div>
    );
  }

  const bp = dashboard?.businessProfile;
  const stats = dashboard?.stats;
  const creditTxs = dashboard?.creditTransactions || [];
  const orders = ordersData?.orders || [];

  const addItemToQuoteDraft = (item) => {
    const qty = Math.max(1, Number(bulkQtys[item.variantId] || item.minimumOrderQty || 5));
    setQuoteItems((prev) => {
      const exists = prev.find((q) => q.variantId === item.variantId);
      if (exists) {
        return prev.map((q) =>
          q.variantId === item.variantId ? { ...q, requestedQty: qty } : q
        );
      }
      return [
        ...prev,
        {
          variantId: item.variantId,
          label: `${item.productName} (${item.variantName})`,
          sku: item.sku,
          requestedQty: qty,
        },
      ];
    });
    setActiveTab('quotations');
  };

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
        <div>
          <p className="font-label text-label-sm text-primary uppercase tracking-wider">
            B2B Wholesale Portal
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface">{bp?.businessName}</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            PAN: <span className="font-mono">{bp?.panNumber}</span> • Reg:{' '}
            <span className="font-mono">{bp?.registrationNumber}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge variant="success">APPROVED BUSINESS</StatusBadge>
          <Link
            to="/cart"
            className="btn-sweep inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bulk Cart &amp; Checkout</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview & Credit' },
          { id: 'catalog', label: 'Wholesale Catalog & Bulk Order' },
          { id: 'quotations', label: `Quotations (${quotations.length})` },
          { id: 'orders', label: `Business Orders (${orders.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 rounded-full font-label text-label-md transition-colors ${
              activeTab === tab.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            {tab.label}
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

      {/* Tab 1: Overview & Credit */}
      {activeTab === 'overview' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-container-low border border-outline-variant rounded p-5">
              <p className="font-label text-label-sm text-on-surface-variant uppercase">
                Total B2B Orders
              </p>
              <p className="font-headline text-headline-md text-on-surface mt-1">
                {stats?.totalOrders || 0}
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded p-5">
              <p className="font-label text-label-sm text-on-surface-variant uppercase">
                Total Spend
              </p>
              <p className="font-headline text-headline-md text-on-surface mt-1 tabular-nums">
                {formatNPR(stats?.totalSpend || 0)}
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded p-5">
              <p className="font-label text-label-sm text-on-surface-variant uppercase">
                Credit Limit
              </p>
              <p className="font-headline text-headline-md text-on-surface mt-1 tabular-nums">
                {bp?.creditEnabled ? formatNPR(bp.creditLimit) : 'Not Enabled'}
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded p-5">
              <p className="font-label text-label-sm text-on-surface-variant uppercase">
                Outstanding Balance
              </p>
              <p className="font-headline text-headline-md text-primary mt-1 tabular-nums">
                {formatNPR(bp?.outstandingBalance || 0)}
              </p>
              {bp?.creditEnabled && (
                <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
                  Utilization: {bp.creditUtilizationPct}% • Avail: {formatNPR(bp.availableCredit)}
                </p>
              )}
            </div>
          </div>

          <section className="bg-surface-container-low border border-outline-variant rounded p-6">
            <h2 className="font-headline text-headline-sm text-on-surface pb-3 mb-4 border-b border-outline-variant">
              Credit &amp; Payment History
            </h2>
            {creditTxs.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                No credit transactions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface border-b border-outline-variant">
                    <tr>
                      <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                        Type
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                        Reference
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                        Amount
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                        New Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                    {creditTxs.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-4 py-2.5 font-mono uppercase">{tx.transactionType}</td>
                        <td className="px-4 py-2.5 text-on-surface-variant">
                          {tx.reference || tx.notes || '—'}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right tabular-nums">
                          {formatNPR(tx.amount)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right tabular-nums">
                          {formatNPR(tx.newBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Wholesale Catalog & Bulk Order */}
      {activeTab === 'catalog' && (
        <div>
          {loadingCatalog ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8 font-body text-body-md text-on-surface-variant">
              Loading wholesale catalog...
            </div>
          ) : catalog.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8 text-center font-body text-body-md text-on-surface-variant">
              No wholesale catalog items available.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {catalog.map((item) => {
                const qty = bulkQtys[item.variantId] ?? item.minimumOrderQty ?? 1;
                const imgUrl = formatImageUrl(item.primaryImage);
                return (
                  <article
                    key={item.variantId}
                    className="group bg-pure-white border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-1 transition-all duration-300"
                  >
                    <div>
                      <Link
                        to={`/products/${item.productSlug}`}
                        className="relative block aspect-[4/3] bg-surface-container border-b border-outline-variant overflow-hidden"
                      >
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={item.productName}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-headline text-headline-sm text-on-surface-variant">
                            {item.categoryName || 'Swastik Interior'}
                          </div>
                        )}
                        <div className="absolute top-3 right-3">
                          <StatusBadge variant={item.inStock ? 'success' : 'error'}>
                            {item.inStock ? `${item.availableQty} in stock` : 'Out of Stock'}
                          </StatusBadge>
                        </div>
                      </Link>

                      <div className="p-5 flex flex-col gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                              {item.categoryName}
                            </span>
                            <span className="font-mono text-mono-sm text-on-surface-variant">
                              SKU: {item.sku}
                            </span>
                          </div>
                          <Link
                            to={`/products/${item.productSlug}`}
                            className="font-headline text-title-lg text-on-surface hover:text-primary transition-colors block"
                          >
                            {item.productName}
                          </Link>
                          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                            Variant: <span className="font-medium text-on-surface">{item.variantName}</span>
                          </p>
                        </div>

                        {(item.material || item.size || item.color) && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.material && (
                              <span className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant font-body text-body-sm text-on-surface">
                                {item.material}
                              </span>
                            )}
                            {item.size && (
                              <span className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant font-body text-body-sm text-on-surface">
                                {item.size}
                              </span>
                            )}
                            {item.color && (
                              <span className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant font-body text-body-sm text-on-surface">
                                {item.color}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="pt-2 border-t border-outline-variant flex items-baseline justify-between gap-2">
                          <div>
                            <span className="font-label text-label-sm text-on-surface-variant block">
                              Wholesale Rate
                            </span>
                            <span className="font-headline text-headline-sm text-primary tabular-nums">
                              {formatNPR(item.effectivePrice)}
                            </span>
                          </div>
                          <span className="font-mono text-mono-sm text-on-surface-variant">
                            Min. Order: {item.minimumOrderQty}
                          </span>
                        </div>

                        {item.wholesaleTiers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.wholesaleTiers.map((t) => (
                              <span
                                key={t.minQty}
                                className="px-2 py-0.5 rounded bg-primary-container/50 font-mono text-mono-sm text-on-surface"
                              >
                                {t.minQty}+: {formatNPR(t.unitPrice)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 pt-3 border-t border-outline-variant bg-surface/50 flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        aria-label={`Quantity for ${item.productName}`}
                        value={qty}
                        onChange={(e) =>
                          setBulkQtys((prev) => ({
                            ...prev,
                            [item.variantId]: Number(e.target.value),
                          }))
                        }
                        className="w-20 px-3 py-2 bg-pure-white border border-outline-variant rounded-full text-center font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!item.inStock || bulkAddMutation.isPending}
                        onClick={() =>
                          bulkAddMutation.mutate({
                            variantId: item.variantId,
                            quantity: Number(qty),
                          })
                        }
                        className="btn-sweep flex-1 py-2 px-4 bg-primary text-on-primary border border-primary rounded-full font-label text-label-sm disabled:opacity-50"
                      >
                        Add Bulk
                      </button>
                      <button
                        type="button"
                        onClick={() => addItemToQuoteDraft(item)}
                        className="btn-sweep-secondary py-2 px-4 border border-primary text-primary bg-pure-white rounded-full font-label text-label-sm"
                      >
                        Quote
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Quotations */}
      {activeTab === 'quotations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Request Quotation Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (quoteItems.length === 0) {
                setFeedback({
                  type: 'error',
                  text: 'Add at least one item from the Wholesale Catalog to request a quotation.',
                });
                return;
              }
              quoteMutation.mutate({
                requirements: quoteRequirements,
                items: quoteItems.map((i) => ({
                  variantId: i.variantId,
                  requestedQty: Number(i.requestedQty),
                })),
              });
            }}
            className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 h-fit"
          >
            <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
              Request Quotation
            </h2>

            {quoteItems.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                Select products in the <strong>Wholesale Catalog</strong> tab using the{' '}
                <em>Quote</em> button.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {quoteItems.map((qi) => (
                  <div
                    key={qi.variantId}
                    className="p-2.5 bg-surface border border-outline-variant rounded flex items-center justify-between gap-2"
                  >
                    <span className="font-body text-body-sm">{qi.label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={qi.requestedQty}
                        onChange={(e) =>
                          setQuoteItems((prev) =>
                            prev.map((x) =>
                              x.variantId === qi.variantId
                                ? { ...x, requestedQty: Number(e.target.value) }
                                : x
                            )
                          )
                        }
                        className="w-16 px-2 py-1 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQuoteItems((prev) =>
                            prev.filter((x) => x.variantId !== qi.variantId)
                          )
                        }
                        className="text-error"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <textarea
              rows={3}
              placeholder="Project timeline, custom finish requirements, delivery location..."
              value={quoteRequirements}
              onChange={(e) => setQuoteRequirements(e.target.value)}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />

            <button
              type="submit"
              disabled={quoteMutation.isPending}
              className="btn-sweep py-2.5 px-5 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
            >
              {quoteMutation.isPending ? 'Submitting...' : 'Submit Quotation Request'}
            </button>
          </form>

          {/* Quotations List & Selected Detail */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-surface-container-low border border-outline-variant rounded divide-y divide-outline-variant">
              {quotations.map((q) => (
                <div
                  key={q.id}
                  onClick={() => setSelectedQuoteId(q.id)}
                  className="p-4 cursor-pointer hover:bg-surface flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-mono-md text-primary">{q.quotationNumber}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {new Date(q.createdAt).toLocaleDateString()} • Total:{' '}
                      {q.totalAmount > 0 ? formatNPR(q.totalAmount) : 'Pending Quote'}
                    </p>
                  </div>
                  <StatusBadge
                    variant={
                      q.status === 'accepted' || q.status === 'converted'
                        ? 'success'
                        : q.status === 'rejected' || q.status === 'expired'
                          ? 'error'
                          : 'warning'
                    }
                  >
                    {q.status.toUpperCase()}
                  </StatusBadge>
                </div>
              ))}
              {quotations.length === 0 && (
                <p className="p-6 font-body text-body-sm text-on-surface-variant">
                  No quotations yet.
                </p>
              )}
            </div>

            {selectedQuote && (
              <div className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {selectedQuote.quotationNumber}
                  </h3>
                  <StatusBadge variant="neutral">{selectedQuote.status.toUpperCase()}</StatusBadge>
                </div>

                <div className="divide-y divide-outline-variant font-body text-body-sm">
                  {selectedQuote.items.map((it) => (
                    <div key={it.id} className="py-2 flex justify-between gap-2">
                      <span>
                        {it.productName} ({it.variantName}) × {it.requestedQty}
                      </span>
                      <span className="font-mono">
                        {it.quotedUnitPrice !== null
                          ? `${formatNPR(it.quotedUnitPrice)} / unit`
                          : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>

                {selectedQuote.totalAmount > 0 && (
                  <div className="pt-2 border-t border-outline-variant flex justify-between font-title text-title-md">
                    <span>Quoted Total (after discount)</span>
                    <span className="font-mono">{formatNPR(selectedQuote.totalAmount)}</span>
                  </div>
                )}

                {selectedQuote.status === 'sent' && (
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        respondMutation.mutate({ id: selectedQuote.id, action: 'accept' })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-success text-on-success rounded font-label text-label-md"
                    >
                      <Check className="w-4 h-4" />
                      <span>Accept Quotation</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        respondMutation.mutate({ id: selectedQuote.id, action: 'reject' })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-error text-on-error rounded font-label text-label-md"
                    >
                      <X className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Business Orders & Invoices */}
      {activeTab === 'orders' && (
        <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-on-surface-variant">
                    Order / Invoice #
                  </th>
                  <th className="px-4 py-3 font-label text-label-sm text-on-surface-variant">
                    Date
                  </th>
                  <th className="px-4 py-3 font-label text-label-sm text-on-surface-variant">
                    Payment
                  </th>
                  <th className="px-4 py-3 font-label text-label-sm text-on-surface-variant">
                    Status
                  </th>
                  <th className="px-4 py-3 font-label text-label-sm text-on-surface-variant text-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3">
                      <Link
                        to={`/orders/${o.orderNumber}`}
                        className="font-mono text-mono-md text-primary hover:underline inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{o.orderNumber}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {o.paymentMethod} ({o.paymentStatus})
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant="neutral">{o.orderStatus.toUpperCase()}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 font-mono text-right tabular-nums">
                      {formatNPR(o.totalAmount)}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-on-surface-variant">
                      No B2B orders placed yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
