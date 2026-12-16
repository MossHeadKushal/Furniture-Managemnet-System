import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronRight,
  ClipboardList,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import logoImage from '../assets/logo.png';
import { useAdminAuth } from '../context/AdminAuthContext';

const ROUTE_TITLES = {
  '/': 'Overview',
  '/orders': 'Orders & Deliveries',
  '/products': 'Products',
  '/inventory': 'Inventory',
  '/customers': 'Customers',
  '/categories': 'Categories',
  '/pricing': 'Pricing',
  '/quotations': 'Quotations',
  '/businesses': 'Business Approvals',
  '/reports': 'Reports & Analytics',
  '/settings': 'Staff & Settings',
};

const NAV_SECTIONS = [
  {
    title: 'Main Menu',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/products', label: 'Products', icon: Package },
      { to: '/inventory', label: 'Inventory', icon: Boxes },
      { to: '/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    title: 'Catalog & Trade',
    items: [
      { to: '/categories', label: 'Categories', icon: FolderTree },
      { to: '/pricing', label: 'Pricing', icon: Tags },
      { to: '/quotations', label: 'Quotations', icon: FileText },
      { to: '/businesses', label: 'B2B Approvals', icon: Building2 },
    ],
  },
  {
    title: 'Admin',
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AdminLayout({ children }) {
  const { adminUser, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/products?search=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/products') ? 'Products' : 'Overview');

  const initials = (adminUser?.fullName || 'Admin')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg font-body text-[13px] font-semibold transition-colors ${
      isActive
        ? 'bg-charcoal-black text-pure-white shadow-sm'
        : 'text-on-surface-variant hover:bg-[#F3F2EF] hover:text-charcoal-black'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-pure-white">
      {/* Brand Wordmark */}
      <div className="h-20 px-5 flex items-center justify-between border-b border-soft-grey shrink-0">
        <Link to="/" className="flex items-center" onClick={() => setSidebarOpen(false)}>
          <img src={logoImage} alt="Swastik Interior" className="h-12 w-auto object-contain" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-on-surface-variant hover:bg-[#F3F2EF]"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-1.5 font-body text-[11px] font-semibold uppercase tracking-wider text-outline">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={navClass}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Profile */}
      <div className="p-3 border-t border-soft-grey shrink-0">
        <div className="flex items-center justify-between gap-2 px-2 py-2 rounded-lg hover:bg-[#F8F8F6] transition-colors">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-primary text-pure-white flex items-center justify-center font-label text-label-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-body text-[13px] font-semibold text-charcoal-black truncate">
                {adminUser?.fullName || 'Administrator'}
              </p>
              <p className="font-body text-[11px] text-outline capitalize truncate">
                {adminUser?.role || 'admin'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
            className="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7F5] text-on-surface">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-soft-grey bg-pure-white sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full bg-pure-white border-r border-soft-grey z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-pure-white border-b border-soft-grey sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-soft-grey text-charcoal-black hover:bg-[#F3F2EF]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-[13px] font-body truncate">
              <Link to="/" className="text-outline hover:text-charcoal-black transition-colors">
                Dashboard
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-outline shrink-0" />
              <span className="font-semibold text-charcoal-black truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <form onSubmit={handleSearch} className="relative hidden md:block">
              <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-56 lg:w-64 pl-9 pr-4 py-1.5 rounded-full bg-[#F7F7F5] border border-soft-grey text-[13px] text-charcoal-black placeholder:text-outline focus:outline-none focus:border-charcoal-black transition-colors"
              />
            </form>

            <Link
              to="/orders"
              title="Orders & Notifications"
              className="w-9 h-9 rounded-full border border-soft-grey bg-pure-white flex items-center justify-center text-on-surface-variant hover:border-charcoal-black hover:text-charcoal-black transition-colors"
            >
              <Bell className="w-4 h-4" />
            </Link>

            <Link
              to="/settings"
              title={adminUser?.fullName || 'Account Settings'}
              className="w-9 h-9 rounded-full bg-primary text-pure-white flex items-center justify-center font-label text-label-sm hover:opacity-90 transition-opacity"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
