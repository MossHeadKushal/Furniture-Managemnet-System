import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Plus, Star, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import {
  createVariant,
  deleteProductImage,
  deleteVariant,
  fetchProductById,
  formatImageUrl,
  updateProductImage,
  updateVariant,
  uploadProductImages,
} from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

const emptyVariant = {
  sku: '',
  variantName: '',
  size: '',
  color: '',
  material: '',
  retailPrice: '',
  costPrice: '',
  weightKg: '',
  isActive: true,
};

export function ProductDetailAdminPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantForm, setVariantForm] = useState(emptyVariant);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imageVariantId, setImageVariantId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: product, isLoading } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => fetchProductById(id),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-product', id] });
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
  };

  const variantMutation = useMutation({
    mutationFn: (payload) =>
      editingVariantId ? updateVariant(editingVariantId, payload) : createVariant(id, payload),
    onSuccess: () => {
      invalidate();
      setFeedback({
        type: 'success',
        text: editingVariantId ? 'Variant updated.' : 'Variant added.',
      });
      setEditingVariantId(null);
      setVariantForm(emptyVariant);
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Variant operation failed',
      });
    },
  });

  const deleteVariantMutation = useMutation({
    mutationFn: deleteVariant,
    onSuccess: () => {
      invalidate();
      setFeedback({ type: 'success', text: 'Variant deleted.' });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (formData) => uploadProductImages(id, formData),
    onSuccess: () => {
      invalidate();
      setSelectedFiles([]);
      setImageVariantId('');
      setFeedback({ type: 'success', text: 'Images uploaded successfully.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Image upload failed',
      });
    },
  });

  const setPrimaryMutation = useMutation({
    mutationFn: (imageId) => updateProductImage(id, imageId, { isPrimary: true }),
    onSuccess: invalidate,
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId) => deleteProductImage(id, imageId),
    onSuccess: () => {
      invalidate();
      setFeedback({ type: 'success', text: 'Image deleted.' });
    },
  });

  const handleVariantSubmit = (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    variantMutation.mutate({
      sku: variantForm.sku.trim(),
      variantName: variantForm.variantName.trim(),
      size: variantForm.size.trim() || null,
      color: variantForm.color.trim() || null,
      material: variantForm.material.trim() || null,
      retailPrice: Number(variantForm.retailPrice),
      costPrice: variantForm.costPrice !== '' ? Number(variantForm.costPrice) : null,
      weightKg: variantForm.weightKg !== '' ? Number(variantForm.weightKg) : null,
      isActive: variantForm.isActive,
    });
  };

  const handleImageUpload = (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    if (selectedFiles.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one image file.' });
      return;
    }
    const fd = new FormData();
    for (const file of selectedFiles) {
      fd.append('images', file);
    }
    if (imageVariantId) {
      fd.append('variantId', imageVariantId);
    }
    uploadMutation.mutate(fd);
  };

  if (isLoading) {
    return (
      <div className="font-body text-body-md text-on-surface-variant">Loading product...</div>
    );
  }

  if (!product) {
    return <div className="font-body text-body-md text-error">Product not found.</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/products"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </Link>
        <Link
          to={`/products/${product.id}/edit`}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-primary text-primary rounded font-label text-label-md hover:bg-primary-container"
        >
          <Pencil className="w-4 h-4" />
          <span>Edit Product Info</span>
        </Link>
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

      {/* Product Summary */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-headline text-headline-md text-on-surface">{product.name}</h1>
          <div className="flex items-center gap-2">
            <StatusBadge variant="neutral">{product.categoryName}</StatusBadge>
            <StatusBadge variant={product.isActive ? 'success' : 'neutral'}>
              {product.isActive ? 'Active' : 'Inactive'}
            </StatusBadge>
          </div>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">
          Slug: <span className="font-mono">{product.slug}</span> • Type:{' '}
          <span className="font-mono">{product.productType}</span> • Material:{' '}
          {product.material || '—'}
        </p>
        {product.description && (
          <p className="font-body text-body-md text-on-surface pt-2">{product.description}</p>
        )}
      </section>

      {/* Variant & SKU Management */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-5">
        <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
          Variant &amp; SKU Management
        </h2>

        <form onSubmit={handleVariantSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="SKU * (e.g., SI-SOF-01)"
            value={variantForm.sku}
            onChange={(e) => setVariantForm((v) => ({ ...v, sku: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm text-on-surface"
          />
          <input
            type="text"
            required
            placeholder="Variant Name * (e.g., 3-Seater Oak)"
            value={variantForm.variantName}
            onChange={(e) => setVariantForm((v) => ({ ...v, variantName: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
          />
          <input
            type="number"
            required
            min={0}
            step="0.01"
            placeholder="Retail Price (NPR) *"
            value={variantForm.retailPrice}
            onChange={(e) => setVariantForm((v) => ({ ...v, retailPrice: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm text-on-surface"
          />
          <input
            type="text"
            placeholder="Size (e.g., 220 x 90 x 80 cm)"
            value={variantForm.size}
            onChange={(e) => setVariantForm((v) => ({ ...v, size: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
          />
          <input
            type="text"
            placeholder="Color (e.g., Dark Walnut)"
            value={variantForm.color}
            onChange={(e) => setVariantForm((v) => ({ ...v, color: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
          />
          <input
            type="text"
            placeholder="Material (e.g., American Walnut)"
            value={variantForm.material}
            onChange={(e) => setVariantForm((v) => ({ ...v, material: e.target.value }))}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
          />
          <div className="sm:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={variantMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
            >
              <Plus className="w-4 h-4" />
              <span>
                {variantMutation.isPending
                  ? 'Saving...'
                  : editingVariantId
                    ? 'Update Variant'
                    : 'Add Variant'}
              </span>
            </button>
            {editingVariantId && (
              <button
                type="button"
                onClick={() => {
                  setEditingVariantId(null);
                  setVariantForm(emptyVariant);
                }}
                className="px-4 py-2 border border-outline-variant rounded font-label text-label-md"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-2.5">
            <thead className="bg-surface border-b border-outline-variant">
              <tr>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">SKU</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Variant
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Specs
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                  Retail Price
                </th>
                <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="font-body text-body-sm">
              {product.variants.map((v) => (
                <tr
                  key={v.id}
                  className="bg-surface [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                >
                  <td className="px-4 py-2.5 font-mono text-mono-sm text-primary">{v.sku}</td>
                  <td className="px-4 py-2.5 font-title text-title-md text-on-surface">
                    {v.variantName}
                  </td>
                  <td className="px-4 py-2.5 text-on-surface-variant">
                    {[v.size, v.color, v.material].filter(Boolean).join(' • ') || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-mono-sm tabular-nums">
                    {formatNPR(v.retailPrice)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVariantId(v.id);
                          setVariantForm({
                            sku: v.sku,
                            variantName: v.variantName,
                            size: v.size || '',
                            color: v.color || '',
                            material: v.material || '',
                            retailPrice: String(v.retailPrice),
                            costPrice: v.costPrice !== null ? String(v.costPrice) : '',
                            weightKg: v.weightKg !== null ? String(v.weightKg) : '',
                            isActive: v.isActive,
                          });
                        }}
                        className="p-1.5 rounded border border-outline-variant text-on-surface hover:border-primary"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVariantMutation.mutate(v.id)}
                        className="p-1.5 rounded border border-outline-variant text-error hover:border-error"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {product.variants.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-4 text-center text-on-surface-variant">
                    No variants added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Image Upload & Gallery */}
      <section className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-5">
        <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
          Product Images
        </h2>

        <form onSubmit={handleImageUpload} className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
            className="text-body-sm text-on-surface"
          />
          <select
            value={imageVariantId}
            onChange={(e) => setImageVariantId(e.target.value)}
            className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
          >
            <option value="">All Variants (General)</option>
            {product.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.variantName} ({v.sku})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={uploadMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
          >
            <Upload className="w-4 h-4" />
            <span>{uploadMutation.isPending ? 'Uploading...' : 'Upload Images'}</span>
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {product.images.map((img) => (
            <div
              key={img.id}
              className="border border-outline-variant rounded overflow-hidden bg-surface flex flex-col justify-between"
            >
              <img
                src={formatImageUrl(img.url)}
                alt={img.altText || product.name}
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-2.5 flex items-center justify-between gap-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setPrimaryMutation.mutate(img.id)}
                  className={`inline-flex items-center gap-1 font-label text-label-sm ${
                    img.isPrimary ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${img.isPrimary ? 'fill-primary' : ''}`} />
                  <span>{img.isPrimary ? 'Primary' : 'Set Primary'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteImageMutation.mutate(img.id)}
                  aria-label="Delete image"
                  className="text-error hover:opacity-80"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
