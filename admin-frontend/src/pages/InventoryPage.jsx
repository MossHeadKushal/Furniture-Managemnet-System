import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts } from '../services/catalogService';
import {
  adjustInventory,
  fetchInventory,
  fetchStockMovements,
  fetchWarehouses,
  transferInventory,
} from '../services/inventoryPricingService';

export function InventoryPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [warehouseFilter, setWarehouseFilter] = useState(searchParams.get('warehouseId') || '');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [adjustForm, setAdjustForm] = useState({
    variantId: '',
    warehouseId: '',
    movementType: 'purchase',
    quantity: '',
    reason: '',
    referenceType: 'manual_entry',
    referenceId: `REF-${Date.now()}`,
  });

  const [transferForm, setTransferForm] = useState({
    variantId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: '',
    reason: '',
    referenceId: `TRF-${Date.now()}`,
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['admin-warehouses'],
    queryFn: fetchWarehouses,
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin-products-all'],
    queryFn: () => fetchProducts({ isActive: 'all', limit: 50 }),
  });

  // Fetch full inventory rows
  const { data: inventory = [], isLoading: loadingInv } = useQuery({
    queryKey: ['admin-inventory', warehouseFilter],
    queryFn: () =>
      fetchInventory(warehouseFilter ? { warehouseId: warehouseFilter } : {}),
  });

  const { data: movementsData } = useQuery({
    queryKey: ['admin-movements', warehouseFilter],
    queryFn: () =>
      fetchStockMovements({
        warehouseId: warehouseFilter || undefined,
        limit: 20,
      }),
  });

  // Also fetch variant options from inventory or products
  const products = productsData?.products || [];

  const adjustMutation = useMutation({
    mutationFn: adjustInventory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin-movements'] });
      queryClient.invalidateQueries({ queryKey: ['admin-warehouses'] });
      setFeedback({ type: 'success', text: 'Stock adjusted and movement recorded.' });
      setAdjustForm((f) => ({ ...f, quantity: '', reason: '', referenceId: `REF-${Date.now()}` }));
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Adjustment failed' });
    },
  });

  const transferMutation = useMutation({
    mutationFn: transferInventory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin-movements'] });
      queryClient.invalidateQueries({ queryKey: ['admin-warehouses'] });
      setFeedback({ type: 'success', text: 'Stock transferred between warehouses.' });
      setTransferForm((f) => ({
        ...f,
        quantity: '',
        reason: '',
        referenceId: `TRF-${Date.now()}`,
      }));
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Transfer failed' });
    },
  });

  const movements = movementsData?.movements || [];

  // Deduplicated variants from inventory + hint to use variant ID
  const knownVariants = Array.from(
    new Map(inventory.map((i) => [i.variantId, { id: i.variantId, label: `${i.productName} — ${i.variantName} (${i.sku})` }])).values()
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Inventory &amp; Stock Movements
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Track physical, reserved, and available stock across warehouses.
          </p>
        </div>
        <select
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded text-body-sm"
        >
          <option value="">All Warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} ({w.code})
            </option>
          ))}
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

      {/* Forms Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock Adjustment Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFeedback({ type: '', text: '' });
            adjustMutation.mutate(adjustForm);
          }}
          className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Stock Adjustment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Variant ID *</span>
              <input
                type="number"
                required
                min={1}
                list="known-variants"
                value={adjustForm.variantId}
                onChange={(e) => setAdjustForm((f) => ({ ...f, variantId: e.target.value }))}
                placeholder="Enter Variant ID"
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Warehouse *</span>
              <select
                required
                value={adjustForm.warehouseId}
                onChange={(e) => setAdjustForm((f) => ({ ...f, warehouseId: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="">Select warehouse...</option>
                {warehouses
                  .filter((w) => w.isActive)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Movement Type *</span>
              <select
                value={adjustForm.movementType}
                onChange={(e) => setAdjustForm((f) => ({ ...f, movementType: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="purchase">Purchase (+)</option>
                <option value="sale">Sale (-)</option>
                <option value="return">Return (+)</option>
                <option value="adjustment">Adjustment (+/-)</option>
                <option value="reservation">Reservation</option>
                <option value="release">Release Reservation</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Quantity *</span>
              <input
                type="number"
                required
                value={adjustForm.quantity}
                onChange={(e) => setAdjustForm((f) => ({ ...f, quantity: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reason *</span>
              <input
                type="text"
                required
                value={adjustForm.reason}
                onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="e.g., Supplier batch received"
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reference Type *</span>
              <input
                type="text"
                required
                value={adjustForm.referenceType}
                onChange={(e) => setAdjustForm((f) => ({ ...f, referenceType: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reference ID *</span>
              <input
                type="text"
                required
                value={adjustForm.referenceId}
                onChange={(e) => setAdjustForm((f) => ({ ...f, referenceId: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={adjustMutation.isPending}
            className="mt-2 py-2.5 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
          >
            {adjustMutation.isPending ? 'Processing...' : 'Submit Stock Adjustment'}
          </button>
        </form>

        {/* Stock Transfer Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFeedback({ type: '', text: '' });
            transferMutation.mutate(transferForm);
          }}
          className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            Warehouse Transfer
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Variant ID *</span>
              <input
                type="number"
                required
                min={1}
                list="known-variants"
                value={transferForm.variantId}
                onChange={(e) => setTransferForm((f) => ({ ...f, variantId: e.target.value }))}
                placeholder="Enter Variant ID"
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Quantity *</span>
              <input
                type="number"
                required
                min={1}
                value={transferForm.quantity}
                onChange={(e) => setTransferForm((f) => ({ ...f, quantity: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">From Warehouse *</span>
              <select
                required
                value={transferForm.fromWarehouseId}
                onChange={(e) =>
                  setTransferForm((f) => ({ ...f, fromWarehouseId: e.target.value }))
                }
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="">Select source...</option>
                {warehouses
                  .filter((w) => w.isActive)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">To Warehouse *</span>
              <select
                required
                value={transferForm.toWarehouseId}
                onChange={(e) =>
                  setTransferForm((f) => ({ ...f, toWarehouseId: e.target.value }))
                }
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="">Select destination...</option>
                {warehouses
                  .filter((w) => w.isActive)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reason *</span>
              <input
                type="text"
                required
                value={transferForm.reason}
                onChange={(e) => setTransferForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="e.g., Rebalance stock"
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reference ID *</span>
              <input
                type="text"
                required
                value={transferForm.referenceId}
                onChange={(e) => setTransferForm((f) => ({ ...f, referenceId: e.target.value }))}
                className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={transferMutation.isPending}
            className="mt-2 py-2.5 px-4 bg-charcoal-black text-on-charcoal-black rounded font-label text-label-md hover:bg-primary"
          >
            {transferMutation.isPending ? 'Transferring...' : 'Transfer Stock'}
          </button>
        </form>
      </div>

      <datalist id="known-variants">
        {knownVariants.map((v) => (
          <option key={v.id} value={v.id}>
            {v.label}
          </option>
        ))}
      </datalist>

      {/* Inventory Overview Table */}
      <section className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-on-surface">Inventory Overview</h2>
          <span className="font-body text-body-sm text-on-surface-variant">
            {products.length} active catalog product(s)
          </span>
        </div>
        {loadingInv ? (
          <div className="p-6 font-body text-body-md text-on-surface-variant">
            Loading inventory...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Variant (ID / SKU)
                  </th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                    Warehouse
                  </th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                    Physical
                  </th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                    Reserved
                  </th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                    Available
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                {inventory.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-title text-title-md text-on-surface">
                        {row.productName} — {row.variantName}
                      </p>
                      <p className="font-mono text-mono-sm text-on-surface-variant">
                        ID: {row.variantId} • SKU: {row.sku}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      {row.warehouseName} ({row.warehouseCode})
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-right tabular-nums">
                      {row.physicalQty}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-right tabular-nums">
                      {row.reservedQty}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-mono-sm text-right tabular-nums font-bold text-primary">
                      {row.availableQty}
                    </td>
                  </tr>
                ))}
                {inventory.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-on-surface-variant">
                      No inventory records yet. Use Stock Adjustment (Purchase) to add initial stock.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Stock Movement History */}
      <section className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Recent Stock Movements
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface border-b border-outline-variant">
              <tr>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Type
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Variant / Warehouse
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                  Change
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Reason &amp; Reference
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 font-mono text-mono-sm uppercase">{m.movementType}</td>
                  <td className="px-4 py-2.5">
                    {m.productName} ({m.sku}) • {m.warehouseName}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-mono-sm text-right tabular-nums">
                    {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                  </td>
                  <td className="px-4 py-2.5 text-on-surface-variant">
                    {m.reason} ({m.referenceType}: {m.referenceId})
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-on-surface-variant">
                    No stock movements recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
