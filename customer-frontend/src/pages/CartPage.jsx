import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatImageUrl } from '../services/catalogService';
import { fetchCart, removeCartItem, updateCartItem } from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

export function CartPage() {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => fetchCart('white_glove'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }) => updateCartItem(itemId, quantity),
    onSuccess: (updatedCart) => {
      setError('');
      queryClient.setQueryData(['cart'], updatedCart);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Unable to update quantity');
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeCartItem,
    onSuccess: (updatedCart) => {
      setError('');
      setRemovingId(null);
      queryClient.setQueryData(['cart'], updatedCart);
    },
    onError: () => {
      setRemovingId(null);
    },
  });

  const handleRemoveItem = (itemId) => {
    setRemovingId(itemId);
    window.setTimeout(() => {
      removeMutation.mutate(itemId);
    }, 240);
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-on-surface-variant">
        Loading your shopping cart...
      </div>
    );
  }

  const items = cart?.items || [];
  const summary = cart?.summary || {
    subtotalAmount: 0,
    deliveryCharge: 0,
    discountAmount: 0,
    totalAmount: 0,
    freeDeliveryThreshold: 75000,
  };

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <h1 className="font-headline text-headline-lg text-on-surface mb-8">Shopping Cart</h1>

      {error && (
        <div className="mb-6 p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded p-12 text-center flex flex-col items-center gap-4">
          <ShoppingBag className="w-10 h-10 text-on-surface-variant" />
          <h2 className="font-headline text-headline-sm text-on-surface">Your cart is empty</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Explore our handcrafted solid timber furniture collection to add pieces to your cart.
          </p>
          <Link
            to="/products"
            className="px-6 py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-charcoal-black"
          >
            Browse Furniture
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Items */}
          <div className="lg:col-span-8 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col divide-y divide-outline-variant">
            {items.map((item) => (
              <div
                key={item.id}
                className={`py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ease-out ${
                  removingId === item.id
                    ? 'opacity-0 -translate-x-4 scale-[0.98] pointer-events-none'
                    : 'opacity-100 translate-x-0 scale-100'
                }`}
              >
                <div className="flex items-center gap-4">
                  <Link
                    to={`/products/${item.productSlug}`}
                    className="w-20 h-16 rounded border border-outline-variant bg-surface-container overflow-hidden shrink-0 flex items-center justify-center"
                  >
                    {item.primaryImage ? (
                      <img
                        src={formatImageUrl(item.primaryImage)}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Swastik
                      </span>
                    )}
                  </Link>
                  <div>
                    <Link
                      to={`/products/${item.productSlug}`}
                      className="font-title text-title-md text-on-surface hover:text-primary"
                    >
                      {item.productName}
                    </Link>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.variantName} • SKU: <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="font-mono text-mono-sm text-on-surface-variant">
                      Unit: {formatNPR(item.unitPrice)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center border border-outline-variant rounded">
                    <button
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        updateMutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })
                      }
                      className="w-8 h-8 flex items-center justify-center hover:bg-surface"
                    >
                      -
                    </button>
                    <span className="w-9 text-center font-mono text-mono-md tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        updateMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })
                      }
                      className="w-8 h-8 flex items-center justify-center hover:bg-surface"
                    >
                      +
                    </button>
                  </div>

                  <span className="font-title text-[20px] font-bold text-on-surface tabular-nums w-36 text-right">
                    {formatNPR(item.lineTotal)}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${item.productName}`}
                    disabled={removingId === item.id}
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-all duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4">
            <div className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4 sticky top-24">
              <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
                Cart Summary
              </h2>

              <div className="flex flex-col gap-2.5 font-body text-body-md py-2 border-b border-outline-variant">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="font-mono text-mono-md tabular-nums">
                    {formatNPR(summary.subtotalAmount)}
                  </span>
                </div>
                {summary.discountAmount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Business / Tier Discount</span>
                    <span className="font-mono text-mono-md tabular-nums">
                      -{formatNPR(summary.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Estimated Delivery</span>
                  <span className="font-mono text-mono-md tabular-nums">
                    {summary.deliveryCharge === 0
                      ? 'Complimentary'
                      : formatNPR(summary.deliveryCharge)}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="font-title text-title-lg text-on-surface">Final Amount</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {formatNPR(summary.totalAmount)}
                </span>
              </div>

              <p className="font-body text-body-sm text-on-surface-variant">
                Complimentary white-glove delivery on orders over{' '}
                {formatNPR(summary.freeDeliveryThreshold)}.
              </p>

              <Link
                to="/checkout"
                className="btn-sweep w-full py-3.5 px-6 bg-primary text-on-primary border border-primary rounded-full font-label text-label-lg inline-flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
