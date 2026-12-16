import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { addToWishlist, fetchWishlist, removeFromWishlist } from '../services/shopService';

export function WishlistButton({ productId, className = '' }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: wishlist = [] } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
    enabled: isAuthenticated,
  });

  const isWishlisted =
    isAuthenticated &&
    wishlist.some((item) => item.productId === productId || item.id === productId);

  const toggleMutation = useMutation({
    mutationFn: () => (isWishlisted ? removeFromWishlist(productId) : addToWishlist(productId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!toggleMutation.isPending) {
      toggleMutation.mutate();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={toggleMutation.isPending}
      aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-pure-white border border-outline-variant shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-110 hover:border-primary ${
        isWishlisted
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
      } ${className}`}
    >
      <Heart
        className={`w-[18px] h-[18px] stroke-[2] transition-colors ${
          isWishlisted ? 'text-error fill-error' : 'text-on-surface'
        }`}
      />
    </button>
  );
}
