import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createProduct,
  fetchCategories,
  fetchProductById,
  updateProduct,
} from '../services/catalogService';

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    brand: 'Swastik Interior',
    material: '',
    productType: 'standard',
    isActive: true,
    initialVariant: {
      sku: '',
      variantName: '',
      size: '',
      color: '',
      material: '',
      retailPrice: '',
      costPrice: '',
      weightKg: '',
    },
  });
  const [error, setError] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchCategories,
  });

  const { data: existingProduct, isLoading: loadingProduct } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => fetchProductById(id),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existingProduct) {
      setForm((prev) => ({
        ...prev,
        categoryId: String(existingProduct.categoryId),
        name: existingProduct.name,
        description: existingProduct.description || '',
        brand: existingProduct.brand || 'Swastik Interior',
        material: existingProduct.material || '',
        productType: existingProduct.productType || 'standard',
        isActive: existingProduct.isActive,
      }));
    }
  }, [existingProduct]);

  const mutation = useMutation({
    mutationFn: (payload) => (isEdit ? updateProduct(id, payload) : createProduct(payload)),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-product', id] });
      navigate(`/products/${saved.id}`);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Unable to save product');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!form.categoryId || form.name.trim().length < 2) {
      setError('Category and product name (at least 2 characters) are required.');
      return;
    }

    const payload = {
      categoryId: Number(form.categoryId),
      name: form.name.trim(),
      description: form.description.trim() || null,
      brand: form.brand.trim() || 'Swastik Interior',
      material: form.material.trim() || null,
      productType: form.productType,
      isActive: form.isActive,
    };

    if (!isEdit && form.initialVariant.sku.trim()) {
      if (!form.initialVariant.variantName.trim() || form.initialVariant.retailPrice === '') {
        setError('Initial variant requires Variant Name and Retail Price (NPR).');
        return;
      }
      payload.variants = [
        {
          sku: form.initialVariant.sku.trim(),
          variantName: form.initialVariant.variantName.trim(),
          size: form.initialVariant.size.trim() || null,
          color: form.initialVariant.color.trim() || null,
          material: form.initialVariant.material.trim() || null,
          retailPrice: Number(form.initialVariant.retailPrice),
          costPrice: form.initialVariant.costPrice !== '' ? Number(form.initialVariant.costPrice) : null,
          weightKg: form.initialVariant.weightKg !== '' ? Number(form.initialVariant.weightKg) : null,
        },
      ];
    }

    mutation.mutate(payload);
  };

  if (isEdit && loadingProduct) {
    return (
      <div className="font-body text-body-md text-on-surface-variant">Loading product...</div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link
          to="/products"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </Link>
      </div>

      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          {isEdit ? 'Edit Product' : 'Add New Product'}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {isEdit
            ? 'Update product attributes. Manage variants and images from the product details page.'
            : 'Create a product and optionally add its first SKU variant.'}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Product Name *</span>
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
            <span className="font-label text-label-md text-on-surface">Category *</span>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Product Type</span>
            <select
              value={form.productType}
              onChange={(e) => setForm((f) => ({ ...f, productType: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="standard">Standard</option>
              <option value="made_to_order">Made to Order</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Brand</span>
            <input
              type="text"
              value={form.brand}
              onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Primary Material</span>
            <input
              type="text"
              value={form.material}
              onChange={(e) => setForm((f) => ({ ...f, material: e.target.value }))}
              placeholder="e.g., Solid American Walnut"
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Description</span>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="rounded-sm border-outline text-primary focus:ring-primary"
            />
            <span className="font-label text-label-md text-on-surface">Active in Catalog</span>
          </label>
        </div>

        {!isEdit && (
          <div className="pt-4 border-t border-outline-variant flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Initial Variant (Optional)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">SKU</span>
                <input
                  type="text"
                  value={form.initialVariant.sku}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      initialVariant: { ...f.initialVariant, sku: e.target.value },
                    }))
                  }
                  placeholder="SI-SOF-001"
                  className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Variant Name</span>
                <input
                  type="text"
                  value={form.initialVariant.variantName}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      initialVariant: { ...f.initialVariant, variantName: e.target.value },
                    }))
                  }
                  placeholder="Three-seater, Natural Oak"
                  className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Retail Price (NPR)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.initialVariant.retailPrice}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      initialVariant: { ...f.initialVariant, retailPrice: e.target.value },
                    }))
                  }
                  placeholder="85000"
                  className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Size / Dimensions</span>
                <input
                  type="text"
                  value={form.initialVariant.size}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      initialVariant: { ...f.initialVariant, size: e.target.value },
                    }))
                  }
                  placeholder="220 x 90 x 80 cm"
                  className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
            </div>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="px-6 py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-charcoal-black transition-colors"
          >
            {mutation.isPending
              ? 'Saving...'
              : isEdit
                ? 'Save Product Changes'
                : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
