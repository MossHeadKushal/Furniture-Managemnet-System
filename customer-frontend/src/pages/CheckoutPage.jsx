import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchAddresses, fetchCart, placeOrder } from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

function generateIdempotencyKey() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipientName: user?.fullName || '',
    phone: user?.phone || '',
    province: 'Bagmati',
    city: 'Kathmandu',
    streetAddress: '',
    postalCode: '',
  });
  const [deliveryMethod, setDeliveryMethod] = useState('white_glove');
  const [paymentOption, setPaymentOption] = useState('cod');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [idempotencyKey] = useState(generateIdempotencyKey);
  const [error, setError] = useState('');

  const { data: cart, isLoading: loadingCart } = useQuery({
    queryKey: ['cart', deliveryMethod],
    queryFn: () => fetchCart(deliveryMethod),
  });

  const { data: addresses = [], isLoading: loadingAddresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: fetchAddresses,
  });

  useEffect(() => {
    if (!loadingAddresses) {
      if (addresses.length > 0 && !selectedAddressId) {
        const def = addresses.find((a) => a.isDefault) || addresses[0];
        setSelectedAddressId(String(def.id));
        setUseNewAddress(false);
      } else if (addresses.length === 0) {
        setUseNewAddress(true);
      }
    }
  }, [addresses, loadingAddresses, selectedAddressId]);

  const orderMutation = useMutation({
    mutationFn: (payload) => placeOrder(payload, idempotencyKey),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/orders/${order.orderNumber}`, { replace: true });
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to place order');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const paymentMethod =
      paymentOption === 'esewa' || paymentOption === 'khalti' ? 'digital_payment' : paymentOption;
    const paymentProvider =
      paymentOption === 'esewa' || paymentOption === 'khalti' ? paymentOption : null;

    const payload = {
      deliveryMethod,
      paymentMethod,
      paymentProvider,
      deliveryNotes: deliveryNotes.trim() || null,
    };

    if (!useNewAddress && selectedAddressId) {
      payload.addressId = Number(selectedAddressId);
    } else {
      if (!newAddress.recipientName || !newAddress.phone || !newAddress.city || !newAddress.streetAddress) {
        setError('Please complete all required delivery address fields.');
        return;
      }
      payload.shippingAddress = newAddress;
    }

    orderMutation.mutate(payload);
  };

  if (loadingCart) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-on-surface-variant">
        Preparing checkout...
      </div>
    );
  }

  const items = cart?.items || [];
  const summary = cart?.summary || {
    subtotalAmount: 0,
    deliveryCharge: 0,
    discountAmount: 0,
    totalAmount: 0,
  };

  if (items.length === 0) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-headline-md text-on-surface">
          Your cart is empty
        </h1>
        <Link
          to="/products"
          className="px-6 py-3 bg-primary text-on-primary rounded font-label text-label-md"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="font-headline text-headline-lg text-on-surface">Checkout</h1>
        <span className="inline-flex items-center gap-1.5 font-label text-label-md text-success">
          <Lock className="w-4 h-4" />
          <span>Backend-Verified NPR Pricing</span>
        </span>
      </div>

      {error && (
        <div className="mb-6 p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Delivery Address */}
          <section className="bg-[#FAFAFA] border border-outline-variant rounded p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="font-headline text-headline-sm text-on-surface">Delivery Address</h2>
              <Link
                to="/profile?tab=addresses"
                className="font-label text-label-sm text-primary hover:underline"
              >
                Manage Addresses
              </Link>
            </div>

            {addresses.length > 0 && (
              <div className="flex flex-col gap-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`p-3.5 rounded border cursor-pointer flex items-start gap-3 ${
                      !useNewAddress && selectedAddressId === String(addr.id)
                        ? 'border-2 border-primary bg-surface'
                        : 'border-outline-variant'
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressChoice"
                      checked={!useNewAddress && selectedAddressId === String(addr.id)}
                      onChange={() => {
                        setUseNewAddress(false);
                        setSelectedAddressId(String(addr.id));
                      }}
                      className="mt-1 text-primary focus:ring-primary"
                    />
                    <div className="font-body text-body-sm">
                      <p className="font-title text-title-md text-on-surface">
                        {addr.label} — {addr.recipientName}
                      </p>
                      <p className="text-on-surface-variant">
                        {addr.streetAddress}, {addr.city}
                        {addr.province ? `, ${addr.province}` : ''} • {addr.phone}
                      </p>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 pt-1 cursor-pointer font-label text-label-md text-primary">
                  <input
                    type="checkbox"
                    checked={useNewAddress}
                    onChange={(e) => setUseNewAddress(e.target.checked)}
                    className="rounded-sm border-outline text-primary focus:ring-primary"
                  />
                  <span>Ship to a different address</span>
                </label>
              </div>
            )}

            {useNewAddress && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name *"
                  value={newAddress.recipientName}
                  onChange={(e) =>
                    setNewAddress((a) => ({ ...a, recipientName: e.target.value }))
                  }
                  className="px-3 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number *"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress((a) => ({ ...a, phone: e.target.value }))}
                  className="px-3 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
                />
                <input
                  type="text"
                  placeholder="Province"
                  value={newAddress.province}
                  onChange={(e) => setNewAddress((a) => ({ ...a, province: e.target.value }))}
                  className="px-3 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
                />
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress((a) => ({ ...a, city: e.target.value }))}
                  className="px-3 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
                />
                <input
                  type="text"
                  required
                  placeholder="Street Address / Landmark *"
                  value={newAddress.streetAddress}
                  onChange={(e) =>
                    setNewAddress((a) => ({ ...a, streetAddress: e.target.value }))
                  }
                  className="sm:col-span-2 px-3 py-2.5 bg-surface border border-outline-variant rounded text-body-md"
                />
              </div>
            )}
          </section>

          {/* Delivery Method */}
          <section className="bg-[#FAFAFA] border border-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
              Delivery Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 rounded border cursor-pointer flex items-start gap-3 ${
                  deliveryMethod === 'white_glove'
                    ? 'border-2 border-primary bg-surface'
                    : 'border-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  checked={deliveryMethod === 'white_glove'}
                  onChange={() => setDeliveryMethod('white_glove')}
                  className="mt-1 text-primary focus:ring-primary"
                />
                <div>
                  <span className="font-title text-title-md text-on-surface block">
                    White-Glove Delivery
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    In-room placement &amp; assembly
                  </span>
                </div>
              </label>

              <label
                className={`p-4 rounded border cursor-pointer flex items-start gap-3 ${
                  deliveryMethod === 'showroom_pickup'
                    ? 'border-2 border-primary bg-surface'
                    : 'border-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  checked={deliveryMethod === 'showroom_pickup'}
                  onChange={() => setDeliveryMethod('showroom_pickup')}
                  className="mt-1 text-primary focus:ring-primary"
                />
                <div>
                  <span className="font-title text-title-md text-on-surface block">
                    Showroom Pickup
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Complimentary pickup at Kathmandu Studio
                  </span>
                </div>
              </label>
            </div>

            <textarea
              rows={2}
              placeholder="Delivery notes (floor, elevator access, preferred call time)..."
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
            />
          </section>

          {/* Payment Method */}
          <section className="bg-[#FAFAFA] border border-outline-variant rounded p-6 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <h2 className="font-title text-title-md tracking-wide uppercase text-on-surface-variant">
                PAYMENT <span className="text-on-surface font-bold">METHOD</span>
              </h2>
              <span className="h-[1.5px] w-16 bg-charcoal-black/70" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'khalti',
                  label: 'Khalti',
                  logo: '/images/khalti.svg',
                },
                {
                  id: 'esewa',
                  label: 'eSewa',
                  logo: '/images/esewa.svg',
                },
                {
                  id: 'cod',
                  label: 'CASH ON DELIVERY',
                },
                {
                  id: 'bank_transfer',
                  label: 'BANK TRANSFER',
                },
                ...(user?.role === 'business'
                  ? [
                      {
                        id: 'credit',
                        label: 'BUSINESS CREDIT (NET-30)',
                      },
                    ]
                  : []),
              ].map((pm) => {
                const selected = paymentOption === pm.id;
                return (
                  <label
                    key={pm.id}
                    className={`px-4 py-4 rounded-sm border cursor-pointer flex items-center gap-4 transition-all duration-300 bg-pure-white ${
                      selected
                        ? 'border-primary ring-1 ring-primary shadow-sm scale-[1.01]'
                        : 'border-outline-variant hover:border-primary/50 hover:-translate-y-0.5'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={selected}
                      onChange={() => setPaymentOption(pm.id)}
                      className="sr-only"
                    />
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        selected
                          ? 'border-success bg-success/15'
                          : 'border-outline-variant bg-pure-white'
                      }`}
                    >
                      {selected && (
                        <span className="animate-pop w-2.5 h-2.5 rounded-full bg-success" />
                      )}
                    </span>
                    <div className="flex-1 flex items-center justify-center">
                      {pm.logo ? (
                        <img
                          src={pm.logo}
                          alt={pm.label}
                          className="h-8 w-auto object-contain rounded-sm"
                        />
                      ) : (
                        <span className="font-label text-label-md tracking-wider text-on-surface-variant uppercase">
                          {pm.label}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-[#FAFAFA] border border-outline-variant rounded p-6 flex flex-col gap-4 sticky top-24">
            <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
              Order Summary ({cart.itemCount} item(s))
            </h2>

            <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2 font-body text-body-sm">
                  <span className="text-on-surface">
                    {item.productName} ({item.variantName}) × {item.quantity}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums shrink-0">
                    {formatNPR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 py-3 border-y border-outline-variant font-body text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatNPR(summary.subtotalAmount)}
                </span>
              </div>
              {summary.discountAmount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Discount</span>
                  <span className="font-mono text-mono-md tabular-nums">
                    -{formatNPR(summary.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Delivery Charge</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {summary.deliveryCharge === 0
                    ? 'Complimentary'
                    : formatNPR(summary.deliveryCharge)}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="font-title text-title-lg text-on-surface">Total Amount</span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {formatNPR(summary.totalAmount)}
              </span>
            </div>

            <button
              type="submit"
              disabled={orderMutation.isPending}
              className="btn-sweep w-full py-3.5 px-6 bg-primary text-on-primary border border-primary rounded-full font-label text-label-lg"
            >
              {orderMutation.isPending
                ? 'Placing Order...'
                : `Place Order — ${formatNPR(summary.totalAmount)}`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
