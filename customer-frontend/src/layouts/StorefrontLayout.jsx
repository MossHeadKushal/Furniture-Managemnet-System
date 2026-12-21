import { useQuery } from '@tanstack/react-query';
import {
  Heart,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import logoImage from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { fetchCart, fetchWishlist } from '../services/shopService';

const POPULAR_SEARCHES = ['Sofa', 'Bed', 'Dining Table', 'Chair', 'Walnut', 'Oak', 'Wardrobe'];

export function StorefrontLayout({ children }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef(null);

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
  const prevCartCountRef = useRef(cartCount);
  const [cartPop, setCartPop] = useState(false);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartPop(true);
      const t = window.setTimeout(() => setCartPop(false), 350);
      prevCartCountRef.current = cartCount;
      return () => window.clearTimeout(t);
    }
    prevCartCountRef.current = cartCount;
    return undefined;
  }, [cartCount]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!searchOpen && !mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, mobileOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const handleQuickSearch = (term) => {
    setSearchTerm(term);
    setSearchOpen(false);
    navigate(`/products?search=${encodeURIComponent(term)}`);
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link-hover font-label text-[14px] font-semibold py-1.5 transition-colors duration-300 ${
      isActive
        ? 'nav-link-active text-primary'
        : 'text-on-surface-variant hover:text-primary'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Primary Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.06)]'
            : 'bg-gradient-to-r from-[#FDEBD6] via-[#FFF6EC] to-white'
        }`}
      >
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={`flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-4 transition-[height] duration-300 ${
              scrolled ? 'h-16' : 'h-20'
            }`}
          >
            <div className="flex items-center gap-3 justify-start">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileOpen((o) => !o)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:border-primary hover:bg-surface transition-all duration-300"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Link to="/" className="flex items-center shrink-0 group">
                <img
                  src={logoImage}
                  alt="Swastik Interior"
                  className="h-11 lg:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
            </div>

            <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/products" className={navLinkClass}>
                Shop
              </NavLink>
              <NavLink to="/about" className={navLinkClass}>
                About Us
              </NavLink>
              <NavLink to="/contact" className={navLinkClass}>
                Contact Us
              </NavLink>
            </nav>

            <div className="flex items-center gap-1.5 shrink-0 justify-end">
              <button
                type="button"
                aria-label="Toggle product search"
                onClick={() => setSearchOpen((o) => !o)}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300 ${
                  searchOpen
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-primary-container/60 hover:text-primary'
                }`}
              >
                {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
              </button>

              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-primary-container/60 hover:text-primary transition-all duration-300"
              >
                <Heart className="w-[18px] h-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-secondary text-on-secondary font-label text-[10px] flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                aria-label="Shopping cart"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-primary-container/60 hover:text-primary transition-all duration-300"
              >
                <ShoppingBag className="w-[18px] h-[18px]" />
                {cartCount > 0 && (
                  <span
                    className={`absolute top-1 right-1 w-4 h-4 rounded-full bg-primary text-on-primary font-label text-[10px] flex items-center justify-center tabular-nums ${
                      cartPop ? 'animate-pop' : ''
                    }`}
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <Link
                  to="/profile"
                  aria-label="Open customer dashboard"
                  className="btn-sweep-secondary ml-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-variant text-[14px] font-semibold text-on-surface hover:border-primary"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">{user?.fullName}</span>
                </Link>
              ) : (
                <div className="flex items-center gap-2 ml-1">
                  <Link
                    to="/login"
                    className="btn-sweep px-5 py-1.5 rounded-full bg-primary text-on-primary border border-primary font-label text-[14px] font-semibold"
                  >
                    Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Global Search Bar Dropdown */}
        {searchOpen && (
          <div className="animate-slide-in-up border-t border-outline-variant bg-pure-white shadow-md">
            <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-3">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center gap-2 border-2 border-primary rounded-full px-4 py-1.5 bg-pure-white focus-within:ring-2 focus-within:ring-primary/20"
              >
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products"
                  className="no-input-chrome flex-1 bg-transparent py-1.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="w-9 h-9 rounded-full bg-charcoal-black text-pure-white flex items-center justify-center hover:bg-primary transition-colors shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label text-label-sm text-on-surface font-semibold mr-1">
                  Popular searches
                </span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handleQuickSearch(term)}
                    className="px-3 py-1 rounded-full border border-outline-variant bg-surface text-body-sm text-on-surface hover:border-primary hover:bg-primary-container/50 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {mobileOpen && (
          <div className="lg:hidden border-t border-outline-variant bg-surface-container-low px-4 py-4 flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Home
            </Link>
            <Link to="/products" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Shop
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="font-label text-label-md py-1">
              Contact Us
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
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-on-surface-variant">
          <div className="flex flex-col gap-2">
            <span className="font-headline text-headline-sm text-pure-white">SWASTIK INTERIORS</span>
            <p className="font-body text-body-sm text-warm-beige">
              Creating beautiful, functional spaces that reflect your unique style and enhance your
              daily living experience with premium interior design solutions.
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
            <h3 className="font-label text-label-md text-pure-white uppercase">About Us</h3>
            <Link to="/about" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Our Story
            </Link>
            <Link to="/about" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Craftsmanship &amp; Warranty
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-md text-pure-white uppercase">Contact Us</h3>
            <Link to="/contact" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Get in Touch
            </Link>
            <Link to="/contact" className="font-body text-body-sm text-warm-beige hover:text-pure-white">
              Showrooms &amp; Inquiries
            </Link>
          </div>
        </div>
        <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-body text-body-sm text-warm-beige">
            © Copyright by Swastik Interiors. All rights reserved.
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
