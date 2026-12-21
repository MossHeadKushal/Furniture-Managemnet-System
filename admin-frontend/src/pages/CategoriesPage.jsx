import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderTree, ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  formatImageUrl,
  updateCategory,
  uploadCategoryImage,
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
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchCategories,
  });

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const saveMutation = useMutation({
    mutationFn: async ({ payload, file }) => {
      const saved = editingId
        ? await updateCategory(editingId, payload)
        : await createCategory(payload);

      if (file) {
        const fd = new FormData();
        fd.append('image', file);
        return uploadCategoryImage(saved.id, fd);
      }
      return saved;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['public-categories'] });
      setFeedback({
        type: 'success',
        text: editingId ? 'Category updated successfully.' : 'Category created successfully.',
      });
      resetForm();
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
      queryClient.invalidateQueries({ queryKey: ['public-categories'] });
      setFeedback({ type: 'success', text: 'Category deleted successfully.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete category',
      });
    },
  });

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setImagePreview('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearSelectedImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    setForm((f) => ({ ...f, imageUrl: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    if (form.name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Category name must be at least 2 characters.' });
      return;
    }
    saveMutation.mutate({
      payload: {
        name: form.name.trim(),
        parentId: form.parentId ? Number(form.parentId) : null,
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        isActive: form.isActive,
        displayOrder: Number(form.displayOrder) || 0,
      },
      file: imageFile,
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
    setImageFile(null);
    setImagePreview(cat.imageUrl ? formatImageUrl(cat.imageUrl) : '');
    setFeedback({ type: '', text: '' });
  };

  const filteredCategories = categories.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.slug.toLowerCase().includes(search.toLowerCase())
  );

  const previewSrc = imagePreview || (form.imageUrl ? formatImageUrl(form.imageUrl) : '');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Category Management</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Organize furniture categories, upload category imagery, and control storefront visibility.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-body-sm font-label text-on-surface">
            Total: <span className="font-mono font-bold">{categories.length}</span>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-body-sm font-label text-success">
            Active:{' '}
            <span className="font-mono font-bold">
              {categories.filter((c) => c.isActive).length}
            </span>
          </div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-lg border border-outline-variant font-body text-body-sm ${
            feedback.type === 'success'
              ? 'bg-success-container text-on-success-container'
              : 'bg-error-container text-on-error-container'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded-lg p-6 flex flex-col gap-4 shadow-sm"
        >
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingId ? 'Edit Category' : 'Add Category'}
            </h2>
            {editingId && (
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                Editing #{editingId}
              </span>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Category Name *</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Wooden Sofa"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          {/* Category Image Upload */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface">Category Image</span>
            {previewSrc ? (
              <div className="relative rounded-lg border border-outline-variant overflow-hidden bg-surface">
                <img
                  src={previewSrc}
                  alt="Category preview"
                  className="w-full h-52 object-cover"
                />
                <button
                  type="button"
                  onClick={clearSelectedImage}
                  aria-label="Remove category image"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-charcoal-black/80 text-pure-white flex items-center justify-center hover:bg-error transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2.5 py-10 px-4 rounded-xl border-2 border-dashed border-outline-variant bg-surface hover:border-primary cursor-pointer transition-colors">
                <ImagePlus className="w-6 h-6 text-primary" />
                <div className="text-center">
                  <span className="font-label text-label-md text-primary block">
                    Click to upload category image
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    JPEG, PNG, or WebP (max 5MB)
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
            {previewSrc && (
              <label className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface font-label text-label-sm text-on-surface hover:border-primary cursor-pointer w-fit">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Change Image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Parent Category</span>
            <select
              value={form.parentId}
              onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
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
              placeholder="Short description shown on category pages..."
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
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
                className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>

            <label className="flex items-center gap-2.5 pt-7 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="rounded-sm border-outline text-primary focus:ring-primary w-4 h-4"
              />
              <span className="font-label text-label-md text-on-surface">Active on Storefront</span>
            </label>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-primary text-on-primary rounded-full font-label text-label-md hover:bg-charcoal-black transition-colors"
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
                onClick={resetForm}
                className="px-4 py-2.5 border border-outline-variant rounded-full font-label text-label-md text-on-surface hover:border-primary transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* List */}
        <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden shadow-sm">
          <div className="p-4 border-b border-outline-variant flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter categories..."
                className="w-full pl-9 pr-3 py-1.5 bg-surface border border-outline-variant rounded-md text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
            <span className="font-body text-body-sm text-on-surface-variant">
              {filteredCategories.length} categories
            </span>
          </div>

          {isLoading ? (
            <div className="p-6 font-body text-body-md text-on-surface-variant">
              Loading categories...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-8 text-center font-body text-body-md text-on-surface-variant">
              No categories found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2.5">
                <thead className="bg-surface border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Category
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Parent
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Products
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-md">
                  {filteredCategories.map((cat) => {
                    const imgUrl = formatImageUrl(cat.imageUrl);
                    return (
                      <tr
                        key={cat.id}
                        className={`transition-colors [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl ${
                          editingId === cat.id
                            ? 'bg-primary-container/25'
                            : 'bg-surface hover:bg-surface-container/60'
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={cat.name}
                                className="w-20 h-16 rounded-xl object-cover border border-outline-variant shrink-0"
                              />
                            ) : (
                              <div className="w-20 h-16 rounded-xl bg-surface border border-outline-variant flex items-center justify-center text-outline shrink-0">
                                <FolderTree className="w-5 h-5" />
                              </div>
                            )}
                            <div>
                              <p className="font-title text-title-md text-on-surface">{cat.name}</p>
                              <p className="font-mono text-mono-sm text-on-surface-variant">
                                {cat.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-on-surface-variant">
                          {cat.parentName || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-body-sm text-on-surface">
                          {cat.productCount || 0}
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
                              className="p-1.5 rounded-md border border-outline-variant text-on-surface hover:border-primary hover:bg-surface transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMutation.mutate(cat.id)}
                              aria-label={`Delete ${cat.name}`}
                              className="p-1.5 rounded-md border border-outline-variant text-error hover:border-error hover:bg-error-container/40 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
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
    </div>
  );
}
