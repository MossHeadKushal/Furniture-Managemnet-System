import { Link } from 'react-router-dom';
import { Hammer, Leaf, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';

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
      <section className="border-b border-outline-variant bg-surface-container-low">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary mb-3">
            Our Story
          </p>
          <h1 className="font-headline text-display-sm lg:text-display-md text-on-surface max-w-3xl">
            Timeless Nepali Craftsmanship, Designed for Modern Living
          </h1>
          <p className="mt-5 font-body text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
            Swastik Interior is a Kathmandu-based furniture atelier and wholesale partner dedicated to
            warm, enduring solid-wood furniture. We blend architectural proportion with honest
            natural materials—walnut, oak, brass, and hand-loomed textiles.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-on-primary font-label text-label-md rounded-sm hover:bg-charcoal-black transition-colors"
            >
              Explore Collection
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/business/register"
              className="inline-flex items-center gap-2 px-5 py-3 border border-outline-variant bg-surface text-on-surface font-label text-label-md rounded-sm hover:border-primary transition-colors"
            >
              B2B &amp; Trade Partnerships
            </Link>
          </div>
        </div>
      </section>

      {/* Craft Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="mb-10">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary mb-2">
            What Defines Us
          </p>
          <h2 className="font-headline text-headline-md text-on-surface">
            Built with Intention, Finished by Hand
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="p-6 bg-surface-container-low border border-outline-variant rounded-sm"
              >
                <div className="w-10 h-10 rounded-sm bg-surface-container flex items-center justify-center text-primary mb-4">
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
      <section className="border-t border-outline-variant bg-surface-container/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div>
              <p className="font-label text-label-sm uppercase tracking-widest text-secondary mb-2">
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
