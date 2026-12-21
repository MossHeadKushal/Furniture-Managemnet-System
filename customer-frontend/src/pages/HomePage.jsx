import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import heroImage from '../assets/DeluxBed.jpeg';
import asianLogo from '../assets/partners/asian.png';
import biratnagarFcLogo from '../assets/partners/biratnagarfc.png';
import himalayanBankLogo from '../assets/partners/himalayanbank.png';
import himalayanLifeLogo from '../assets/partners/himalayanlife.png';
import hotelSwagatamLogo from '../assets/partners/hotelswagatam.png';
import immigrationLogo from '../assets/partners/immigration.png';
import necoLogo from '../assets/partners/neco.png';
import nobelLogo from '../assets/partners/nobel.png';
import pathaoLogo from '../assets/partners/pathao.png';
import udhyogLogo from '../assets/partners/udhyog.png';
import { ShopByCategorySection } from '../components/ShopByCategorySection';
import { WishlistButton } from '../components/WishlistButton';
import { useAuth } from '../context/AuthContext';
import { fetchProducts, formatImageUrl } from '../services/catalogService';
import { formatNPR } from '../utils/formatCurrency';

const PARTNERS = [
  { name: 'Pathao Nepal', logo: pathaoLogo },
  { name: 'Himalayan Bank Limited', logo: himalayanBankLogo },
  { name: 'Asian Thai Foods', logo: asianLogo },
  { name: 'Himalayan Life Insurance', logo: himalayanLifeLogo },
  { name: 'Neco Insurance Company', logo: necoLogo },
  { name: 'Biratnagar City FC', logo: biratnagarFcLogo },
  { name: 'Hotel Swagatam', logo: hotelSwagatamLogo },
  { name: 'Immigration Department', logo: immigrationLogo },
  { name: 'Nobel Medical College & Teaching Hospital', logo: nobelLogo },
  { name: 'Morang Udhyog Byapaar Sangh', logo: udhyogLogo },
];

const TESTIMONIALS = [
  {
    quote:
      '"Swastik Interiors transformed our living room into a masterpiece. The attention to detail, quality of materials, and craftsmanship exceeded all our expectations. Every piece tells a story of elegance."',
    badge: 'High Quality',
    name: 'Priya Sharma',
    role: 'Interior Designer',
    city: 'Kathmandu',
  },
  {
    quote:
      '"We are absolutely thrilled with our new dining set. It\'s elegant, comfortable, and has become the heart of our home where family gatherings feel truly special."',
    badge: 'Perfect Design',
    name: 'Rajesh Thapa',
    role: 'Architect',
    city: 'Pokhara',
  },
  {
    quote:
      '"The custom wardrobe perfectly fits our space and needs. The team was incredibly professional, and the delivery process was seamless from start to finish."',
    badge: 'Seamless Service',
    name: 'Sita Gautam',
    role: 'Homeowner',
    city: 'Lalitpur',
  },
  {
    quote:
      '"Outstanding craftsmanship and modern design aesthetics. Our office space has been completely transformed with their contemporary furniture collection. Highly recommended!"',
    badge: 'Pure Excellence',
    name: 'Arjun Khadka',
    role: 'Business Owner',
    city: 'Bhaktapur',
  },
  {
    quote:
      '"The bedroom suite we ordered is absolutely stunning. The rich textures and premium finishes have elevated our entire home\'s aesthetic. Worth every penny!"',
    badge: 'Premium Quality',
    name: 'Kamala Thapa',
    role: 'Fashion Designer',
    city: 'Chitwan',
  },
];

const HOMEPAGE_STATS = [
  { target: 2500, decimals: 0, suffix: '+', label: 'Happy Families', fallback: '2,500+' },
  { target: 98, decimals: 0, suffix: '%', label: 'Satisfaction Rate', fallback: '98%' },
  { target: 15, decimals: 0, suffix: '+', label: 'Years Experience', fallback: '15+' },
  { target: 4.9, decimals: 1, suffix: '', label: 'Average Rating', fallback: '4.9' },
];

