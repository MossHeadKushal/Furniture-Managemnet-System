import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import {
  deleteProduct,
  fetchCategories,
  fetchProducts,
  formatImageUrl,
} from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isActive, setIsActive] = useState('all');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchCategories,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', { search, categoryId, isActive, page }],
    queryFn: () =>
      fetchProducts({
        search: search || undefined,
        categoryId: categoryId || undefined,
        isActive,
        page,
        limit: 10,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      setFeedback('Product deleted.');
    },
  });

  const products = data?.products || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Products</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage furniture catalog, variants, SKUs, and product imagery.
          </p>
        </div>
        <Link
          to="/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-full font-label text-label-md hover:bg-charcoal-black"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </Link>
      </div>

      {feedback && (
        <div className="p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="bg-surface-container-low border border-outline-variant rounded p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, material, SKU..."
            className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
        >
          <option value="all">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden">
        {isLoading ? (
          <div className="bg-surface-container-low rounded-xl p-6 font-body text-body-md text-on-surface-variant">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="bg-surface-container-low rounded-xl p-8 text-center font-body text-body-md text-on-surface-variant">
            No products match your filters.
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
                    Category
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Type
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Price (NPR)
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
                {products.map((prod) => (
                  <tr
                    key={prod.id}
                    className="bg-surface-container-low hover:bg-surface-container transition-colors [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        {prod.primaryImage ? (
                          <img
                            src={formatImageUrl(prod.primaryImage)}
                            alt={prod.name}
                            className="w-20 h-16 object-cover rounded-xl border border-outline-variant shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-16 rounded-xl bg-surface-container border border-outline-variant flex items-center justify-center font-label text-label-sm text-on-surface-variant shrink-0">
                            No Img
                          </div>
                        )}
                        <div>
                          <Link
                            to={`/products/${prod.id}`}
                            className="font-title text-title-md text-on-surface hover:text-primary"
                          >
                            {prod.name}
                          </Link>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {prod.variantCount} variant(s)
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-on-surface-variant">{prod.categoryName}</td>
                    <td className="px-5 py-4 font-mono text-mono-sm text-on-surface-variant">
                      {prod.productType}
                    </td>
                    <td className="px-5 py-4 font-mono text-mono-sm tabular-nums">
                      {prod.minPrice !== null ? formatNPR(prod.minPrice) : '—'}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge variant={prod.isActive ? 'success' : 'neutral'}>
                        {prod.isActive ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/products/${prod.id}`}
                          aria-label={`Manage ${prod.name}`}
                          className="p-2 rounded-lg border border-outline-variant text-on-surface hover:border-primary"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/products/${prod.id}/edit`}
                          aria-label={`Edit ${prod.name}`}
                          className="p-2 rounded-lg border border-outline-variant text-on-surface hover:border-primary"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(prod.id)}
                          aria-label={`Delete ${prod.name}`}
                          className="p-2 rounded-lg border border-outline-variant text-error hover:border-error"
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="font-body text-body-sm text-on-surface-variant">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 border border-outline-variant rounded font-label text-label-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 border border-outline-variant rounded font-label text-label-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
