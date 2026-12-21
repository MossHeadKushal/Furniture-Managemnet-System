import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  updateAddress,
} from '../services/shopService';

const emptyAddress = {
  label: 'Home',
  recipientName: '',
  phone: '',
  province: 'Bagmati',
  city: '',
  streetAddress: '',
  postalCode: '',
  isDefault: false,
};

export function AddressesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAddress);
  const [feedback, setFeedback] = useState('');

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: fetchAddresses,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateAddress(editingId, payload) : createAddress(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setFeedback(editingId ? 'Address updated.' : 'Address added.');
      setEditingId(null);
      setForm(emptyAddress);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setFeedback('Address deleted.');
    },
  });

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-headline text-headline-lg text-on-surface mb-6">Saved Addresses</h1>

      {feedback && (
        <div className="mb-6 p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(form);
          }}
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-3 h-fit"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
            {editingId ? 'Edit Address' : 'Add New Address'}
          </h2>

          <input
            type="text"
            required
            placeholder="Label (e.g., Home, Office)"
            value={form.label}
            onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <input
            type="text"
            required
            placeholder="Recipient Name *"
            value={form.recipientName}
            onChange={(e) => setForm((f) => ({ ...f, recipientName: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <input
            type="tel"
            required
            placeholder="Phone *"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Province"
              value={form.province}
              onChange={(e) => setForm((f) => ({ ...f, province: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
            <input
              type="text"
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Street Address *"
            value={form.streetAddress}
            onChange={(e) => setForm((f) => ({ ...f, streetAddress: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
          />
          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
              className="rounded-sm border-outline text-primary focus:ring-primary"
            />
            <span className="font-label text-label-sm text-on-surface">Set as default address</span>
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Update' : 'Save Address'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyAddress);
                }}
                className="px-4 py-2 border border-outline-variant rounded font-label text-label-md"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-4">
          {isLoading ? (
            <p className="font-body text-body-md text-on-surface-variant">Loading addresses...</p>
          ) : addresses.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded p-8 text-center font-body text-body-md text-on-surface-variant">
              No saved addresses yet.
            </div>
          ) : (
            addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-surface-container-low border border-outline-variant rounded p-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-title text-title-md text-on-surface">
                        {addr.label} — {addr.recipientName}
                      </span>
                      {addr.isDefault && <StatusBadge variant="success">Default</StatusBadge>}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      {addr.streetAddress}, {addr.city}
                      {addr.province ? `, ${addr.province}` : ''}
                    </p>
                    <p className="font-mono text-mono-sm text-on-surface-variant mt-0.5">
                      {addr.phone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(addr.id);
                      setForm({
                        label: addr.label,
                        recipientName: addr.recipientName,
                        phone: addr.phone,
                        province: addr.province || '',
                        city: addr.city,
                        streetAddress: addr.streetAddress,
                        postalCode: addr.postalCode || '',
                        isDefault: addr.isDefault,
                      });
                    }}
                    className="p-1.5 border border-outline-variant rounded hover:border-primary"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(addr.id)}
                    className="p-1.5 border border-outline-variant rounded text-error hover:border-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