function AnimatedStatNumber({ target, decimals = 0, suffix = '', delayMs = 0, reducedMotion }) {
  const ref = useRef(null);
  const [displayValue, setDisplayValue] = useState(0);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) return undefined;

    const el = ref.current;
    if (!el) return undefined;

    let rafId = null;
    let timeoutId = null;

    const startAnimation = () => {
      const duration = 1500;
      const startTime = performance.now();

      const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(target * eased);

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setDisplayValue(target);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStartedRef.current) {
          hasStartedRef.current = true;
          timeoutId = window.setTimeout(startAnimation, delayMs);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, delayMs, reducedMotion]);

  const effectiveValue = reducedMotion ? target : displayValue;
  const formatted =
    decimals > 0
      ? effectiveValue.toFixed(decimals)
      : Math.round(effectiveValue).toLocaleString('en-US');

  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}

const FAQS = [
  {
    num: '01',
    q: 'What factors influence interior design investment for luxury residential projects?',
    a: [
      'Interior design investments are influenced by multiple sophisticated factors including project scope and complexity, spatial requirements, premium material selections, bespoke furniture procurement, and desired timeline flexibility.',
      'Our residential projects encompass everything from elegant room refreshes to complete luxury home transformations. We provide comprehensive investment breakdowns covering initial design consultation, detailed 3D visualization services, curated furniture selection, and white-glove installation management.',
    ],
  },
  {
    num: '02',
    q: 'How long does a typical luxury design project timeline take?',
    a: [
      'Project timelines vary based on scope and complexity. Elegant single room makeovers typically require 2-4 weeks, while comprehensive luxury home transformations span 6-12 weeks.',
      'Our meticulous process includes initial design consultation (1 week), creative development with detailed 3D previews (2-3 weeks), curated furniture selection and premium procurement (2-4 weeks), and professional installation management (1-2 weeks).',
    ],
  },
  {
    num: '03',
    q: 'What interior design services do you offer for small spaces?',
    a: [
      'We specialize in maximizing small spaces through smart furniture selection, multi-functional pieces, and space-saving solutions. Our small space services include studio apartment design, compact home offices, efficient storage solutions, and creative room layouts.',
      'We use 3D design software to visualize space optimization before implementation, ensuring every square foot is utilized effectively while maintaining style and comfort.',
    ],
  },
  {
    num: '04',
    q: 'Do you provide 3D previews and virtual design consultations?',
    a: [
      'Yes, we provide comprehensive 3D previews for all projects using advanced design software. Our virtual consultations include detailed 3D renderings, material samples, color schemes, and furniture placement.',
      'This allows you to visualize your space transformation before any purchases or changes are made. We also offer virtual design consultations via video calls for remote clients, making our services accessible nationwide.',
    ],
  },
  {
    num: '05',
    q: 'How do you handle furniture selection and procurement?',
    a: [
      'Our furniture selection process combines your style preferences with our expert knowledge of quality, durability, and design trends. We source from trusted manufacturers and artisans, offering options from budget-friendly to luxury pieces.',
      'Our procurement services include furniture ordering, delivery coordination, quality inspection, and professional installation. We handle all logistics so you can focus on enjoying your transformed space.',
    ],
  },
  {
    num: '06',
    q: 'What makes Swastik Interiors different from other design companies?',
    a: [
      'Swastik Interiors combines traditional craftsmanship with modern design innovation. Our Janaki Legacy collection represents our commitment to timeless quality and attention to detail.',
      'We offer personalized service, transparent pricing, comprehensive 3D design previews, and end-to-end project management. With over 15 years of experience and 98% client satisfaction, we deliver exceptional results that exceed expectations while respecting your budget and timeline.',
    ],
  },
  {
    num: '07',
    q: 'Do you offer post-completion support and warranty services?',
    a: [
      'Absolutely! We provide comprehensive post-completion support including a 1-year warranty on all our work, furniture maintenance guidance, and seasonal touch-up services.',
      'Our client support team is available for any questions or adjustments needed after project completion. We also offer annual design refresh consultations to keep your space updated with current trends while maintaining its timeless appeal.',
    ],
  },
];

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
      className={`transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        } ${className}`}
    >
      {children}
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [slideIndex, setSlideIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [isTestimonialsPaused, setIsTestimonialsPaused] = useState(false);
  const [openFaq, setOpenFaq] = useState('01');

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

  const testimonialVisibleCount = visibleCount >= 4 ? 3 : visibleCount;

  useEffect(() => {
    if (isTestimonialsPaused || prefersReducedMotion) return undefined;

    const timer = window.setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 4000);

    return () => window.clearInterval(timer);
  }, [isTestimonialsPaused, prefersReducedMotion]);

  const visibleTestimonials = Array.from({ length: testimonialVisibleCount }).map(
    (_, offset) => TESTIMONIALS[(testimonialIdx + offset) % TESTIMONIALS.length]
  );

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-[#FDEBD6] via-[#FFF6EC] to-white min-h-[calc(100vh-5rem)] flex items-center">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <p
                className="animate-fade-up font-label text-[14px] font-semibold text-primary tracking-[0.14em] uppercase"
                style={{ animationDelay: '0ms' }}
              >
                Swastik Interiors
              </p>
              <h1
                className="animate-fade-up font-display text-[44px] sm:text-[56px] lg:text-[68px] leading-[1.05] tracking-[-0.02em] text-on-surface"
                style={{ animationDelay: '100ms' }}
              >
                Crafting Timeless Interiors
              </h1>
              <p
                className="animate-fade-up font-body text-[18px] lg:text-[20px] text-on-surface-variant max-w-prose"
                style={{ animationDelay: '200ms' }}
              >
                Premium furniture &amp; design solutions
              </p>
              <div
                className="animate-fade-up flex flex-wrap items-center gap-4 pt-2"
                style={{ animationDelay: '300ms' }}
              >
                <Link
                  to="/products"
                  className="btn-sweep inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-primary text-on-primary rounded-full font-label text-[16px] font-semibold shadow-sm"
                >
                  <span>Explore Collections</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={b2bTarget}
                  className="btn-sweep-secondary inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-transparent text-primary rounded-full ring-1 ring-primary/45 font-label text-[16px] font-semibold"
                >
                  <span>B2B / Wholesale</span>
                </Link>
              </div>
            </div>

            {/* Hero Showcase Image */}
            <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '200ms' }}>
              <div className="animate-float-slow rounded-2xl overflow-hidden shadow-lg bg-surface">
                <img
                  src={heroImage}
                  alt="Swastik Interior handcrafted furniture showcase"
                  className="w-full h-[360px] sm:h-[440px] lg:h-[520px] object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Heritage / Janaki Legacy */}
      {/* <section className="py-14 bg-pure-white">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 lg:p-12 rounded-2xl bg-gradient-to-br from-[#FDEBD6]/55 via-[#FFF8F0] to-white border border-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 flex flex-col gap-5"
            >
              <div>
                <p className="font-label text-label-sm uppercase tracking-widest text-primary font-semibold">
                  Our Heritage
                </p>
                <h2 className="font-headline text-headline-md lg:text-headline-lg text-on-surface mt-1">
                  Janaki Legacy
                </h2>
              </div>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                For generations, the Janaki Legacy has been synonymous with exceptional craftsmanship
                and timeless design. Our heritage piece represents the perfect blend of traditional
                artistry and contemporary elegance, crafted with the same dedication and attention to
                detail that has defined our family&apos;s commitment to quality.
              </p>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                This signature collection embodies the spirit of our founders – where every curve,
                every joint, and every finish tells a story of passion, precision, and the pursuit of
                perfection. Experience furniture that doesn&apos;t just furnish your space, but
                enriches your life with beauty that lasts for generations.
              </p>
              <div className="pt-2">
                <Link
                  to="/products"
                  className="btn-sweep inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full border border-primary font-label text-label-md"
                >
                  <span>Discover the Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="rounded-xl overflow-hidden border border-outline-variant bg-pure-white shadow-sm">
                <img
                  src={heroImage}
                  alt="Janaki Legacy craftsmanship showcase"
                  className="w-full h-[280px] lg:h-[340px] object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section> */}

      {/* Shop by Category */}
      <ShopByCategorySection />

      {/* Featured Products Slideshow (up to 10 products) */}
      {featuredProducts.length > 0 && (
        <section className="py-14 lg:py-16 bg-surface-container-low">
          <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8 lg:mb-10">
              <div className="max-w-2xl flex flex-col gap-2">
                <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
                  Premium Selections
                </p>
                <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
                  Our Featured Collections
                </h2>
                <p className="font-body text-[16px] lg:text-[18px] text-on-surface-variant leading-relaxed">
                  Discover our carefully curated range of premium furniture designed to transform
                  your living spaces
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/products"
                  className="group inline-flex items-center gap-2 font-label text-[16px] font-semibold text-primary hover:text-secondary transition-colors w-fit"
                >
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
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
                    <article className="group h-full bg-surface-container-low border border-outline-variant rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col justify-between hover:border-primary/50 hover:shadow-md hover:-translate-y-1 transition-all duration-300">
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

      {/* Why Choose Us */}
      <section className="py-14 lg:py-16">
        <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 lg:mb-10 max-w-2xl mx-auto text-center flex flex-col gap-2">
            <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
              Why Choose Us
            </p>
            <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
              Excellence in Every Detail
            </h2>
            <p className="font-body text-[16px] lg:text-[18px] text-on-surface-variant leading-relaxed">
              Discover what makes Swastik Interiors the perfect choice for your home transformation
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Premium Quality',
                desc: 'Crafted with the finest materials for lasting beauty and comfort.',
                tag: 'Craftsmanship',
              },
              {
                icon: Truck,
                title: 'Modern Designs',
                desc: 'Stay ahead with contemporary aesthetics and innovative styles.',
                tag: 'Aesthetics',
              },
              {
                icon: CheckCircle2,
                title: 'Affordable Luxury',
                desc: 'High-end design without the premium price tag.',
                tag: 'Direct Value',
              },
            ].map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                  className="group p-7 bg-surface-container-low border border-outline-variant rounded-lg shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col gap-4 cursor-pointer"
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
                </motion.div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* Our Partners */}
      <section className="py-14 lg:py-16 bg-surface-container-low overflow-hidden">
        <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 lg:mb-10 text-center max-w-2xl mx-auto flex flex-col gap-2">
            <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
              Our Partners
            </p>
            <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
              Brands we&apos;ve worked with
            </h2>
          </div>
          <div className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-surface-container-low to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-surface-container-low to-transparent z-10" />
            <div className="animate-marquee gap-5 py-3">
              {[...PARTNERS, ...PARTNERS].map((partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  title={partner.name}
                  className="group shrink-0 w-[150px] h-[90px] sm:w-[180px] sm:h-[120px] p-4 rounded-2xl bg-pure-white border border-outline-variant flex items-center justify-center shadow-sm hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-md transition-all duration-300 cursor-pointer"
                >
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    loading="lazy"
                    className="max-h-[64px] sm:max-h-[80px] w-auto object-contain grayscale contrast-105 brightness-95 group-hover:grayscale-0 group-hover:contrast-100 group-hover:brightness-100 transition-all duration-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      if (e.currentTarget.nextElementSibling) {
                        e.currentTarget.nextElementSibling.style.display = 'block';
                      }
                    }}
                  />
                  <span className="hidden text-center font-title text-title-sm text-on-surface leading-tight">
                    {partner.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* Client Stories & Statistics */}
      <section className="py-14 lg:py-16">
        <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <div className="max-w-2xl mx-auto text-center flex flex-col gap-2">
            <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
              Client Stories
            </p>
            <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
              What Our Customers Say
            </h2>
            <p className="font-body text-[16px] lg:text-[18px] text-on-surface-variant leading-relaxed">
              Discover why over 2,500+ families trust Swastik Interiors to transform their homes
              into beautiful, functional spaces
            </p>
          </div>

          {/* Animated Testimonials Carousel */}
          <div
            className="flex flex-col gap-6"
            onMouseEnter={() => setIsTestimonialsPaused(true)}
            onMouseLeave={() => setIsTestimonialsPaused(false)}
          >
            <div className="relative">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={testimonialIdx}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, x: -28 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {visibleTestimonials.map((t) => (
                    <motion.div
                      key={t.name}
                      whileHover={prefersReducedMotion ? undefined : { y: -5 }}
                      className="group relative overflow-hidden p-6 bg-surface-container-low border border-outline-variant rounded-xl shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col justify-between gap-4 cursor-pointer"
                    >
                      <span className="pointer-events-none absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-primary to-secondary scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-secondary">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className="w-4 h-4 fill-current" />
                            ))}
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-primary-container/60 text-primary font-label text-[12px] font-semibold">
                            {t.badge}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-on-surface leading-relaxed">
                          {t.quote}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-outline-variant">
                        <p className="font-title text-title-md text-on-surface">{t.name}</p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {t.role} • {t.city}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Carousel Controls & Indicators */}
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() =>
                  setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                }
                className="w-10 h-10 rounded-full bg-pure-white border border-outline-variant text-on-surface hover:border-primary hover:bg-primary hover:text-on-primary transition-colors flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                {TESTIMONIALS.map((t, idx) => (
                  <button
                    key={t.name}
                    type="button"
                    aria-label={`View testimonial from ${t.name}`}
                    onClick={() => setTestimonialIdx(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${testimonialIdx === idx
                      ? 'w-7 bg-primary'
                      : 'w-2 bg-outline-variant hover:bg-primary/50'
                      }`}
                  />
                ))}
              </div>

              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
                className="w-10 h-10 rounded-full bg-pure-white border border-outline-variant text-on-surface hover:border-primary hover:bg-primary hover:text-on-primary transition-colors flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {HOMEPAGE_STATS.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="p-6 rounded-xl bg-surface-container-low border border-outline-variant text-center"
              >
                <p className="font-headline text-headline-lg text-primary tabular-nums">
                  <AnimatedStatNumber
                    target={stat.target}
                    decimals={stat.decimals}
                    suffix={stat.suffix}
                    delayMs={idx * 150}
                    reducedMotion={Boolean(prefersReducedMotion)}
                  />
                </p>
                <p className="font-label text-label-md text-on-surface-variant mt-1">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-14 lg:py-16 bg-surface-container-low">
        <RevealSection className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 lg:gap-10">
          <div className="max-w-2xl mx-auto text-center flex flex-col gap-2">
            <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
              Your Questions Answered
            </p>
            <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
              Frequently Asked Questions
            </h2>
            <p className="font-body text-[16px] lg:text-[18px] text-on-surface-variant leading-relaxed">
              Get expert answers to common questions about our interior design services, project
              timelines, and pricing structures
            </p>
          </div>

          <div className="max-w-4xl mx-auto w-full flex flex-col gap-4">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === item.num;
              return (
                <motion.div
                  key={item.num}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  className="bg-pure-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : item.num)}
                    className="w-full px-7 py-5 flex items-center justify-between gap-4 text-left hover:bg-surface-container-low/60 transition-colors"
                  >
                    <span className="flex items-center gap-4">
                      <span className="font-mono text-[16px] text-primary font-semibold shrink-0">
                        {item.num}
                      </span>
                      <span className="font-headline text-[18px] lg:text-[20px] font-semibold text-on-surface leading-snug">
                        {item.q}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-body"
                        initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-7 pb-6 pt-2 flex flex-col gap-3">
                          {item.a.map((para, pIdx) => (
                            <p
                              key={pIdx}
                              className="font-body text-[16px] lg:text-[18px] leading-[1.7] text-on-surface-variant"
                            >
                              {para}
                            </p>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl mx-auto w-full p-7 rounded-2xl bg-pure-white shadow-sm flex flex-wrap items-center justify-between gap-4"
          >
            <p className="font-headline text-[18px] lg:text-[20px] font-semibold text-on-surface">
              Still have questions? Our design experts are here to help!
            </p>
            <Link
              to="/contact"
              className="btn-sweep px-7 py-3 bg-primary text-on-primary rounded-full font-label text-[16px] font-semibold"
            >
              Get Free Consultation
            </Link>
          </motion.div>
        </RevealSection>
      </section>
    </div>
  );
}
