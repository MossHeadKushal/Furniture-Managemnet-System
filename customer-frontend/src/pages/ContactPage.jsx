import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, CheckCircle2 } from 'lucide-react';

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
      <section className="border-b border-outline-variant bg-surface-container-low">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary mb-2">
            Get in Touch
          </p>
          <h1 className="font-headline text-display-sm lg:text-display-md text-on-surface">
            Contact Us
          </h1>
          <p className="mt-3 font-body text-body-lg text-on-surface-variant max-w-2xl">
            Questions about dimensions, finishes, custom orders, or wholesale partnerships? Reach our
            Kathmandu studio team directly.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          {/* Contact Details */}
          <div className="lg:col-span-2 space-y-5">
            <div className="p-6 bg-surface-container-low border border-outline-variant rounded-sm space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-on-surface">Showroom Address</p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Madan Bhandari Path, New Baneshwor, Kathmandu 44600, Nepal
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-on-surface">Phone &amp; WhatsApp</p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    +977 01-4780000 / +977 980-1000000
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-on-surface">Email</p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    studio@swastikinterior.com.np
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-on-surface">Opening Hours</p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Sunday – Friday: 10:00 AM – 7:00 PM
                    <br />
                    Saturday: 11:00 AM – 5:00 PM
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-3">
            <div className="p-6 sm:p-8 bg-surface-container-low border border-outline-variant rounded-sm">
              <h2 className="font-headline text-headline-sm text-on-surface mb-1">
                Send an Inquiry
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mb-6">
                Fill out the details below or call our showroom directly for immediate assistance.
              </p>

              {submitted ? (
                <div className="p-5 bg-surface-container border border-outline-variant rounded-sm flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-label text-label-md text-on-surface">
                      Inquiry prepared for {form.name || 'you'}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      Automated email dispatch is not enabled in this environment. Please contact us
                      directly at{' '}
                      <a
                        href={`mailto:studio@swastikinterior.com.np?subject=${encodeURIComponent(
                          form.subject
                        )}&body=${encodeURIComponent(
                          `Name: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email}\n\n${form.message}`
                        )}`}
                        className="text-primary underline"
                      >
                        studio@swastikinterior.com.np
                      </a>{' '}
                      to send your message via your mail app, or call +977 01-4780000.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-4 font-label text-label-sm text-primary hover:underline"
                    >
                      Edit inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block font-label text-label-sm text-on-surface mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Aarav Shrestha"
                        className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-sm font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block font-label text-label-sm text-on-surface mb-1.5"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="+977 98XXXXXXXX"
                        className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-sm font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block font-label text-label-sm text-on-surface mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        value={form.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-sm font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block font-label text-label-sm text-on-surface mb-1.5"
                      >
                        Topic
                      </label>
                      <select
                        id="contact-subject"
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-sm font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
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

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-label text-label-sm text-on-surface mb-1.5"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell us about the furniture piece, room dimensions, or project timeline..."
                      className="w-full px-3.5 py-2.5 bg-surface border border-outline-variant rounded-sm font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-3 bg-primary text-on-primary font-label text-label-md rounded-sm hover:bg-charcoal-black transition-colors"
                  >
                    Prepare Inquiry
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
