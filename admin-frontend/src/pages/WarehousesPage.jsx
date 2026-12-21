import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import {
  createWarehouse,
  fetchWarehouses,
  updateWarehouse,
} from '../services/inventoryPricingService';

const emptyForm = {
  name: '',
  code: '',
  address: '',
  city: '',
  phone: '',
  isActive: true,
};

export function WarehousesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ['admin-warehouses'],
    queryFn: fetchWarehouses,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateWarehouse(editingId, payload) : createWarehouse(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-warehouses'] });
      setFeedback({
        type: 'success',
        text: editingId ? 'Warehouse updated.' : 'Warehouse created.',
      });
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save warehouse',
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }) => updateWarehouse(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-warehouses'] }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    saveMutation.mutate({
      name: form.name.trim(),
      code: form.code.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      phone: form.phone.trim() || null,
      isActive: form.isActive,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Warehouse Management</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Create and manage storage locations, status, and warehouse stock levels.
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
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
            {editingId ? 'Edit Warehouse' : 'Add Warehouse'}
          </h2>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Warehouse Name *</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Kathmandu Central Warehouse"
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Code *</span>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="KTM-01"
              className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">City *</span>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="Kathmandu"
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Address *</span>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Balaju Industrial Estate"
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Phone</span>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-md"
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="rounded-sm border-outline text-primary focus:ring-primary"
            />
            <span className="font-label text-label-md text-on-surface">Active</span>
          </label>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Update Warehouse' : 'Create Warehouse'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="px-4 py-2.5 border border-outline-variant rounded font-label text-label-md"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 overflow-hidden">
          {isLoading ? (
            <div className="bg-surface-container-low rounded-xl p-6 font-body text-body-md text-on-surface-variant">
              Loading warehouses...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-3">
                <thead className="bg-surface border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Warehouse
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Stock
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-sm">
                  {warehouses.map((wh) => (
                    <tr
                      key={wh.id}
                      className="bg-surface-container-low hover:bg-surface-container transition-colors [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                    >
                      <td className="px-4 py-3">
                        <p className="font-title text-title-md text-on-surface">{wh.name}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          {wh.code} • {wh.city}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm tabular-nums">
                        {wh.totalAvailableQty} avail / {wh.totalPhysicalQty} phys
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleActiveMutation.mutate({ id: wh.id, isActive: !wh.isActive })
                          }
                        >
                          <StatusBadge variant={wh.isActive ? 'success' : 'neutral'}>
                            {wh.isActive ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/inventory?warehouseId=${wh.id}`}
                            className="px-2.5 py-1 border border-outline-variant rounded font-label text-label-sm hover:border-primary"
                          >
                            View Stock
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(wh.id);
                              setForm({
                                name: wh.name,
                                code: wh.code,
                                address: wh.address,
                                city: wh.city,
                                phone: wh.phone || '',
                                isActive: wh.isActive,
                              });
                            }}
                            className="p-1.5 border border-outline-variant rounded hover:border-primary"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {warehouses.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-on-surface-variant">
                        No warehouses created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
