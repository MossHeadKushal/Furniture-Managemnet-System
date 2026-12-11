import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../services/catalogService';

const emptyForm = {
  name: '',
  parentId: '',
  description: '',
  imageUrl: '',
  isActive: true,
  displayOrder: 0,
};

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchCategories,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateCategory(editingId, payload) : createCategory(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setFeedback({
        type: 'success',
        text: editingId ? 'Category updated successfully.' : 'Category created successfully.',
      });
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save category',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setFeedback({ type: 'success', text: 'Category deleted successfully.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete category',
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    if (form.name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Category name must be at least 2 characters.' });
      return;
    }
    saveMutation.mutate({
      name: form.name.trim(),
      parentId: form.parentId ? Number(form.parentId) : null,
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder) || 0,
    });
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      parentId: cat.parentId ? String(cat.parentId) : '',
      description: cat.description || '',
      imageUrl: cat.imageUrl || '',
      isActive: cat.isActive,
      displayOrder: cat.displayOrder || 0,
    });
    setFeedback({ type: '', text: '' });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Category Management</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Organize parent categories, subcategories, descriptions, and visibility.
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
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Category Name *</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Wooden Sofa"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Parent Category</span>
            <select
              value={form.parentId}
              onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="">None (Top-level category)</option>
              {categories
                .filter((c) => c.id !== editingId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Description</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Display Order</span>
              <input
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
                className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>

            <label className="flex items-center gap-2 pt-7 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="rounded-sm border-outline text-primary focus:ring-primary"
              />
              <span className="font-label text-label-md text-on-surface">Active</span>
            </label>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              <Plus className="w-4 h-4" />
              <span>
                {saveMutation.isPending
                  ? 'Saving...'
                  : editingId
                    ? 'Update Category'
                    : 'Create Category'}
              </span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="px-4 py-2.5 border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* List */}
        <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant rounded overflow-hidden">
          {isLoading ? (
            <div className="p-6 font-body text-body-md text-on-surface-variant">
              Loading categories...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Category
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Parent
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="px-4 py-3">
                        <p className="font-title text-title-md text-on-surface">{cat.name}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">{cat.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-on-surface-variant">
                        {cat.parentName || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge variant={cat.isActive ? 'success' : 'neutral'}>
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            aria-label={`Edit ${cat.name}`}
                            className="p-1.5 rounded border border-outline-variant text-on-surface hover:border-primary"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(cat.id)}
                            aria-label={`Delete ${cat.name}`}
                            className="p-1.5 rounded border border-outline-variant text-error hover:border-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
