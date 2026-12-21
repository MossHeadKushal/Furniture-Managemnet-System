import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { fetchWarehouses } from '../services/inventoryPricingService';
import {
  createPurchaseOrder,
  fetchPurchaseOrderDetail,
  fetchPurchaseOrders,
  fetchSuppliers,
  receivePoGoods,
  updatePoStatus,
} from '../services/operationsService';
import { formatNPR } from '../utils/formatCurrency';

export function PurchaseOrdersPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({
    supplierId: '',
    warehouseId: '',
    variantId: '',
    orderedQty: '10',
    unitCost: '',
    expectedDeliveryDate: '',
  });
  const [receiveQtys, setReceiveQtys] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['admin-suppliers'],
    queryFn: fetchSuppliers,
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['admin-warehouses'],
    queryFn: fetchWarehouses,
  });

  const { data: pos = [], isLoading } = useQuery({
    queryKey: ['admin-pos'],
    queryFn: () => fetchPurchaseOrders('all'),
  });

  const { data: detail } = useQuery({
    queryKey: ['admin-po', selectedId],
    queryFn: () => fetchPurchaseOrderDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: (po) => {
      queryClient.invalidateQueries({ queryKey: ['admin-pos'] });
      setSelectedId(po.id);
      setFeedback({ type: 'success', text: `Purchase Order ${po.poNumber} created.` });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to create PO' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updatePoStatus(id, status),
    onSuccess: (po) => {
      queryClient.invalidateQueries({ queryKey: ['admin-pos'] });
      queryClient.invalidateQueries({ queryKey: ['admin-po', po.id] });
      setFeedback({ type: 'success', text: `PO ${po.poNumber} marked ${po.status}.` });
    },
  });

  const receiveMutation = useMutation({
    mutationFn: ({ id, items }) => receivePoGoods(id, { items }),
    onSuccess: (po) => {
      queryClient.invalidateQueries({ queryKey: ['admin-pos'] });
      queryClient.invalidateQueries({ queryKey: ['admin-po', po.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      setReceiveQtys({});
      setFeedback({
        type: 'success',
        text: `Goods received for ${po.poNumber} and inventory updated.`,
      });
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Receipt failed' }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Purchase Orders</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Create supplier POs, approve procurement, and receive goods directly into warehouse stock.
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

      {/* Create PO Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            supplierId: Number(form.supplierId),
            warehouseId: Number(form.warehouseId),
            expectedDeliveryDate: form.expectedDeliveryDate || null,
            status: 'submitted',
            items: [
              {
                variantId: Number(form.variantId),
                orderedQty: Number(form.orderedQty),
                unitCost: Number(form.unitCost),
              },
            ],
          });
        }}
        className="bg-surface-container-low border border-outline-variant rounded p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Supplier *</span>
          <select
            required
            value={form.supplierId}
            onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          >
            <option value="">Select supplier...</option>
            {suppliers
              .filter((s) => s.status === 'active')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Destination Warehouse *</span>
          <select
            required
            value={form.warehouseId}
            onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}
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
          <span className="font-label text-label-sm">Variant ID *</span>
          <input
            type="number"
            required
            min={1}
            value={form.variantId}
            onChange={(e) => setForm((f) => ({ ...f, variantId: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Quantity *</span>
          <input
            type="number"
            required
            min={1}
            value={form.orderedQty}
            onChange={(e) => setForm((f) => ({ ...f, orderedQty: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm">Unit Cost (NPR) *</span>
          <input
            type="number"
            required
            min={0}
            step="0.01"
            value={form.unitCost}
            onChange={(e) => setForm((f) => ({ ...f, unitCost: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
          />
        </label>
        <button
          type="submit"
          className="py-2 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
        >
          Create &amp; Submit PO
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 flex flex-col gap-3 h-fit">
          {isLoading ? (
            <div className="bg-surface-container-low rounded-xl p-6 text-body-sm">Loading POs...</div>
          ) : (
            pos.map((po) => (
              <div
                key={po.id}
                onClick={() => setSelectedId(po.id)}
                className="bg-surface-container-low rounded-xl p-5 cursor-pointer hover:bg-surface-container transition-colors flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-mono text-mono-md text-primary">{po.poNumber}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {po.supplierName} • {formatNPR(po.totalCost)}
                  </p>
                </div>
                <StatusBadge variant={po.status === 'received' ? 'success' : 'warning'}>
                  {po.status.toUpperCase()}
                </StatusBadge>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {detail && (
            <div className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {detail.poNumber} — {detail.supplierName}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Warehouse: {detail.warehouseName}
                  </p>
                </div>
                <StatusBadge variant="neutral">{detail.status.toUpperCase()}</StatusBadge>
              </div>

              <div className="flex flex-col gap-3 font-body text-body-sm">
                {detail.items.map((item) => {
                  const remaining = item.orderedQty - item.receivedQty;
                  return (
                    <div key={item.id} className="p-3 bg-surface rounded-lg flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-title text-title-md">
                          {item.productName} ({item.variantName})
                        </p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          SKU: {item.sku} • Received: {item.receivedQty} / {item.orderedQty}
                        </p>
                      </div>
                      {['approved', 'partially_received'].includes(detail.status) && remaining > 0 && (
                        <input
                          type="number"
                          min={0}
                          max={remaining}
                          placeholder={`Recv (max ${remaining})`}
                          value={receiveQtys[item.id] || ''}
                          onChange={(e) =>
                            setReceiveQtys((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-32 px-2.5 py-1.5 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {detail.status === 'submitted' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => statusMutation.mutate({ id: detail.id, status: 'approved' })}
                    className="px-4 py-2 bg-success text-on-success rounded font-label text-label-md"
                  >
                    Approve PO
                  </button>
                  <button
                    type="button"
                    onClick={() => statusMutation.mutate({ id: detail.id, status: 'cancelled' })}
                    className="px-4 py-2 bg-error text-on-error rounded font-label text-label-md"
                  >
                    Cancel PO
                  </button>
                </div>
              )}

              {['approved', 'partially_received'].includes(detail.status) && (
                <button
                  type="button"
                  onClick={() => {
                    const items = detail.items
                      .filter((it) => Number(receiveQtys[it.id]) > 0)
                      .map((it) => ({
                        itemId: it.id,
                        receiveQty: Number(receiveQtys[it.id]),
                      }));
                    if (items.length > 0) {
                      receiveMutation.mutate({ id: detail.id, items });
                    }
                  }}
                  className="px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black w-fit"
                >
                  Receive Goods into Inventory
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
