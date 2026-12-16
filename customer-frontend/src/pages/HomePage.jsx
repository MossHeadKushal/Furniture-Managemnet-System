import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import heroImage from '../assets/DeluxBed.jpeg';
import { WishlistButton } from '../components/WishlistButton';
import { useAuth } from '../context/AuthContext';
import { fetchCategories, fetchProducts, formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

function RevealSection({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const [slideIndex, setSlideIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  const b2bTarget =
    user?.businessStatus === 'approved'
      ? '/b2b'
      : user?.businessStatus
        ? '/business/status'
        : '/business/register';

  useEffect(() => {
    const updateVisible = () => {
      if (window.innerWidth < 640) setVisibleCount(1);
      else if (window.innerWidth < 1024) setVisibleCount(2);
      else setVisibleCount(4);
    };
    updateVisible();
    window.addEventListener('resize', updateVisible);
    return () => window.removeEventListener('resize', updateVisible);
  }, []);

  const { data: categories = [] } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  const { data: productsData } = useQuery({
    queryKey: ['home-featured-products'],
    queryFn: () => fetchProducts({ limit: 10, sort: 'newest' }),
  });

  const featuredProducts = (productsData?.products || []).slice(0, 10);
  const maxSlideIndex = Math.max(0, featuredProducts.length - visibleCount);
  const safeSlideIndex = Math.min(slideIndex, maxSlideIndex);

  useEffect(() => {
    if (maxSlideIndex <= 0 || isCarouselPaused) return undefined;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev >= maxSlideIndex ? 0 : prev + 1));
    }, 2500);

    return () => window.clearInterval(timer);
  }, [maxSlideIndex, isCarouselPaused, slideIndex]);

  const handlePrev = () => {
    setSlideIndex((prev) => (prev <= 0 ? maxSlideIndex : prev - 1));
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev >= maxSlideIndex ? 0 : prev + 1));
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-surface-container-low">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <p
                className="animate-fade-up font-label text-label-md text-primary tracking-wider uppercase"
                style={{ animationDelay: '0ms' }}
              >
                Swastik Interior • Solid Timber &amp; Bespoke Craft
              </p>
              <h1
                className="animate-fade-up font-display text-display-lg-mobile lg:text-display-lg text-on-surface"
                style={{ animationDelay: '100ms' }}
              >
                Furniture That Makes Your Space Feel Like Home.
              </h1>
              <p
                className="animate-fade-up font-body text-body-lg text-on-surface-variant max-w-prose"
                style={{ animationDelay: '200ms' }}
              >
                Handcrafted solid walnut and white oak furniture designed for modern Nepalese
                residences, hospitality venues, and architectural workspaces.
              </p>
              <div
                className="animate-fade-up flex flex-wrap items-center gap-4 pt-2"
                style={{ animationDelay: '300ms' }}
              >
                <Link
                  to="/products"
                  className="btn-sweep inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full border border-primary font-label text-label-lg"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={b2bTarget}
                  className="btn-sweep-secondary inline-flex items-center justify-center gap-2 px-6 py-3 bg-surface-container-low text-primary rounded-full border border-primary font-label text-label-lg"
                >
                  <span>B2B / Wholesale</span>
                </Link>
              </div>
            </div>

            {/* Hero Showcase Image */}
            <div className="lg:col-span-5 animate-fade-up" style={{ animationDelay: '200ms' }}>
              <div className="rounded-lg overflow-hidden border border-outline-variant shadow-sm bg-surface">
                <img
                  src={heroImage}
                  alt="Swastik Interior handcrafted furniture showcase"
                  className="w-full h-[320px] lg:h-[380px] object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      {categories.length > 0 && (
        <section className="py-12">
          <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-headline text-headline-md text-on-surface">Shop by Category</h2>
              <Link to="/products" className="font-label text-label-md text-primary hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.slice(0, 10).map((cat) => {
                const imgUrl = formatImageUrl(cat.imageUrl);
                return (
                  <Link
                    key={cat.id}
                    to={`/products?category=${cat.slug}`}
                    className="group bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden hover:border-primary hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div className="aspect-[4/3] bg-surface-container border-b border-outline-variant overflow-hidden">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={cat.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-headline text-title-md text-on-surface-variant px-2 text-center">
                          {cat.name}
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 flex flex-col gap-0.5">
                      <span className="font-title text-title-md text-on-surface group-hover:text-primary transition-colors">
                        {cat.name}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {cat.productCount} piece(s)
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </RevealSection>
        </section>
      )}

      {/* Featured Products Slideshow (up to 10 products) */}
      {featuredProducts.length > 0 && (
        <section className="py-12 bg-surface-container-low">
          <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Featured Collection
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                  Showing up to {featuredProducts.length} curated pieces
                </p>
              </div>
              <div className="flex items-center gap-3">
                {featuredProducts.length > visibleCount && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous featured products"
                      className="btn-sweep-secondary w-9 h-9 rounded-full border border-outline-variant bg-surface flex items-center justify-center text-on-surface hover:border-primary"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next featured products"
                      className="btn-sweep-secondary w-9 h-9 rounded-full border border-outline-variant bg-surface flex items-center justify-center text-on-surface hover:border-primary"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <Link
                  to="/products"
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Browse Catalog →
                </Link>
              </div>
            </div>

            <div
              className="overflow-hidden"
              onMouseEnter={() => setIsCarouselPaused(true)}
              onMouseLeave={() => setIsCarouselPaused(false)}
            >
              <div
                className="flex transition-transform duration-700 ease-in-out"
                style={{
                  transform: `translateX(-${(safeSlideIndex * 100) / visibleCount}%)`,
                }}
              >
                {featuredProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="shrink-0 px-2.5"
                    style={{ width: `${100 / visibleCount}%` }}
                  >
                    <article className="group h-full bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col justify-between hover:border-primary/50 hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                      <div>
                        <div className="relative">
                          <WishlistButton productId={prod.id} />
                          <Link
                            to={`/products/${prod.slug}`}
                            className="block aspect-[4/3] bg-surface-container border-b border-outline-variant overflow-hidden"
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
                        <div className="p-4 flex flex-col gap-1">
                          <Link
                            to={`/products/${prod.slug}`}
                            className="font-title text-title-md text-on-surface hover:text-primary transition-colors"
                          >
                            {prod.name}
                          </Link>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {prod.material || prod.categoryName}
                          </p>
                        </div>
                      </div>
                      <div className="p-4 pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                        <span className="font-title text-[18px] font-bold text-on-surface tabular-nums whitespace-nowrap">
                          {prod.minPrice !== null ? formatNPR(prod.minPrice) : 'Price on request'}
                        </span>
                        <Link
                          to={`/products/${prod.slug}`}
                          className="btn-sweep-secondary px-3.5 py-1.5 rounded-full border border-outline-variant font-label text-[16px] font-semibold text-primary hover:border-primary whitespace-nowrap shrink-0"
                        >
                          View
                        </Link>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            </div>

            {maxSlideIndex > 0 && (
              <div className="flex items-center justify-center gap-1.5 mt-6">
                {Array.from({ length: maxSlideIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${safeSlideIndex === idx
                        ? 'w-6 bg-primary'
                        : 'w-2 bg-outline-variant hover:bg-primary/50'
                      }`}
                  />
                ))}
              </div>
            )}
          </RevealSection>
        </section>
      )}

      {/* Value Pillars (Enhanced UI) */}
      <section className="py-14">
        <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: '10-Year Structural Warranty',
              desc: 'Kiln-dried hardwood joinery engineered for generations of daily use.',
              tag: 'Guaranteed Craft',
            },
            {
              icon: Truck,
              title: 'White-Glove Placement',
              desc: 'Scheduled delivery and in-room assembly across major cities.',
              tag: 'Careful Delivery',
            },
            {
              icon: CheckCircle2,
              title: 'Transparent NPR Pricing',
              desc: 'Retail and B2B wholesale tiers priced clearly in Nepalese Rupees.',
              tag: 'Direct Value',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="group p-7 bg-surface-container-low border border-outline-variant rounded-lg shadow-sm hover:shadow-md hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-lg bg-primary-container/60 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors duration-300">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-mono text-mono-sm text-primary/80 uppercase tracking-wider">
                    {pillar.tag}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {pillar.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </RevealSection>
      </section>
    </div>
  );
}
