import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  fetchProductDetail,
  fetchVariantInventory,
  fetchVariantPricing,
  formatImageUrl,
} from '../services/catalogService';
import {
  addCartItem,
  addToWishlist,
  fetchWishlist,
  removeFromWishlist,
} from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

export function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [cartFeedback, setCartFeedback] = useState({ type: '', text: '' });

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['public-product', id],
    queryFn: () => fetchProductDetail(id),
  });

  const { data: wishlistItems = [] } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (product) {
      const firstActiveVariant =
        product.variants.find((v) => v.isActive) || product.variants[0] || null;
      setSelectedVariantId(firstActiveVariant?.id || null);

      const primaryImg = product.images.find((img) => img.isPrimary) || product.images[0] || null;
      setSelectedImageUrl(primaryImg ? formatImageUrl(primaryImg.url) : null);
    }
  }, [product]);

  const activeVariants = product?.variants?.filter((v) => v.isActive) || [];
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0] || null;

  const { data: pricing } = useQuery({
    queryKey: ['variant-pricing', selectedVariant?.id, quantity],
    queryFn: () => fetchVariantPricing(selectedVariant.id, quantity),
    enabled: Boolean(selectedVariant?.id),
  });

  const { data: inventory } = useQuery({
    queryKey: ['variant-inventory', selectedVariant?.id],
    queryFn: () => fetchVariantInventory(selectedVariant.id),
    enabled: Boolean(selectedVariant?.id),
  });

  const addToCartMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(['cart'], updatedCart);
      setCartFeedback({ type: 'success', text: 'Added to your shopping cart.' });
    },
    onError: (err) => {
      setCartFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to add item to cart',
      });
    },
  });

  const buyNowMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(['cart'], updatedCart);
      navigate('/checkout');
    },
    onError: (err) => {
      setCartFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to proceed to checkout',
      });
    },
  });

  const isWishlisted = Boolean(
    product && wishlistItems.some((item) => item.productId === product.id)
  );

  const wishlistMutation = useMutation({
    mutationFn: () =>
      isWishlisted ? removeFromWishlist(product.id) : addToWishlist(product.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 font-body text-body-md text-on-surface-variant">
        Loading product details...
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 font-body text-body-md text-error">
        Product not found or unavailable.
      </div>
    );
  }

  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    setCartFeedback({ type: '', text: '' });
    const variantImg = product.images.find((img) => img.variantId === variant.id);
    if (variantImg) {
      setSelectedImageUrl(formatImageUrl(variantImg.url));
    }
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!selectedVariant) return;
    setCartFeedback({ type: '', text: '' });
    addToCartMutation.mutate({ variantId: selectedVariant.id, quantity });
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!selectedVariant) return;
    setCartFeedback({ type: '', text: '' });
    buyNowMutation.mutate({ variantId: selectedVariant.id, quantity });
  };

  const handleWishlist = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    wishlistMutation.mutate();
  };

  const displayPrice = pricing ? pricing.effectivePrice : selectedVariant?.retailPrice;
  const isOutOfStock =
    product.productType === 'standard' && inventory && !inventory.inStock;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <nav className="font-body text-body-sm text-on-surface-variant mb-6">
        <Link to="/" className="hover:text-primary">
          Home
        </Link>{' '}
        /{' '}
        <Link to={`/products?category=${product.categorySlug}`} className="hover:text-primary">
          {product.categoryName}
        </Link>{' '}
        / <span className="text-on-surface">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="aspect-[4/3] bg-surface-container-low border border-outline-variant rounded overflow-hidden flex items-center justify-center">
            {selectedImageUrl ? (
              <img
                src={selectedImageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-headline text-headline-md text-on-surface-variant">
                {product.name}
              </span>
            )}
          </div>

          {product.images.length > 0 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img) => {
                const fullUrl = formatImageUrl(img.url);
                const isSelected = selectedImageUrl === fullUrl;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageUrl(fullUrl)}
                    className={`aspect-[4/3] rounded overflow-hidden bg-surface-container-low border-2 ${
                      isSelected ? 'border-primary' : 'border-outline-variant hover:border-primary'
                    }`}
                  >
                    <img
                      src={fullUrl}
                      alt={img.altText || product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info, Availability, Pricing & Cart Actions */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="flex flex-col gap-2 pb-5 border-b border-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {selectedVariant ? `SKU: ${selectedVariant.sku}` : product.categoryName}
              </span>
              <div className="flex items-center gap-2">
                {inventory && (
                  <StatusBadge variant={inventory.inStock ? 'success' : 'error'}>
                    {inventory.inStock
                      ? `In Stock (${inventory.availableQty} available)`
                      : 'Out of Stock'}
                  </StatusBadge>
                )}
                <StatusBadge
                  variant={product.productType === 'made_to_order' ? 'warning' : 'neutral'}
                >
                  {product.productType === 'made_to_order' ? 'Made to Order' : 'Standard'}
                </StatusBadge>
              </div>
            </div>

            <h1 className="font-headline text-headline-lg text-on-surface">{product.name}</h1>

            <div className="flex items-baseline gap-3 pt-1">
              <p className="font-headline text-headline-md text-on-surface tabular-nums">
                {displayPrice !== undefined ? formatNPR(displayPrice) : 'Price on request'}
              </p>
              {pricing?.isApprovedBusiness &&
                pricing.effectivePrice < pricing.retailPrice && (
                  <span className="font-body text-body-md text-on-surface-variant line-through tabular-nums">
                    {formatNPR(pricing.retailPrice)}
                  </span>
                )}
            </div>

            {pricing?.isApprovedBusiness && (
              <div className="mt-2 p-3.5 bg-surface-container border border-outline-variant rounded flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-primary uppercase">
                    Approved Business Wholesale Pricing
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface">
                    MOQ: {pricing.minimumOrderQty} unit(s)
                  </span>
                </div>
                {pricing.wholesaleTiers.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {pricing.wholesaleTiers.map((tier) => (
                      <span
                        key={tier.id}
                        className="px-2.5 py-1 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm"
                      >
                        {tier.minQty}
                        {tier.maxQty ? `–${tier.maxQty}` : '+'}: {formatNPR(tier.unitPrice)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {product.description && (
              <p className="font-body text-body-md text-on-surface-variant pt-2">
                {product.description}
              </p>
            )}
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-outline-variant rounded bg-surface-container-low">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center hover:bg-surface"
                >
                  -
                </button>
                <span className="w-10 text-center font-mono text-mono-md tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-10 h-11 flex items-center justify-center hover:bg-surface"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!selectedVariant || isOutOfStock || addToCartMutation.isPending}
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-charcoal-black disabled:opacity-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Save to wishlist"
                className={`w-11 h-11 rounded border flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'border-primary bg-primary-container text-primary'
                    : 'border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-primary' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || isOutOfStock || buyNowMutation.isPending}
              onClick={handleBuyNow}
              className="w-full py-3 px-6 bg-charcoal-black text-on-charcoal-black rounded font-label text-label-lg hover:bg-primary disabled:opacity-50 transition-colors"
            >
              {buyNowMutation.isPending ? 'Preparing Checkout...' : 'Proceed to Checkout'}
            </button>

            {cartFeedback.text && (
              <div
                className={`p-3 rounded border border-outline-variant font-body text-body-sm flex items-center justify-between ${
                  cartFeedback.type === 'success'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <span>{cartFeedback.text}</span>
                {cartFeedback.type === 'success' && (
                  <Link to="/cart" className="font-label text-label-sm underline">
                    View Cart →
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Variant Selector */}
          {activeVariants.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="font-label text-label-md text-on-surface">
                Select Variant / Finish:
              </span>
              <div className="flex flex-col gap-2">
                {activeVariants.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleSelectVariant(variant)}
                      className={`p-3.5 rounded text-left border transition-colors flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-2 border-primary bg-surface-container-low'
                          : 'border-outline-variant bg-surface-container-low hover:border-primary'
                      }`}
                    >
                      <div>
                        <span className="font-title text-title-md text-on-surface block">
                          {variant.variantName}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {[variant.size, variant.color, variant.material]
                            .filter(Boolean)
                            .join(' • ') || variant.sku}
                        </span>
                      </div>
                      <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                        {formatNPR(variant.retailPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Specs */}
          <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                <tr>
                  <th className="px-4 py-2.5 text-on-surface-variant font-normal w-36">Brand</th>
                  <td className="px-4 py-2.5 text-on-surface">{product.brand}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 text-on-surface-variant font-normal">Material</th>
                  <td className="px-4 py-2.5 text-on-surface">
                    {selectedVariant?.material || product.material || '—'}
                  </td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 text-on-surface-variant font-normal">Dimensions</th>
                  <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface">
                    {selectedVariant?.size || '—'}
                  </td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 text-on-surface-variant font-normal">Weight</th>
                  <td className="px-4 py-2.5 font-mono text-mono-sm text-on-surface">
                    {selectedVariant?.weightKg ? `${selectedVariant.weightKg} kg` : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
