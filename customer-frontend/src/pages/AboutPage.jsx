import { Link } from 'react-router-dom';
import { Hammer, Leaf, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import heroShowcase from '../assets/DeluxBed.jpeg';

const PILLARS = [
  {
    icon: Hammer,
    title: 'Complete Interior Design',
    description:
      'Full-service interior design from concept to completion, including space planning, color schemes, furniture selection, and styling.',
  },
  {
    icon: Leaf,
    title: 'Custom Furniture Design',
    description:
      'Bespoke furniture pieces crafted to your exact specifications using premium materials and traditional craftsmanship techniques.',
  },
  {
    icon: ShieldCheck,
    title: 'Space Planning & Layout',
    description:
      'Optimize your space with intelligent layout solutions that maximize functionality while maintaining aesthetic appeal.',
  },
  {
    icon: Sparkles,
    title: 'Design Consultation',
    description:
      'Expert consultation to understand your needs, preferences, and budget to create a personalized design strategy.',
  },
];

export function AboutPage() {
  return (
    <div className="bg-surface">
      {/* Hero */}
      <section className="bg-gradient-to-r from-[#FDEBD6] via-[#FFF6EC] to-white min-h-[calc(100vh-5rem)] flex items-center">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <p
                className="animate-fade-up font-label text-[14px] font-semibold text-primary tracking-[0.14em] uppercase"
                style={{ animationDelay: '0ms' }}
              >
                Our Heritage
              </p>
              <h1
                className="animate-fade-up font-display text-[44px] sm:text-[56px] lg:text-[68px] leading-[1.05] tracking-[-0.02em] text-on-surface"
                style={{ animationDelay: '100ms' }}
              >
                Janaki Legacy
              </h1>
              <p
                className="animate-fade-up font-body text-[18px] lg:text-[20px] text-on-surface-variant max-w-prose leading-relaxed"
                style={{ animationDelay: '200ms' }}
              >
                For generations, the Janaki Legacy has been synonymous with exceptional craftsmanship
                and timeless design. Our heritage piece represents the perfect blend of traditional
                artistry and contemporary elegance, crafted with the same dedication and attention
                to detail that has defined our family&apos;s commitment to quality.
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
                  to="/business/register"
                  className="btn-sweep-secondary inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-transparent text-primary rounded-full ring-1 ring-primary/45 font-label text-[16px] font-semibold"
                >
                  <span>B2B &amp; Trade Partnerships</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '200ms' }}>
              <div className="animate-float-slow rounded-2xl overflow-hidden shadow-lg bg-surface">
                <img
                  src={heroShowcase}
                  alt="Swastik Interior heritage craftsmanship"
                  className="w-full h-[360px] sm:h-[440px] lg:h-[520px] object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Craft Pillars */}
      <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="mb-8 lg:mb-10 animate-fade-up flex flex-col gap-2">
          <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
            What We Offer
          </p>
          <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
            Comprehensive Interior Solutions
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                style={{ animationDelay: `${idx * 90}ms` }}
                className="animate-fade-up p-6 bg-surface-container-low border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-title-lg text-on-surface mb-2">{pillar.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Showrooms */}
      <section className="bg-surface-container/40">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="flex flex-col gap-2">
              <p className="font-label text-[14px] uppercase tracking-[0.14em] text-primary font-semibold">
                Visit Our Spaces
              </p>
              <h2 className="font-headline text-[28px] sm:text-[34px] leading-[1.2] tracking-[-0.01em] text-on-surface">
                Showrooms &amp; Workshop
              </h2>
              <p className="font-body text-[16px] lg:text-[18px] text-on-surface-variant leading-relaxed">
                Experience timber samples, fabric swatches, and finished silhouettes in person.
              </p>
            </div>
            <div className="p-6 bg-surface-container-low border border-outline-variant rounded-sm">
              <p className="font-label text-label-sm uppercase tracking-wider text-primary mb-1">
                Kathmandu Flagship
              </p>
              <p className="font-headline text-title-md text-on-surface">New Baneshwor</p>
              <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                Madan Bhandari Path, Kathmandu 44600
              </p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                Sun – Fri: 10:00 AM – 7:00 PM
              </p>
            </div>
            <div className="p-6 bg-surface-container-low border border-outline-variant rounded-sm">
              <p className="font-label text-label-sm uppercase tracking-wider text-primary mb-1">
                Lalitpur Design Studio
              </p>
              <p className="font-headline text-title-md text-on-surface">Jhamsikhel</p>
              <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                Jhamsikhel Road, Lalitpur 44700
              </p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                Trade &amp; Custom Consultations by Appointment
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
