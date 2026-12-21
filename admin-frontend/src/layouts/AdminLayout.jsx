import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronRight,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Tags,
  Users,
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
  '/inquiries': 'Customer Inquiries',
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
      { to: '/inquiries', label: 'Inquiries', icon: MessageSquare },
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

function SidebarContent({ adminUser, initials, navClass, onClose, onLogout }) {
  return (
    <div className="flex flex-col h-full bg-pure-white">
      {/* Brand Wordmark */}
      <div className="h-20 px-5 flex items-center justify-between border-b border-soft-grey shrink-0">
        <Link to="/" className="flex items-center" onClick={onClose}>
          <img src={logoImage} alt="Swastik Interior" className="h-12 w-auto object-contain" />
        </Link>
        <button
          type="button"
          onClick={onClose}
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
                    onClick={onClose}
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
            onClick={onLogout}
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
}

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
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label text-[14px] font-semibold transition-colors ${
      isActive
        ? 'bg-[#7B3F00] text-pure-white shadow-sm'
        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-[#7B3F00]'
    }`;

  return (
    <div className="min-h-screen flex bg-pure-white text-on-surface">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#FAFAFA] sticky top-0 h-screen">
        <SidebarContent
          adminUser={adminUser}
          initials={initials}
          navClass={navClass}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full bg-[#FAFAFA] z-10 shadow-xl">
            <SidebarContent
              adminUser={adminUser}
              initials={initials}
              navClass={navClass}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-pure-white sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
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
              <Search className="w-4 h-4 text-[#7B3F00] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-60 lg:w-72 pl-10 pr-4 py-2 rounded-full bg-pure-white border border-[#7B3F00] text-[14px] text-charcoal-black placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-[#7B3F00]/20 transition-colors"
              />
            </form>

            <Link
              to="/orders"
              title="Orders & Notifications"
              className="w-9 h-9 rounded-full border border-outline-variant bg-pure-white flex items-center justify-center text-on-surface-variant hover:border-[#7B3F00] hover:text-[#7B3F00] transition-colors"
            >
              <Bell className="w-4 h-4" />
            </Link>

            <Link
              to="/settings"
              title={adminUser?.fullName || 'Account Settings'}
              className="w-9 h-9 rounded-full bg-[#7B3F00] text-pure-white flex items-center justify-center font-label text-label-sm hover:opacity-90 transition-opacity"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-8 lg:p-10 w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
