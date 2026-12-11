import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchCategories, fetchProducts, formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categorySlug, setCategorySlug] = useState(initialCategory);
  const [material, setMaterial] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [productType, setProductType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'public-products',
      { search, categorySlug, material, minPrice, maxPrice, productType, sort, page },
    ],
    queryFn: () =>
      fetchProducts({
        search: search || undefined,
        categorySlug: categorySlug || undefined,
        material: material || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        productType: productType || undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const products = data?.products || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const selectCategory = (slug) => {
    setCategorySlug(slug);
    setPage(1);
    if (slug) {
      setSearchParams({ category: slug });
    } else {
      setSearchParams({});
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategorySlug('');
    setMaterial('');
    setMinPrice('');
    setMaxPrice('');
    setProductType('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Header & Search */}
      <div className="flex flex-col gap-6 pb-8 border-b border-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <nav className="font-body text-body-sm text-on-surface-variant mb-2">
              <Link to="/" className="hover:text-primary">
                Home
              </Link>{' '}
              / <span className="text-on-surface">Furniture Catalog</span>
            </nav>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              All Furniture
            </h1>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by piece, wood, or SKU..."
              className="w-full pl-9 pr-4 py-2.5 bg-surface-container-low border border-outline-variant rounded text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectCategory('')}
            className={`px-4 py-2 rounded font-label text-label-md transition-colors ${
              categorySlug === ''
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            All Pieces
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`px-4 py-2 rounded font-label text-label-md transition-colors ${
                categorySlug === cat.slug
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filters + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        <aside className="lg:col-span-3">
          <div className="bg-surface-container-low border border-outline-variant rounded p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="font-title text-title-md text-on-surface">Filters</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="font-label text-label-sm text-primary hover:underline"
              >
                Reset All
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-on-surface">Price Range (NPR)</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                />
              </div>
            </div>

            <label className="flex flex-col gap-2 pt-3 border-t border-outline-variant">
              <span className="font-label text-label-md text-on-surface">Material</span>
              <input
                type="text"
                placeholder="e.g., Walnut, Oak"
                value={material}
                onChange={(e) => {
                  setMaterial(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-2 pt-3 border-t border-outline-variant">
              <span className="font-label text-label-md text-on-surface">Product Type</span>
              <select
                value={productType}
                onChange={(e) => {
                  setProductType(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
              >
                <option value="">All Types</option>
                <option value="standard">Standard</option>
                <option value="made_to_order">Made to Order</option>
              </select>
            </label>
          </div>
        </aside>

        <div className="lg:col-span-9 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-low border border-outline-variant rounded px-4 py-3">
            <p className="font-body text-body-md text-on-surface-variant tabular-nums">
              Showing {products.length} of {pagination.total} piece(s)
            </p>
            <label className="flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-variant">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="bg-surface border border-outline-variant rounded px-3 py-1.5 font-body text-body-sm"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </label>
          </div>

          {isLoading ? (
            <div className="py-12 text-center font-body text-body-md text-on-surface-variant">
              Loading catalog...
            </div>
          ) : isError ? (
            <div className="p-6 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-md">
              Failed to load products from the backend API.
            </div>
          ) : products.length === 0 ? (
            <div className="p-10 text-center bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface-variant">
              No furniture pieces match your filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((prod) => (
                <article
                  key={prod.id}
                  className="bg-surface-container-low border border-outline-variant rounded overflow-hidden flex flex-col justify-between hover:border-primary transition-colors"
                >
                  <div>
                    <Link
                      to={`/products/${prod.slug}`}
                      className="block aspect-[4/3] bg-surface-container border-b border-outline-variant overflow-hidden"
                    >
                      {prod.primaryImage ? (
                        <img
                          src={formatImageUrl(prod.primaryImage)}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-headline text-headline-sm text-on-surface-variant">
                          {prod.categoryName}
                        </div>
                      )}
                    </Link>
                    <div className="p-4 flex flex-col gap-1.5">
                      <span className="font-mono text-mono-sm text-on-surface-variant uppercase">
                        {prod.categoryName}
                      </span>
                      <Link
                        to={`/products/${prod.slug}`}
                        className="font-title text-title-md text-on-surface hover:text-primary"
                      >
                        {prod.name}
                      </Link>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {prod.material || prod.brand}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {prod.minPrice !== null ? formatNPR(prod.minPrice) : 'Price on request'}
                    </span>
                    <Link
                      to={`/products/${prod.slug}`}
                      className="px-3.5 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-charcoal-black"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 border border-outline-variant rounded font-label text-label-md disabled:opacity-50"
              >
                Previous
              </button>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 border border-outline-variant rounded font-label text-label-md disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
