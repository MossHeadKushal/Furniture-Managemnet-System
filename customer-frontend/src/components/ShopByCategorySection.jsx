import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories, formatImageUrl } from '../services/catalogService';

function CategorySkeletonRow() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading categories"
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-pure-white border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm animate-pulse"
        >
          <div className="aspect-[4/3] bg-[#EFECE6]" />
          <div className="p-4 flex flex-col gap-2.5">
            <div className="h-5 w-2/3 rounded bg-[#EFECE6]" />
            <div className="flex items-center justify-between">
              <div className="h-4 w-20 rounded bg-[#F4F1EC]" />
              <div className="h-6 w-6 rounded-full bg-[#EFECE6]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShopByCategorySection() {
  const prefersReducedMotion = useReducedMotion();
  const [slideIndex, setSlideIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(5);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  useEffect(() => {
    const updateVisible = () => {
      if (window.innerWidth < 640) setVisibleCount(2);
      else if (window.innerWidth < 1024) setVisibleCount(3);
      else if (window.innerWidth < 1280) setVisibleCount(4);
      else setVisibleCount(5);
    };
    updateVisible();
    window.addEventListener('resize', updateVisible);
    return () => window.removeEventListener('resize', updateVisible);
  }, []);

  const {
    data: categories = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchCategories,
  });

  const activeCategories = useMemo(
    () => categories.filter((cat) => Number(cat.productCount || 0) > 0),
    [categories]
  );

  const maxSlideIndex = Math.max(0, activeCategories.length - visibleCount);
  const safeSlideIndex = Math.min(slideIndex, maxSlideIndex);

  useEffect(() => {
    if (maxSlideIndex <= 0 || isCarouselPaused) return undefined;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev >= maxSlideIndex ? 0 : prev + 1));
    }, 2500);

    return () => window.clearInterval(timer);
  }, [maxSlideIndex, isCarouselPaused, slideIndex]);

  return (
    <section aria-labelledby="shop-by-category-heading" className="py-14 lg:py-16 bg-pure-white">
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl flex flex-col gap-2">
            <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
              Curated Timber &amp; Craft
            </p>
            <h2
              id="shop-by-category-heading"
              className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface"
            >
              Shop by Category
            </h2>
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

        {/* Loading, Error, Empty, or Slideshow */}
        {isLoading ? (
          <CategorySkeletonRow />
        ) : isError ? (
          <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#E4DDD3] flex flex-wrap items-center justify-between gap-4">
            <p className="font-body text-body-md text-[#29231F]">
              Unable to load furniture categories right now.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-5 py-2 rounded-full bg-[#57301F] text-pure-white font-label text-label-md hover:bg-[#29231F] transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : activeCategories.length === 0 ? null : (
          <>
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
                {activeCategories.map((cat, idx) => {
                  const imgUrl = formatImageUrl(cat.imageUrl);
                  const count = Number(cat.productCount || 0);

                  return (
                    <motion.div
                      key={cat.id}
                      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.4,
                        delay: prefersReducedMotion ? 0 : Math.min(idx, 4) * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="shrink-0 px-2"
                      style={{ width: `${100 / visibleCount}%` }}
                    >
                      <Link
                        to={`/products?category=${cat.slug}`}
                        className="group h-full bg-pure-white border border-[#E8E1D7] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(41,35,31,0.04)] hover:border-[#B58A55] hover:shadow-[0_14px_30px_rgba(87,48,31,0.10)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#57301F] focus-visible:ring-offset-2"
                      >
                        {/* 4:3 Image Container */}
                        <div className="relative aspect-[4/3] bg-[#F3EFE8] border-b border-[#ECE6DD] overflow-hidden">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={cat.name}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-headline text-title-md text-[#57301F]/70 px-3 text-center">
                              {cat.name}
                            </div>
                          )}

                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#29231F]/40 via-[#29231F]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          />
                        </div>

                        {/* Card Content */}
                        <div className="p-4">
                          <div className="min-w-0">
                            <h3 className="font-title text-title-md text-[#29231F] group-hover:text-[#57301F] transition-colors truncate">
                              {cat.name}
                            </h3>
                            <p className="font-body text-body-sm text-[#29231F]/70 mt-0.5">
                              {count} {count === 1 ? 'piece' : 'pieces'}
                            </p>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {maxSlideIndex > 0 && (
              <div className="flex items-center justify-center gap-1.5">
                {Array.from({ length: maxSlideIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to category slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      safeSlideIndex === idx
                        ? 'w-6 bg-[#57301F]'
                        : 'w-2 bg-[#E4DDD3] hover:bg-[#B58A55]'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
