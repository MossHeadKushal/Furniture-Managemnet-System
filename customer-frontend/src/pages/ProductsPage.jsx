import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, ChevronUp, LayoutList, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { WishlistButton } from '../components/WishlistButton';
import { fetchCategories, fetchProducts, formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parseCategoryParam = (val) =>
    val
      ? val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategories, setSelectedCategories] = useState(() =>
    parseCategoryParam(searchParams.get('category'))
  );
  const [material, setMaterial] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [draftMinPrice, setDraftMinPrice] = useState('0');
  const [draftMaxPrice, setDraftMaxPrice] = useState('250000');
  const [productType, setProductType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [gridMode, setGridMode] = useState('3');

  const [catOpen, setCatOpen] = useState(true);
  const [showAllCats, setShowAllCats] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(true);

  useEffect(() => {
    const paramCats = parseCategoryParam(searchParams.get('category'));
    const paramSearch = searchParams.get('search') || '';
    setSelectedCategories(paramCats);
    setSearch(paramSearch);
    setPage(1);
  }, [searchParams]);

  const { data: categories = [] } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  const categoryQueryParam = selectedCategories.join(',');

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'public-products',
      { search, categorySlug: categoryQueryParam, material, minPrice, maxPrice, productType, sort, page },
    ],
    queryFn: () =>
      fetchProducts({
        search: search || undefined,
        categorySlug: categoryQueryParam || undefined,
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

  const toggleCategory = (slug) => {
    const next = slug
      ? selectedCategories.includes(slug)
        ? selectedCategories.filter((s) => s !== slug)
        : [...selectedCategories, slug]
      : [];

    setSelectedCategories(next);
    setPage(1);
    const nextParams = new URLSearchParams(searchParams);
    if (next.length > 0) {
      nextParams.set('category', next.join(','));
    } else {
      nextParams.delete('category');
    }
    setSearchParams(nextParams);
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setMaterial('');
    setMinPrice('');
    setMaxPrice('');
    setDraftMinPrice('0');
    setDraftMaxPrice('250000');
    setProductType('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const applyPriceFilter = () => {
    setMinPrice(draftMinPrice && Number(draftMinPrice) > 0 ? draftMinPrice : '');
    setMaxPrice(draftMaxPrice && Number(draftMaxPrice) < 250000 ? draftMaxPrice : '');
    setPage(1);
  };

  const visibleCategories = showAllCats ? categories : categories.slice(0, 6);

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Header */}
      <div className="flex flex-col gap-4 pb-6">
        <div>
          <nav className="font-body text-body-sm text-on-surface-variant mb-2">
            <Link to="/" className="hover:text-primary">
              Home
            </Link>{' '}
            / <span className="text-on-surface font-medium">Furniture Catalog</span>
          </nav>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            All Furniture
          </h1>
        </div>
      </div>

      {/* Filters + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <aside className="lg:col-span-3">
          <div className="bg-pure-white p-1 flex flex-col gap-5">
            {/* Categories Section */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                className="flex items-center justify-between w-full text-left"
              >
                <span className="font-title text-title-md text-on-surface">Categories</span>
                {catOpen ? (
                  <ChevronUp className="w-4 h-4 text-on-surface" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-on-surface" />
                )}
              </button>

              {catOpen && (
                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleCategory('')}
                    className="flex items-center gap-3 text-left py-1 group"
                  >
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                        selectedCategories.length === 0
                          ? 'bg-primary border-primary text-on-primary'
                          : 'bg-pure-white border-outline-variant group-hover:border-primary'
                      }`}
                    >
                      {selectedCategories.length === 0 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span className="font-body text-body-md text-on-surface font-medium">
                      All products
                    </span>
                  </button>

                  {visibleCategories.map((cat) => {
                    const active = selectedCategories.includes(cat.slug);
                    const imgUrl = formatImageUrl(cat.imageUrl);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.slug)}
                        className="flex items-center gap-3 text-left py-1 group"
                      >
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                            active
                              ? 'bg-primary border-primary text-on-primary'
                              : 'bg-pure-white border-outline-variant group-hover:border-primary'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={cat.name}
                            className="w-7 h-7 rounded object-cover border border-outline-variant shrink-0"
                          />
                        ) : (
                          <span className="w-7 h-7 rounded bg-surface-container border border-outline-variant shrink-0" />
                        )}
                        <span className="font-body text-body-md text-on-surface group-hover:text-primary transition-colors truncate">
                          {cat.name}{' '}
                          <span className="text-on-surface-variant">({cat.productCount})</span>
                        </span>
                      </button>
                    );
                  })}

                  {categories.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCats((s) => !s)}
                      className="flex items-center gap-1 font-label text-label-md text-primary hover:underline pt-1 w-fit"
                    >
                      <span>{showAllCats ? 'See less' : 'See more'}</span>
                      {showAllCats ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Furniture Type */}
            <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setTypeOpen((o) => !o)}
                className="flex items-center justify-between w-full text-left"
              >
                <span className="font-title text-title-md text-on-surface">Availability</span>
                {typeOpen ? (
                  <ChevronUp className="w-4 h-4 text-on-surface" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-on-surface" />
                )}
              </button>

              {typeOpen && (
                <div className="flex flex-col gap-2">
                  {[
                    { value: '', label: 'All Pieces' },
                    { value: 'standard', label: 'Ready to Ship' },
                    { value: 'made_to_order', label: 'Made to Order' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setProductType(opt.value);
                        setPage(1);
                      }}
                      className="flex items-center gap-2.5 text-left py-1"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          productType === opt.value
                            ? 'border-primary bg-primary'
                            : 'border-outline-variant'
                        }`}
                      >
                        {productType === opt.value && (
                          <span className="w-1.5 h-1.5 rounded-full bg-pure-white" />
                        )}
                      </span>
                      <span className="font-body text-body-md text-on-surface">{opt.label}</span>
                    </button>
                  ))}
                  <input
                    type="text"
                    placeholder="Material (e.g., Walnut, Oak)"
                    value={material}
                    onChange={(e) => {
                      setMaterial(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 px-3 py-2 bg-surface border border-outline-variant rounded-full text-body-sm text-on-surface"
                  />
                </div>
              )}
            </div>

            {/* Price Section */}
            <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setPriceOpen((o) => !o)}
                className="flex items-center justify-between w-full text-left"
              >
                <span className="font-title text-title-md text-on-surface">Price</span>
                {priceOpen ? (
                  <ChevronUp className="w-4 h-4 text-on-surface" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-on-surface" />
                )}
              </button>

              {priceOpen && (() => {
                const minVal = Math.max(0, Math.min(Number(draftMinPrice || 0), 250000));
                const maxVal = Math.max(minVal, Math.min(Number(draftMaxPrice || 250000), 250000));
                const leftPct = (minVal / 250000) * 100;
                const rightPct = 100 - (maxVal / 250000) * 100;
                return (
                  <div className="flex flex-col gap-3.5 pt-1">
                    <div className="relative h-6 flex items-center">
                      <div className="w-full h-1 bg-[#e5e0d8] rounded-full relative">
                        <div
                          className="absolute h-full bg-[#222222] rounded-full"
                          style={{ left: `${leftPct}%`, right: `${rightPct}%` }}
                        />
                      </div>
                      <input
                        type="range"
                        aria-label="Minimum price"
                        min={0}
                        max={250000}
                        step={5000}
                        value={minVal}
                        onChange={(e) => {
                          const next = Math.min(Number(e.target.value), maxVal);
                          setDraftMinPrice(String(next));
                        }}
                        className="price-range-input absolute inset-0 w-full"
                      />
                      <input
                        type="range"
                        aria-label="Maximum price"
                        min={0}
                        max={250000}
                        step={5000}
                        value={maxVal}
                        onChange={(e) => {
                          const next = Math.max(Number(e.target.value), minVal);
                          setDraftMaxPrice(String(next));
                        }}
                        className="price-range-input absolute inset-0 w-full"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-1 px-3.5 py-2.5 rounded-full bg-[#F4F4F4]">
                        <span className="font-label text-label-sm text-on-surface-variant">NPR</span>
                        <input
                          type="number"
                          min={0}
                          value={draftMinPrice}
                          onChange={(e) => setDraftMinPrice(e.target.value)}
                          className="no-input-chrome w-full bg-transparent text-right font-mono text-mono-sm text-on-surface focus:outline-none"
                        />
                      </div>
                      <span className="font-body text-body-sm text-on-surface-variant">to</span>
                      <div className="flex-1 flex items-center gap-1 px-3.5 py-2.5 rounded-full bg-[#F4F4F4]">
                        <span className="font-label text-label-sm text-on-surface-variant">NPR</span>
                        <input
                          type="number"
                          min={0}
                          value={draftMaxPrice}
                          onChange={(e) => setDraftMaxPrice(e.target.value)}
                          className="no-input-chrome w-full bg-transparent text-right font-mono text-mono-sm text-on-surface focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={applyPriceFilter}
                      className="btn-sweep w-full py-2.5 px-4 bg-primary text-on-primary rounded-full font-label text-label-md"
                    >
                      Apply price
                    </button>

                    {(selectedCategories.length > 0 || minPrice || maxPrice || productType || material || search) && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="font-label text-label-sm text-primary hover:underline text-center"
                      >
                        Reset all filters
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-pure-white py-1">
            <div className="relative w-full sm:max-w-lg">
              <Search className="w-[18px] h-[18px] text-primary absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by piece, wood, or SKU..."
                className="w-full pl-11 pr-5 py-3 bg-pure-white border border-[#7B3F00] rounded-full text-body-md text-on-surface focus:border-[#7B3F00] focus:ring-2 focus:ring-[#7B3F00]/20 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {/* Grid View Switcher (expands on hover) */}
              <div className="group/grid inline-flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Grid layout switcher"
                  className="inline-flex items-center gap-1 bg-pure-white rounded-full overflow-hidden max-w-0 opacity-0 pointer-events-none border border-transparent p-0 transition-all duration-300 ease-out group-hover/grid:max-w-[160px] group-hover/grid:opacity-100 group-hover/grid:pointer-events-auto group-hover/grid:border-outline-variant group-hover/grid:p-1 group-focus-within/grid:max-w-[160px] group-focus-within/grid:opacity-100 group-focus-within/grid:pointer-events-auto group-focus-within/grid:border-outline-variant group-focus-within/grid:p-1"
                >
                  {[
                    { id: '2', label: '2 columns', size: 2 },
                    { id: '3', label: '3 columns', size: 3 },
                    { id: '4', label: '4 columns', size: 4 },
                  ].map((opt) => {
                    const active = gridMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGridMode(opt.id)}
                        aria-label={opt.label}
                        title={opt.label}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          active
                            ? 'bg-charcoal-black text-pure-white'
                            : 'text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        <span
                          className="grid gap-[2px]"
                          style={{ gridTemplateColumns: `repeat(${opt.size}, minmax(0, 1fr))` }}
                        >
                          {Array.from({ length: opt.size * opt.size }).map((_, i) => (
                            <span
                              key={i}
                              className={`rounded-[1px] bg-current ${
                                opt.size === 2
                                  ? 'w-1.5 h-1.5'
                                  : opt.size === 3
                                    ? 'w-1 h-1'
                                    : 'w-[3px] h-[3px]'
                              }`}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setGridMode((m) => (m === 'list' ? '3' : 'list'))}
                  aria-label="List view"
                  title="List view (hover for grid options)"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    gridMode === 'list'
                      ? 'bg-charcoal-black text-pure-white border-charcoal-black'
                      : 'bg-pure-white text-on-surface border-outline-variant hover:border-primary'
                  }`}
                >
                  <LayoutList className="w-4 h-4" />
                </button>
              </div>

              <label className="flex items-center gap-2">
                <span className="font-label text-label-md text-on-surface-variant">Sort by:</span>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  className="bg-pure-white border border-outline-variant rounded-full px-3.5 py-1.5 font-body text-body-sm"
                >
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </label>
            </div>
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
            <div
              className={
                gridMode === 'list'
                  ? 'flex flex-col gap-4'
                  : gridMode === '2'
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-6'
                    : gridMode === '4'
                      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
                      : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
              }
            >
              {products.map((prod) => (
                <article
                  key={prod.id}
                  className={`group bg-surface-container-low border border-outline-variant rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] overflow-hidden flex hover:border-primary hover:shadow-md transition-all duration-300 ${
                    gridMode === 'list'
                      ? 'flex-col sm:flex-row sm:items-center justify-between'
                      : 'flex-col justify-between hover:-translate-y-1'
                  }`}
                >
                  <div className={gridMode === 'list' ? 'flex flex-col sm:flex-row sm:items-center flex-1 min-w-0' : ''}>
                    <div className={`relative ${gridMode === 'list' ? 'sm:w-56 shrink-0' : ''}`}>
                      <WishlistButton productId={prod.id} />
                      <Link
                        to={`/products/${prod.slug}`}
                        className={`block aspect-[4/3] bg-surface-container overflow-hidden ${
                          gridMode === 'list'
                            ? 'border-b sm:border-b-0 sm:border-r border-outline-variant h-full'
                            : 'border-b border-outline-variant'
                        }`}
                      >
                        {prod.primaryImage ? (
                          <img
                            src={formatImageUrl(prod.primaryImage)}
                            alt={prod.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-headline text-headline-sm text-on-surface-variant">
                            {prod.categoryName}
                          </div>
                        )}
                      </Link>
                    </div>
                    <div className="p-4 flex flex-col gap-1.5">
                      <span className="font-label text-[15px] font-bold tracking-wider text-[#7B3F00] uppercase">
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
                  <div
                    className={`p-3.5 flex items-center justify-between gap-2 ${
                      gridMode === 'list'
                        ? 'border-t sm:border-t-0 sm:border-l border-outline-variant sm:flex-col sm:items-end sm:justify-center sm:px-5 sm:gap-3 shrink-0'
                        : 'pt-3 border-t border-outline-variant flex-wrap'
                    }`}
                  >
                    <span className="font-title text-[16px] font-bold text-on-surface tabular-nums whitespace-nowrap">
                      {prod.minPrice !== null ? formatNPR(prod.minPrice) : 'Price on request'}
                    </span>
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
