import { Link } from 'react-router-dom';
import { Hammer, Leaf, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import logoImage from '../assets/logo.png';

const PILLARS = [
  {
    icon: Hammer,
    title: 'Handcrafted Joinery',
    description:
      'Every piece is built by Nepali master artisans using kiln-dried solid teak, oak, and walnut with mortise-and-tenon joinery.',
  },
  {
    icon: Leaf,
    title: 'Responsibly Sourced Timber',
    description:
      'We source certified hardwood and low-VOC natural oils so your furniture ages gracefully in Nepal’s climate.',
  },
  {
    icon: ShieldCheck,
    title: 'Made for Homes & Studios',
    description:
      'From single-room residences to multi-floor hospitality and commercial projects, our pieces are engineered for daily durability.',
  },
  {
    icon: Sparkles,
    title: 'Tailored Finishes & Sizing',
    description:
      'Choose from curated standard dimensions or collaborate with our workshop on made-to-order proportions and upholstery.',
  },
];

export function AboutPage() {
  return (
    <div className="bg-surface">
      {/* Hero */}
      <section className="bg-pure-white">
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p
                className="animate-fade-up font-label text-label-sm uppercase tracking-widest text-primary font-semibold mb-3"
                style={{ animationDelay: '0ms' }}
              >
                Our Story
              </p>
              <h1
                className="animate-fade-up font-headline text-display-sm lg:text-display-md text-on-surface max-w-3xl"
                style={{ animationDelay: '100ms' }}
              >
                Timeless Nepali Craftsmanship, Designed for Modern Living
              </h1>
              <p
                className="animate-fade-up mt-5 font-body text-body-lg text-on-surface-variant max-w-2xl leading-relaxed"
                style={{ animationDelay: '200ms' }}
              >
                Swastik Interior is a Kathmandu-based furniture atelier and wholesale partner dedicated to
                warm, enduring solid-wood furniture. We blend architectural proportion with honest
                natural materials—walnut, oak, brass, and hand-loomed textiles.
              </p>
              <div
                className="animate-fade-up mt-8 flex flex-wrap gap-3"
                style={{ animationDelay: '300ms' }}
              >
                <Link
                  to="/products"
                  className="btn-sweep inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary border border-primary font-label text-label-md rounded-full"
                >
                  Explore Collection
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/business/register"
                  className="btn-sweep-secondary inline-flex items-center gap-2 px-6 py-3 border border-outline-variant bg-surface text-on-surface font-label text-label-md rounded-full hover:border-primary"
                >
                  B2B &amp; Trade Partnerships
                </Link>
              </div>
            </div>

            <div
              className="animate-fade-up lg:col-span-6 flex justify-center lg:justify-end"
              style={{ animationDelay: '200ms' }}
            >
              <div className="bg-pure-white flex flex-col items-center justify-center w-full">
                <img
                  src={logoImage}
                  alt="Swastik Interior"
                  className="w-full max-w-[520px] h-auto object-contain transition-transform duration-500 hover:scale-[1.02]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Craft Pillars */}
      <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="mb-10 animate-fade-up">
          <p className="font-label text-label-sm uppercase tracking-widest text-primary font-semibold mb-2">
            What Defines Us
          </p>
          <h2 className="font-headline text-headline-md text-on-surface">
            Built with Intention, Finished by Hand
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                style={{ animationDelay: `${idx * 90}ms` }}
                className="animate-fade-up p-6 bg-surface-container-low border border-outline-variant rounded-lg hover:border-primary/40 hover:shadow-md hover:-translate-y-1 transition-all duration-300"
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
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div>
              <p className="font-label text-label-sm uppercase tracking-widest text-primary font-semibold mb-2">
                Visit Our Spaces
              </p>
              <h2 className="font-headline text-headline-md text-on-surface">
                Showrooms &amp; Workshop
              </h2>
              <p className="mt-3 font-body text-body-md text-on-surface-variant">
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
