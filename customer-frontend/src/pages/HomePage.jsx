import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, RefreshCw, ShieldCheck, Truck, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { fetchCategories, fetchProducts, formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

export function HomePage() {
  const { data, isLoading, isError, refetch, isFetching } = useHealthCheck();
  const isHealthy = data?.success && data?.data?.database?.status === 'connected';

  const { data: categories = [] } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  const { data: productsData } = useQuery({
    queryKey: ['home-featured-products'],
    queryFn: () => fetchProducts({ limit: 4, sort: 'newest' }),
  });

  const featuredProducts = productsData?.products || [];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <p className="font-label text-label-md text-primary tracking-wider uppercase">
                Swastik Interior • Solid Timber &amp; Bespoke Craft
              </p>
              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
                Furniture That Makes Your Space Feel Like Home.
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                Handcrafted solid walnut and white oak furniture designed for modern Nepalese
                residences, hospitality venues, and architectural workspaces.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded border border-primary hover:bg-charcoal-black font-label text-label-lg transition-colors"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/business/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-surface-container-low text-primary rounded border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
                >
                  <span>B2B / Wholesale</span>
                </Link>
              </div>
            </div>

            {/* System & API Connectivity Card */}
            <div className="lg:col-span-5">
              <div className="bg-surface border border-outline-variant rounded p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Platform Status
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Live Express API &amp; PostgreSQL verification
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low font-label text-label-sm text-on-surface hover:border-primary"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {isLoading ? (
                  <p className="font-body text-body-md text-on-surface-variant">
                    Checking backend connectivity...
                  </p>
                ) : isError ? (
                  <div className="flex flex-col gap-2">
                    <StatusBadge variant="error">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Backend Unreachable</span>
                    </StatusBadge>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Unable to reach {import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1'}/health
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-on-surface-variant">
                        API Service
                      </span>
                      <StatusBadge variant={isHealthy ? 'success' : 'warning'}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{data?.data?.service || 'swastik-interior-api'}</span>
                      </StatusBadge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-on-surface-variant">
                        PostgreSQL
                      </span>
                      <StatusBadge
                        variant={
                          data?.data?.database?.status === 'connected' ? 'success' : 'error'
                        }
                      >
                        <span>{data?.data?.database?.status || 'unknown'}</span>
                      </StatusBadge>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Configured Currency
                      </span>
                      <span className="font-mono text-mono-md text-on-surface">
                        {data?.data?.currency || 'NPR'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      {categories.length > 0 && (
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-headline text-headline-md text-on-surface">Shop by Category</h2>
              <Link to="/products" className="font-label text-label-md text-primary hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.slice(0, 10).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${cat.slug}`}
                  className="p-4 bg-surface-container-low border border-outline-variant rounded hover:border-primary transition-colors flex flex-col justify-between gap-2"
                >
                  <span className="font-title text-title-md text-on-surface">{cat.name}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {cat.productCount} piece(s)
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products from Backend API */}
      {featuredProducts.length > 0 && (
        <section className="py-12 bg-surface-container-low border-y border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-headline text-headline-md text-on-surface">Featured Collection</h2>
              <Link to="/products" className="font-label text-label-md text-primary hover:underline">
                Browse Catalog →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((prod) => (
                <article
                  key={prod.id}
                  className="bg-surface border border-outline-variant rounded overflow-hidden flex flex-col justify-between"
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
                    <div className="p-4 flex flex-col gap-1">
                      <Link
                        to={`/products/${prod.slug}`}
                        className="font-title text-title-md text-on-surface hover:text-primary"
                      >
                        {prod.name}
                      </Link>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {prod.material || prod.categoryName}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 pt-3 border-t border-outline-variant flex items-center justify-between">
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {prod.minPrice !== null ? formatNPR(prod.minPrice) : 'Price on request'}
                    </span>
                    <Link
                      to={`/products/${prod.slug}`}
                      className="font-label text-label-md text-primary hover:underline"
                    >
                      View
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Value Pillars */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-surface-container-low border border-outline-variant rounded flex flex-col gap-2">
            <ShieldCheck className="w-6 h-6 text-primary" />
            <h3 className="font-title text-title-md text-on-surface">10-Year Structural Warranty</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Kiln-dried hardwood joinery engineered for generations of daily use.
            </p>
          </div>
          <div className="p-6 bg-surface-container-low border border-outline-variant rounded flex flex-col gap-2">
            <Truck className="w-6 h-6 text-primary" />
            <h3 className="font-title text-title-md text-on-surface">White-Glove Placement</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Scheduled delivery and in-room assembly across major cities.
            </p>
          </div>
          <div className="p-6 bg-surface-container-low border border-outline-variant rounded flex flex-col gap-2">
            <CheckCircle2 className="w-6 h-6 text-primary" />
            <h3 className="font-title text-title-md text-on-surface">Transparent NPR Pricing</h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Retail and B2B wholesale tiers priced clearly in Nepalese Rupees.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
