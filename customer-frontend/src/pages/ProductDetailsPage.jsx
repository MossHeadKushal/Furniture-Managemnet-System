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
  const [heartPop, setHeartPop] = useState(false);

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
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-on-surface-variant">
        Loading product details...
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-error">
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
    setHeartPop(true);
    window.setTimeout(() => setHeartPop(false), 350);
    wishlistMutation.mutate();
  };

  const displayPrice = pricing ? pricing.effectivePrice : selectedVariant?.retailPrice;
  const isOutOfStock =
    product.productType === 'standard' && inventory && !inventory.inStock;

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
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
          <div className="aspect-[4/3] bg-surface-container-low rounded-xl overflow-hidden flex items-center justify-center">
            {selectedImageUrl ? (
              <img
                key={selectedImageUrl}
                src={selectedImageUrl}
                alt={product.name}
                className="animate-crossfade w-full h-full object-cover"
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
                    className={`aspect-[4/3] rounded-lg overflow-hidden bg-surface-container-low transition-all ${
                      isSelected ? 'ring-2 ring-primary' : 'opacity-80 hover:opacity-100'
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
          <div className="flex flex-col gap-2 pb-5">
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
              </div>
            </div>

            <h1 className="font-headline text-headline-lg text-on-surface">{product.name}</h1>

            <div className="flex items-baseline gap-3 pt-1">
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {displayPrice !== undefined ? formatNPR(displayPrice) : 'Price on request'}
              </p>
              {pricing?.isApprovedBusiness &&
                pricing.effectivePrice < pricing.retailPrice && (
                  <span className="font-body text-body-lg text-on-surface-variant line-through tabular-nums">
                    {formatNPR(pricing.retailPrice)}
                  </span>
                )}
            </div>

            {product.description && (
              <p className="font-body text-body-lg text-on-surface-variant pt-2 max-w-prose">
                {product.description}
              </p>
            )}
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full bg-[#FAFAFA]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center rounded-full hover:bg-surface-container"
                >
                  -
                </button>
                <span className="w-10 text-center font-mono text-mono-md tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-10 h-11 flex items-center justify-center rounded-full hover:bg-surface-container"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!selectedVariant || isOutOfStock || addToCartMutation.isPending}
                onClick={handleAddToCart}
                className="btn-sweep flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 bg-primary text-on-primary rounded-full font-label text-label-lg disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Save to wishlist"
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'bg-primary-container text-primary'
                    : 'bg-[#FAFAFA] text-on-surface hover:bg-primary-container/50'
                }`}
              >
                <Heart
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isWishlisted ? 'fill-primary' : ''
                  } ${heartPop ? 'animate-pop' : ''}`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || isOutOfStock || buyNowMutation.isPending}
              onClick={handleBuyNow}
              className="btn-sweep-secondary w-full py-3 px-6 bg-[#FAFAFA] text-primary rounded-full font-label text-label-lg disabled:opacity-50"
            >
              {buyNowMutation.isPending ? 'Preparing Checkout...' : 'Proceed to Checkout'}
            </button>

            {cartFeedback.text && (
              <div
                className={`animate-slide-in-up p-3 rounded-lg font-body text-body-sm flex items-center justify-between ${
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
                      className={`p-3.5 rounded-lg text-left transition-colors flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-primary-container/70 ring-1 ring-primary/40'
                          : 'bg-[#FAFAFA] hover:bg-surface-container'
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
          <div className="bg-[#FAFAFA] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse bg-transparent">
              <tbody className="font-body text-body-sm">
                <tr>
                  <th className="px-5 py-3 text-on-surface-variant font-normal w-36">Brand</th>
                  <td className="px-5 py-3 text-on-surface font-medium">{product.brand}</td>
                </tr>
                <tr>
                  <th className="px-5 py-3 text-on-surface-variant font-normal">Material</th>
                  <td className="px-5 py-3 text-on-surface font-medium">
                    {selectedVariant?.material || product.material || '—'}
                  </td>
                </tr>
                <tr>
                  <th className="px-5 py-3 text-on-surface-variant font-normal">Dimensions</th>
                  <td className="px-5 py-3 font-mono text-mono-sm text-on-surface font-medium">
                    {selectedVariant?.size || '—'}
                  </td>
                </tr>
                <tr>
                  <th className="px-5 py-3 text-on-surface-variant font-normal">Weight</th>
                  <td className="px-5 py-3 font-mono text-mono-sm text-on-surface font-medium">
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
