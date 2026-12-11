import {
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

export function AdminLayout({ children }) {
  const { adminUser, logout } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded font-label text-label-md transition-colors ${
      isActive
        ? 'bg-primary text-on-primary'
        : 'text-on-surface-variant hover:bg-surface hover:text-on-surface'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Admin Top Header */}
      <header className="bg-surface-container-low border-b border-outline-variant sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-sm bg-primary text-on-primary flex items-center justify-center font-headline text-title-md">
              S
            </span>
            <span className="font-headline text-headline-sm text-on-surface">
              Swastik Interior <span className="text-primary">Admin</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="font-body text-body-sm text-on-surface-variant hidden sm:inline">
              {adminUser?.fullName} ({adminUser?.role})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant font-label text-label-sm text-on-surface hover:border-error hover:text-error"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Admin Shell */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="bg-surface-container-low border border-outline-variant rounded p-4 flex flex-col gap-1">
            <div className="px-3 py-3 mb-2 border-b border-outline-variant">
              <p className="font-title text-title-md text-on-surface">Operations Portal</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                B2C &amp; B2B Management
              </p>
            </div>
            <NavLink to="/" end className={navClass}>
              <LayoutDashboard className="w-4 h-4" />
              <span>System Overview</span>
            </NavLink>
            <NavLink to="/products" className={navClass}>
              <Package className="w-4 h-4" />
              <span>Products</span>
            </NavLink>
            <NavLink to="/categories" className={navClass}>
              <FolderTree className="w-4 h-4" />
              <span>Categories</span>
            </NavLink>
            <NavLink to="/warehouses" className={navClass}>
              <Warehouse className="w-4 h-4" />
              <span>Warehouses</span>
            </NavLink>
            <NavLink to="/inventory" className={navClass}>
              <Boxes className="w-4 h-4" />
              <span>Inventory</span>
            </NavLink>
            <NavLink to="/pricing" className={navClass}>
              <Tags className="w-4 h-4" />
              <span>Pricing</span>
            </NavLink>
            <NavLink to="/quotations" className={navClass}>
              <FileText className="w-4 h-4" />
              <span>Quotations</span>
            </NavLink>
            <NavLink to="/orders" className={navClass}>
              <ShoppingCart className="w-4 h-4" />
              <span>Orders &amp; Deliveries</span>
            </NavLink>
            <NavLink to="/suppliers" className={navClass}>
              <Truck className="w-4 h-4" />
              <span>Suppliers</span>
            </NavLink>
            <NavLink to="/purchase-orders" className={navClass}>
              <ClipboardList className="w-4 h-4" />
              <span>Purchase Orders</span>
            </NavLink>
            <NavLink to="/fulfillment" className={navClass}>
              <Wrench className="w-4 h-4" />
              <span>Fulfillment</span>
            </NavLink>
            <NavLink to="/businesses" className={navClass}>
              <Building2 className="w-4 h-4" />
              <span>Business Approvals</span>
            </NavLink>
            <NavLink to="/customers" className={navClass}>
              <Users className="w-4 h-4" />
              <span>Customer List</span>
            </NavLink>
            <NavLink to="/reports" className={navClass}>
              <BarChart3 className="w-4 h-4" />
              <span>Reports &amp; Analytics</span>
            </NavLink>
            <NavLink to="/settings" className={navClass}>
              <Settings className="w-4 h-4" />
              <span>Staff &amp; Settings</span>
            </NavLink>
          </div>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
