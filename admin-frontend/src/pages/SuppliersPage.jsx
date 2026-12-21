import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  createSupplier,
  fetchSupplierDetail,
  fetchSuppliers,
  updateSupplier,
} from '../services/operationsService';
import { formatNPR } from '../utils/formatCurrency';

const emptyForm = {
  name: '',
  code: '',
  contactName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  suppliedProducts: '',
  status: 'active',
};

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: suppliers = [], isLoading } = useQuery({
    queryKey: ['admin-suppliers'],
    queryFn: fetchSuppliers,
  });

  const { data: detail } = useQuery({
    queryKey: ['admin-supplier', selectedId],
    queryFn: () => fetchSupplierDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateSupplier(editingId, payload) : createSupplier(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-suppliers'] });
      setFeedback({ type: 'success', text: editingId ? 'Supplier updated.' : 'Supplier registered.' });
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: (err) =>
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Save failed' }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Supplier Management</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Register timber and hardware suppliers and review purchase order history.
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(form);
          }}
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3 h-fit"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            {editingId ? 'Edit Supplier' : 'Register Supplier'}
          </h2>
          <input
            type="text"
            required
            placeholder="Supplier Name *"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Code * (e.g. SUP-01)"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
            />
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Contact Name *"
            value={form.contactName}
            onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              required
              placeholder="Phone *"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Address *"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <input
            type="text"
            placeholder="Supplied Products (e.g., Oak, Walnut, Brass Hardware)"
            value={form.suppliedProducts}
            onChange={(e) => setForm((f) => ({ ...f, suppliedProducts: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Update Supplier' : 'Register Supplier'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="px-4 py-2 border border-outline-variant rounded font-label text-label-md"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            {isLoading ? (
              <div className="bg-surface-container-low rounded-xl p-6 text-body-sm">Loading suppliers...</div>
            ) : suppliers.length === 0 ? (
              <div className="bg-surface-container-low rounded-xl p-6 text-body-sm text-on-surface-variant">No suppliers yet.</div>
            ) : (
              suppliers.map((sup) => (
                <div
                  key={sup.id}
                  onClick={() => setSelectedId(sup.id)}
                  className="bg-surface-container-low rounded-xl p-5 cursor-pointer hover:bg-surface-container transition-colors flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      {sup.name} <span className="font-mono text-mono-sm text-primary">({sup.code})</span>
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {sup.contactName} • {sup.phone} • {sup.poCount} PO(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge variant={sup.status === 'active' ? 'success' : 'neutral'}>
                      {sup.status}
                    </StatusBadge>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(sup.id);
                        setForm({
                          name: sup.name,
                          code: sup.code,
                          contactName: sup.contactName,
                          phone: sup.phone,
                          email: sup.email || '',
                          address: sup.address,
                          city: sup.city || '',
                          suppliedProducts: sup.suppliedProducts || '',
                          status: sup.status,
                        });
                      }}
                      className="p-1.5 border border-outline-variant rounded hover:border-primary"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {detail && (
            <div className="bg-surface-container-low border border-outline-variant rounded p-5">
              <h3 className="font-headline text-headline-sm text-on-surface pb-2 mb-3 border-b border-outline-variant">
                Purchase History — {detail.name}
              </h3>
              {detail.purchaseOrders.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant">
                  No purchase orders for this supplier yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3 font-body text-body-sm">
                  {detail.purchaseOrders.map((po) => (
                    <div key={po.id} className="p-3 bg-surface rounded-lg flex justify-between">
                      <span className="font-mono text-primary">{po.poNumber}</span>
                      <span>{po.status}</span>
                      <span className="font-mono">{formatNPR(po.totalCost)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
