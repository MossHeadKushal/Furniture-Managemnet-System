import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { fetchBusinesses } from '../services/adminDataService';
import {
  fetchProductById,
  fetchProducts,
  updateVariant,
} from '../services/catalogService';
import {
  createPricingRule,
  fetchPricingForVariant,
  updatePricingRule,
} from '../services/inventoryPricingService';
import { formatNPR } from '../utils/formatCurrency';

export function PricingPage() {
  const queryClient = useQueryClient();
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [retailPriceInput, setRetailPriceInput] = useState('');
  const [tierForm, setTierForm] = useState({ minQty: '5', maxQty: '', unitPrice: '' });
  const [bizForm, setBizForm] = useState({
    businessProfileId: '',
    minQty: '1',
    unitPrice: '',
    startsAt: '',
    endsAt: '',
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: productsData } = useQuery({
    queryKey: ['admin-products-pricing'],
    queryFn: () => fetchProducts({ isActive: 'all', limit: 50 }),
  });

  const { data: productDetail } = useQuery({
    queryKey: ['admin-product', selectedProductId],
    queryFn: () => fetchProductById(selectedProductId),
    enabled: Boolean(selectedProductId),
  });

  const { data: pricing } = useQuery({
    queryKey: ['admin-pricing', selectedVariantId],
    queryFn: () => fetchPricingForVariant(selectedVariantId),
    enabled: Boolean(selectedVariantId),
  });

  const { data: approvedBusinesses = [] } = useQuery({
    queryKey: ['admin-approved-businesses'],
    queryFn: () => fetchBusinesses('approved'),
  });

  useEffect(() => {
    if (pricing) {
      setRetailPriceInput(String(pricing.retailPrice));
    }
  }, [pricing]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-pricing', selectedVariantId] });
    queryClient.invalidateQueries({ queryKey: ['admin-product', selectedProductId] });
  };

  const retailMutation = useMutation({
    mutationFn: (price) => updateVariant(selectedVariantId, { retailPrice: Number(price) }),
    onSuccess: () => {
      invalidate();
      setFeedback({ type: 'success', text: 'Retail price updated.' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed' }),
  });

  const ruleMutation = useMutation({
    mutationFn: createPricingRule,
    onSuccess: () => {
      invalidate();
      setFeedback({ type: 'success', text: 'Pricing rule created.' });
      setTierForm({ minQty: '5', maxQty: '', unitPrice: '' });
      setBizForm({ businessProfileId: '', minQty: '1', unitPrice: '', startsAt: '', endsAt: '' });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Rule creation failed' }),
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, isActive }) => updatePricingRule(id, { isActive }),
    onSuccess: invalidate,
  });

  const products = productsData?.products || [];
  const variants = productDetail?.variants || [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Pricing Management</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Configure retail prices, wholesale quantity tiers, and business-specific negotiated
          prices in NPR.
        </p>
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

      {/* Product & Variant Selector */}
      <div className="bg-surface-container-low border border-outline-variant rounded p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Select Product</span>
          <select
            value={selectedProductId}
            onChange={(e) => {
              setSelectedProductId(e.target.value);
              setSelectedVariantId('');
            }}
            className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
          >
            <option value="">Choose a product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Select Variant / SKU</span>
          <select
            value={selectedVariantId}
            onChange={(e) => setSelectedVariantId(e.target.value)}
            disabled={!selectedProductId}
            className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md disabled:opacity-50"
          >
            <option value="">Choose a variant...</option>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.variantName} ({v.sku})
              </option>
            ))}
          </select>
        </label>
      </div>

      {pricing && (
        <div className="flex flex-col gap-6">
          {/* Retail Price */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              retailMutation.mutate(retailPriceInput);
            }}
            className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-wrap items-end gap-4"
          >
            <label className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
              <span className="font-label text-label-md text-on-surface">
                Standard Retail Price (NPR)
              </span>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={retailPriceInput}
                onChange={(e) => setRetailPriceInput(e.target.value)}
                className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded font-mono text-mono-md"
              />
            </label>
            <button
              type="submit"
              disabled={retailMutation.isPending}
              className="px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              Update Retail Price
            </button>
          </form>

          {/* Wholesale Tiers */}
          <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
              Wholesale Quantity Tiers
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ruleMutation.mutate({
                  variantId: Number(selectedVariantId),
                  ruleType: 'wholesale_tier',
                  minQty: Number(tierForm.minQty),
                  maxQty: tierForm.maxQty ? Number(tierForm.maxQty) : null,
                  unitPrice: Number(tierForm.unitPrice),
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Min Qty *</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={tierForm.minQty}
                  onChange={(e) => setTierForm((f) => ({ ...f, minQty: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Max Qty (Optional)</span>
                <input
                  type="number"
                  min={1}
                  value={tierForm.maxQty}
                  onChange={(e) => setTierForm((f) => ({ ...f, maxQty: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Unit Price (NPR) *</span>
                <input
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  value={tierForm.unitPrice}
                  onChange={(e) => setTierForm((f) => ({ ...f, unitPrice: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
              <button
                type="submit"
                className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
              >
                Add Tier
              </button>
            </form>

            <div className="divide-y divide-outline-variant border border-outline-variant rounded">
              {pricing.wholesaleTiers.map((tier) => (
                <div key={tier.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="font-body text-body-md">
                    Qty {tier.minQty}
                    {tier.maxQty ? ` – ${tier.maxQty}` : '+'} →{' '}
                    <strong className="font-mono">{formatNPR(tier.unitPrice)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      toggleRuleMutation.mutate({ id: tier.id, isActive: !tier.isActive })
                    }
                  >
                    <StatusBadge variant={tier.isActive ? 'success' : 'neutral'}>
                      {tier.isActive ? 'Active' : 'Inactive'}
                    </StatusBadge>
                  </button>
                </div>
              ))}
              {pricing.wholesaleTiers.length === 0 && (
                <p className="px-4 py-4 font-body text-body-sm text-on-surface-variant">
                  No wholesale tiers configured for this variant.
                </p>
              )}
            </div>
          </section>

          {/* Business-Specific Negotiated Pricing */}
          <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
              Business-Specific Negotiated Prices
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ruleMutation.mutate({
                  variantId: Number(selectedVariantId),
                  ruleType: 'business_specific',
                  businessProfileId: Number(bizForm.businessProfileId),
                  minQty: Number(bizForm.minQty),
                  unitPrice: Number(bizForm.unitPrice),
                  startsAt: bizForm.startsAt ? new Date(bizForm.startsAt).toISOString() : null,
                  endsAt: bizForm.endsAt ? new Date(bizForm.endsAt).toISOString() : null,
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">
                  Approved Business *
                </span>
                <select
                  required
                  value={bizForm.businessProfileId}
                  onChange={(e) => setBizForm((f) => ({ ...f, businessProfileId: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                >
                  <option value="">Select business...</option>
                  {approvedBusinesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.businessName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Min Qty *</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={bizForm.minQty}
                  onChange={(e) => setBizForm((f) => ({ ...f, minQty: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">
                  Negotiated Price (NPR) *
                </span>
                <input
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  value={bizForm.unitPrice}
                  onChange={(e) => setBizForm((f) => ({ ...f, unitPrice: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Starts At</span>
                <input
                  type="datetime-local"
                  value={bizForm.startsAt}
                  onChange={(e) => setBizForm((f) => ({ ...f, startsAt: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">Ends At</span>
                <input
                  type="datetime-local"
                  value={bizForm.endsAt}
                  onChange={(e) => setBizForm((f) => ({ ...f, endsAt: e.target.value }))}
                  className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                />
              </label>
              <button
                type="submit"
                className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
              >
                Add Negotiated Price
              </button>
            </form>

            <div className="divide-y divide-outline-variant border border-outline-variant rounded">
              {pricing.businessSpecificRules.map((rule) => (
                <div key={rule.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-title text-title-md text-on-surface">{rule.businessName}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Min Qty {rule.minQty} →{' '}
                      <strong className="font-mono">{formatNPR(rule.unitPrice)}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleRuleMutation.mutate({ id: rule.id, isActive: !rule.isActive })
                    }
                  >
                    <StatusBadge variant={rule.isActive ? 'success' : 'neutral'}>
                      {rule.isActive ? 'Active' : 'Inactive'}
                    </StatusBadge>
                  </button>
                </div>
              ))}
              {pricing.businessSpecificRules.length === 0 && (
                <p className="px-4 py-4 font-body text-body-sm text-on-surface-variant">
                  No business-specific negotiated prices configured for this variant.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
