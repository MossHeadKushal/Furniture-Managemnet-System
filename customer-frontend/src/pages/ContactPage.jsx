import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  User,
} from 'lucide-react';
import { useState } from 'react';
import heroImage from '../assets/hero.png';

export function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Product Inquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-surface">
      {/* Full-Width Hero Banner */}
      <section className="relative overflow-hidden bg-[#2C1A11]">
        <img
          src={heroImage}
          alt="Swastik Interior Showroom"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#24140C]/95 via-[#382115]/80 to-[#24140C]/35" />

        <div className="relative w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div
            className="animate-fade-up flex items-center gap-3 mb-3"
            style={{ animationDelay: '0ms' }}
          >
            <span className="font-label text-label-sm uppercase tracking-widest text-warm-beige">
              Get in Touch
            </span>
            <span className="h-px w-16 bg-secondary/70" />
          </div>
          <h1
            className="animate-fade-up font-headline text-display-md-mobile lg:text-display-md text-pure-white"
            style={{ animationDelay: '100ms' }}
          >
            Contact <span className="text-secondary">Us</span>
          </h1>
          <p
            className="animate-fade-up mt-3 font-body text-body-lg text-pure-white/90 max-w-xl"
            style={{ animationDelay: '200ms' }}
          >
            Questions about dimensions, finishes, custom orders, or wholesale partnerships? Reach our
            Kathmandu studio team directly.
          </p>
        </div>
      </section>

      {/* Contact Details + Inquiry Form */}
      <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details Card */}
          <div
            className="lg:col-span-4 animate-fade-up flex"
            style={{ animationDelay: '150ms' }}
          >
            <div className="w-full p-7 bg-pure-white border border-outline-variant rounded-2xl shadow-sm hover:border-primary/40 hover:shadow-md transition-all duration-300 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-full bg-primary-container/70 text-primary flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-title text-title-md text-on-surface">Showroom Address</p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5 leading-relaxed">
                      Madan Bhandari Path, New Baneshwor,
                      <br />
                      Kathmandu 44600, Nepal
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-full bg-primary-container/70 text-primary flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-title text-title-md text-on-surface">Phone &amp; WhatsApp</p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                      +977 01-4780000 / +977 980-1000000
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-full bg-primary-container/70 text-primary flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-title text-title-md text-on-surface">Email</p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                      studio@swastikinterior.com.np
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-full bg-primary-container/70 text-primary flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-title text-title-md text-on-surface">Opening Hours</p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5 leading-relaxed">
                      Sunday – Friday: 10:00 AM – 7:00 PM
                      <br />
                      Saturday: 11:00 AM – 5:00 PM
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-end">
                <p className="font-headline italic text-title-md text-primary text-right">
                  Let&apos;s Create Beautiful Spaces Together
                </p>
              </div>
            </div>
          </div>

          {/* Inquiry Form Card */}
          <div
            className="lg:col-span-8 animate-fade-up flex"
            style={{ animationDelay: '250ms' }}
          >
            <div className="w-full p-7 sm:p-9 bg-pure-white border border-outline-variant rounded-2xl shadow-sm hover:border-primary/40 hover:shadow-md transition-all duration-300">
              <div className="w-9 h-1 rounded-full bg-primary mb-3" />
              <h2 className="font-headline text-headline-md text-on-surface mb-1">
                Send an <span className="text-primary">Inquiry</span>
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mb-6">
                Fill out the details below or call our showroom directly for immediate assistance.
              </p>

              {submitted ? (
                <div className="animate-slide-in-up p-6 bg-surface-container/60 border border-outline-variant rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      Inquiry prepared for {form.name || 'you'}
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">
                      Automated email dispatch is not enabled in this environment. Please contact us
                      directly at{' '}
                      <a
                        href={`mailto:studio@swastikinterior.com.np?subject=${encodeURIComponent(
                          form.subject
                        )}&body=${encodeURIComponent(
                          `Name: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email}\n\n${form.message}`
                        )}`}
                        className="text-primary font-semibold underline"
                      >
                        studio@swastikinterior.com.np
                      </a>{' '}
                      to send your message via your mail app, or call +977 01-4780000.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="btn-sweep-secondary mt-4 px-4 py-1.5 rounded-full border border-primary font-label text-label-sm text-primary"
                    >
                      Edit inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block font-label text-label-md text-on-surface mb-1.5"
                      >
                        Full Name <span className="text-error">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="contact-name"
                          name="name"
                          type="text"
                          required
                          value={form.name}
                          onChange={handleChange}
                          placeholder="Aarav Shrestha"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block font-label text-label-md text-on-surface mb-1.5"
                      >
                        Phone Number <span className="text-error">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="contact-phone"
                          name="phone"
                          type="tel"
                          required
                          value={form.phone}
                          onChange={handleChange}
                          placeholder="+977 98XXXXXXXX"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block font-label text-label-md text-on-surface mb-1.5"
                      >
                        Email Address <span className="text-error">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="contact-email"
                          name="email"
                          type="email"
                          required
                          value={form.email}
                          onChange={handleChange}
                          placeholder="you@example.com"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block font-label text-label-md text-on-surface mb-1.5"
                      >
                        Topic
                      </label>
                      <div className="relative">
                        <LayoutGrid className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          id="contact-subject"
                          name="subject"
                          value={form.subject}
                          onChange={handleChange}
                          className="w-full pl-10 pr-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        >
                          <option value="Product Inquiry">Product Inquiry</option>
                          <option value="Custom / Made-to-Order">Custom / Made-to-Order</option>
                          <option value="B2B / Wholesale Partnership">
                            B2B / Wholesale Partnership
                          </option>
                          <option value="Delivery &amp; Installation">
                            Delivery &amp; Installation
                          </option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-label text-label-md text-on-surface mb-1.5"
                    >
                      Message <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <MessageSquare className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-3.5" />
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        required
                        value={form.message}
                        onChange={handleChange}
                        placeholder="Tell us about the furniture piece, room dimensions, or project timeline..."
                        className="w-full pl-10 pr-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn-sweep inline-flex items-center gap-2.5 px-7 py-3 bg-primary text-on-primary border border-primary font-label text-label-md rounded-full"
                  >
                    <Send className="w-4 h-4" />
                    <span>Prepare Inquiry</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
