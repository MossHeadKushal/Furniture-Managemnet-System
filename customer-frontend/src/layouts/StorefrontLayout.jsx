import { useQuery } from '@tanstack/react-query';
import { Heart, LogOut, Menu, Package, Search, ShoppingBag, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchCart, fetchWishlist } from '../services/shopService';

export function StorefrontLayout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: () => fetchCart('white_glove'),
    enabled: isAuthenticated,
  });

  const { data: wishlist = [] } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
    enabled: isAuthenticated,
  });

  const cartCount = isAuthenticated ? cart?.itemCount || 0 : 0;
  const wishlistCount = isAuthenticated ? wishlist.length : 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Announcement Bar */}
      <div className="bg-dark-walnut text-on-dark-walnut py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <p className="font-body text-body-sm">
            Complimentary White-Glove Delivery in Kathmandu Valley on Orders Over NPR 75,000
          </p>
          <span className="font-mono text-mono-sm text-warm-beige">Currency: NPR</span>
        </div>
      </div>

      {/* Primary Header */}
      <header className="bg-surface-container-low border-b border-outline-variant sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20 gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileOpen((o) => !o)}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-outline-variant text-on-surface hover:border-primary"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link
                to={user?.businessStatus === 'approved' ? '/b2b' : '/business/register'}
                className="hidden lg:inline-flex items-center font-label text-label-sm uppercase tracking-wider text-primary hover:text-charcoal-black border-r border-outline-variant pr-4 py-1 shrink-0"
              >
                B2B / Wholesale
              </Link>
              <Link to="/" className="flex items-center gap-2.5 shrink-0">
                <span className="w-7 h-7 rounded-sm bg-primary text-on-primary flex items-center justify-center font-headline text-title-md">
                  S
                </span>
                <span className="font-headline text-headline-sm text-on-surface tracking-tight">
                  SWASTIK INTERIOR
                </span>
              </Link>
            </div>

            <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
              <Link
                to="/"
                className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
              >
                Home
              </Link>
              <Link
                to="/products"
                className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
              >
                Shop
              </Link>
              <Link
                to="/categories"
                className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
              >
                Categories
              </Link>
              <Link
                to="/about"
                className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
              >
                Contact Us
              </Link>
              {isAuthenticated && (
                <Link
                  to="/orders"
                  className="font-label text-label-md text-on-surface-variant hover:text-primary py-1"
                >
                  My Orders
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/products"
                aria-label="Search products"
                className="inline-flex items-center justify-center w-10 h-10 rounded text-on-surface hover:bg-surface"
              >
                <Search className="w-5 h-5" />
              </Link>

              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded text-on-surface hover:bg-surface"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-secondary text-on-secondary font-label text-label-sm flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                aria-label="Shopping cart"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded text-on-surface hover:bg-surface"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant text-on-surface hover:border-primary"
                  >
                    <User className="w-4 h-4" />
                    <span className="font-label text-label-md hidden sm:inline">
                      {user?.fullName}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant text-on-surface-variant hover:border-error hover:text-error"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-3.5 py-2 rounded border border-outline-variant font-label text-label-md text-on-surface hover:border-primary"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="px-3.5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-charcoal-black"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-outline-variant bg-surface-container-low px-4 py-4 flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Shop
            </Link>
            <Link to="/categories" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Categories
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Contact Us
            </Link>
            <Link
              to={user?.businessStatus === 'approved' ? '/b2b' : '/business/register'}
              onClick={() => setMobileOpen(false)}
              className="font-label text-label-md text-primary py-1"
            >
              B2B / Wholesale
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Cart ({cartCount})
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/orders" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
                  My Orders
                </Link>
                <Link to="/addresses" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
                  Saved Addresses
                </Link>
              </>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-charcoal-black text-on-charcoal-black py-12 border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-on-surface-variant">
          <div className="flex flex-col gap-2">
            <span className="font-headline text-headline-sm text-pure-white">SWASTIK INTERIOR</span>
            <p className="font-body text-body-sm text-warm-beige">
              Handcrafted solid timber furniture for Nepalese homes, hospitality, and workspaces.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-md text-pure-white uppercase">Catalog</h3>
            <Link to="/products" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              All Furniture
            </Link>
            <Link to="/categories" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Categories
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-md text-pure-white uppercase">Account</h3>
            <Link to="/profile" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Profile
            </Link>
            <Link to="/orders" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Order History
            </Link>
            <Link to="/addresses" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Saved Addresses
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-md text-pure-white uppercase">Business</h3>
            <Link to="/business/register" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              B2B Registration
            </Link>
            <Link to="/business/status" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Approval Status
            </Link>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-body text-body-sm text-warm-beige">
            © 2026 Swastik Interior. All rights reserved.
          </p>
          <p className="font-mono text-mono-sm text-warm-beige inline-flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" />
            <span>Kathmandu • Lalitpur • Pokhara</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
