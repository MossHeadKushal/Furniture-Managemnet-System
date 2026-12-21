import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Boxes, CheckCircle2, Minus, PackageX, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { formatImageUrl } from '../services/catalogService';
import { fetchSimpleInventory, setVariantStock } from '../services/inventoryPricingService';

const LOW_STOCK_THRESHOLD = 5;

function getStockStatus(qty) {
  if (qty <= 0) return { key: 'out', label: 'Out of Stock', variant: 'error' };
  if (qty < LOW_STOCK_THRESHOLD) return { key: 'low', label: 'Low Stock', variant: 'warning' };
  return { key: 'in', label: 'In Stock', variant: 'success' };
}

export function InventoryPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [draftQty, setDraftQty] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['admin-simple-inventory'],
    queryFn: () => fetchSimpleInventory(),
  });

  const stockMutation = useMutation({
    mutationFn: setVariantStock,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-simple-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      setDraftQty((prev) => {
        const next = { ...prev };
        delete next[variables.variantId];
        return next;
      });
      setFeedback({ type: 'success', text: 'Product stock updated.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update stock',
      });
    },
  });

  const outOfStockItems = items.filter((item) => item.availableQty <= 0);
  const lowStockItems = items.filter(
    (item) => item.availableQty > 0 && item.availableQty < LOW_STOCK_THRESHOLD
  );
  const inStockItems = items.filter((item) => item.availableQty >= LOW_STOCK_THRESHOLD);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.variantName.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase()) ||
      item.categoryName.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    const status = getStockStatus(item.availableQty).key;
    if (statusFilter === 'all') return true;
    return status === statusFilter;
  });

  const getEditingValue = (item) =>
    draftQty[item.variantId] !== undefined ? draftQty[item.variantId] : item.physicalQty;

  const updateDraft = (variantId, value) => {
    const parsed = Math.max(0, Number.parseInt(value, 10) || 0);
    setDraftQty((prev) => ({ ...prev, [variantId]: parsed }));
  };

  const handleSave = (item) => {
    const nextQty = getEditingValue(item);
    setFeedback({ type: '', text: '' });
    stockMutation.mutate({ variantId: item.variantId, quantity: nextQty });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Inventory</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage product stock levels. Alerts trigger automatically when stock drops below 5 or reaches 0.
          </p>
        </div>
      </div>

      {/* Stock Alert Notifications */}
      {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {outOfStockItems.length > 0 && (
            <div className="p-4 rounded-lg bg-error-container border border-error/20 text-on-error-container flex items-start gap-3">
              <PackageX className="w-5 h-5 shrink-0 mt-0.5 text-error" />
              <div className="flex-1 min-w-0">
                <p className="font-title text-title-md">
                  Out of Stock ({outOfStockItems.length})
                </p>
                <p className="font-body text-body-sm mt-0.5">
                  {outOfStockItems
                    .slice(0, 4)
                    .map((i) => `${i.productName} (${i.variantName})`)
                    .join(', ')}
                  {outOfStockItems.length > 4 ? ` and ${outOfStockItems.length - 4} more` : ''}
                </p>
              </div>
            </div>
          )}

          {lowStockItems.length > 0 && (
            <div className="p-4 rounded-lg bg-warning-container border border-warning/20 text-on-warning-container flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-warning" />
              <div className="flex-1 min-w-0">
                <p className="font-title text-title-md">
                  Low Stock Notification ({lowStockItems.length})
                </p>
                <p className="font-body text-body-sm mt-0.5">
                  {lowStockItems
                    .slice(0, 4)
                    .map((i) => `${i.productName} (${i.availableQty} left)`)
                    .join(', ')}
                  {lowStockItems.length > 4 ? ` and ${lowStockItems.length - 4} more` : ''}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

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

      {/* Summary & Filters */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, variant, SKU..."
            className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${items.length})`, icon: Boxes },
            { id: 'in', label: `In Stock (${inStockItems.length})`, icon: CheckCircle2 },
            { id: 'low', label: `Low Stock (${lowStockItems.length})`, icon: AlertTriangle },
            { id: 'out', label: `Out of Stock (${outOfStockItems.length})`, icon: PackageX },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-sm border transition-colors ${
                  active
                    ? 'bg-charcoal-black text-pure-white border-charcoal-black'
                    : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Stock Table */}
      <div className="overflow-hidden">
        {isLoading ? (
          <div className="bg-surface-container-low rounded-xl p-6 font-body text-body-md text-on-surface-variant">
            Loading product stock...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-surface-container-low rounded-xl p-8 text-center font-body text-body-md text-on-surface-variant">
            No products match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-y-3">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Product
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Variant / SKU
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Status
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                    Available
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                    Manage Stock
                  </th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md">
                {filteredItems.map((item) => {
                  const status = getStockStatus(item.availableQty);
                  const editVal = getEditingValue(item);
                  const isDirty = editVal !== item.physicalQty;
                  const imgUrl = formatImageUrl(item.primaryImage);

                  return (
                    <tr
                      key={item.variantId}
                      className="bg-surface-container-low hover:bg-surface-container transition-colors [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-4">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={item.productName}
                              className="w-20 h-16 rounded-xl object-cover border border-outline-variant shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-16 rounded-xl bg-surface border border-outline-variant flex items-center justify-center text-[12px] text-outline shrink-0">
                              No Img
                            </div>
                          )}
                          <div>
                            <p className="font-title text-title-md text-on-surface">
                              {item.productName}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-variant">
                              {item.categoryName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-on-surface">{item.variantName}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge variant={status.variant}>{status.label}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`font-mono text-title-md tabular-nums ${
                            item.availableQty <= 0
                              ? 'text-error'
                              : item.availableQty < LOW_STOCK_THRESHOLD
                              ? 'text-warning'
                              : 'text-on-surface'
                          }`}
                        >
                          {item.availableQty}
                        </span>
                        {item.reservedQty > 0 && (
                          <span className="block font-body text-body-sm text-on-surface-variant">
                            ({item.reservedQty} reserved)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            aria-label="Decrease stock"
                            onClick={() => updateDraft(item.variantId, Math.max(0, editVal - 1))}
                            className="w-8 h-8 rounded border border-outline-variant bg-surface flex items-center justify-center hover:border-primary"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={editVal}
                            onChange={(e) => updateDraft(item.variantId, e.target.value)}
                            className="w-16 px-2 py-1 text-center font-mono text-body-sm bg-surface border border-outline-variant rounded focus:border-primary focus:ring-1 focus:ring-primary"
                          />
                          <button
                            type="button"
                            aria-label="Increase stock"
                            onClick={() => updateDraft(item.variantId, editVal + 1)}
                            className="w-8 h-8 rounded border border-outline-variant bg-surface flex items-center justify-center hover:border-primary"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!isDirty || stockMutation.isPending}
                            onClick={() => handleSave(item)}
                            className={`ml-1 px-3.5 py-1.5 rounded-full font-label text-label-sm transition-colors ${
                              isDirty
                                ? 'bg-primary text-on-primary hover:bg-charcoal-black'
                                : 'bg-surface border border-outline-variant text-outline cursor-not-allowed'
                            }`}
                          >
                            Save
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
