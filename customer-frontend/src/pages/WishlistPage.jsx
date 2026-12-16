import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatImageUrl } from '../services/catalogService';
import { fetchWishlist, removeFromWishlist } from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

export function WishlistPage() {
  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
  });

  const removeMutation = useMutation({
    mutationFn: removeFromWishlist,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-headline text-headline-lg text-on-surface mb-6">My Wishlist</h1>

      {isLoading ? (
        <p className="font-body text-body-md text-on-surface-variant">Loading wishlist...</p>
      ) : items.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded p-10 text-center flex flex-col items-center gap-4">
          <p className="font-body text-body-md text-on-surface-variant">
            Your wishlist is empty.
          </p>
          <Link
            to="/products"
            className="px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md"
          >
            Browse Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item.wishlistId}
              className="bg-surface-container-low border border-outline-variant rounded overflow-hidden flex flex-col justify-between"
            >
              <div>
                <Link
                  to={`/products/${item.slug}`}
                  className="block aspect-[4/3] bg-surface-container border-b border-outline-variant overflow-hidden"
                >
                  {item.primaryImage ? (
                    <img
                      src={formatImageUrl(item.primaryImage)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-headline text-headline-sm text-on-surface-variant">
                      {item.categoryName}
                    </div>
                  )}
                </Link>
                <div className="p-4">
                  <Link
                    to={`/products/${item.slug}`}
                    className="font-title text-title-md text-on-surface hover:text-primary"
                  >
                    {item.name}
                  </Link>
                  <p className="font-title text-[20px] font-bold text-on-surface mt-1 tabular-nums">
                    {item.minPrice !== null ? formatNPR(item.minPrice) : 'Price on request'}
                  </p>
                </div>
              </div>
              <div className="p-4 pt-3 border-t border-outline-variant flex items-center justify-between">
                <Link
                  to={`/products/${item.slug}`}
                  className="px-3.5 py-2 bg-primary text-on-primary rounded font-label text-label-sm"
                >
                  Select Variant
                </Link>
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(item.productId)}
                  aria-label="Remove from wishlist"
                  className="p-2 text-on-surface-variant hover:text-error"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
