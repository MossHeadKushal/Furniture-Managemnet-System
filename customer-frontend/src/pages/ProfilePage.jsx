import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { OrderTimeline } from '../components/OrderTimeline';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { fetchUserProfile, updateUserProfile } from '../services/authService';
import { formatImageUrl } from '../services/catalogService';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  fetchMyOrders,
  fetchOrderDetails,
  fetchWishlist,
  removeFromWishlist,
  updateAddress,
} from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

const VALID_TABS = [
  'account',
  'password',
  'orders',
  'timeline',
  'addresses',
  'wishlist',
  'settings',
];

const ORDER_STATUS_FILTERS = [
  'all',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

function OrderHistoryCard({ ord, onTrackTimeline }) {
  const [expanded, setExpanded] = useState(false);

  const { data: fullOrder, isLoading: loadingDetails } = useQuery({
    queryKey: ['order-inline-details', ord.id],
    queryFn: () => fetchOrderDetails(ord.id),
    enabled: expanded,
  });

  const imgUrl = formatImageUrl(ord.primaryImage);
  const statusVariant =
    ord.orderStatus === 'delivered'
      ? 'success'
      : ord.orderStatus === 'cancelled'
        ? 'error'
        : 'warning';

  const paymentVariant = ord.paymentStatus === 'paid' ? 'success' : 'neutral';

  return (
    <div className="p-5 sm:p-6 flex flex-col gap-4 hover:bg-surface/40 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={ord.previewProductName || ord.orderNumber}
              className="w-16 h-14 rounded-lg object-cover border border-outline-variant shrink-0"
            />
          ) : (
            <div className="w-16 h-14 rounded-lg bg-surface-container border border-outline-variant flex items-center justify-center text-on-surface-variant shrink-0">
              <Package className="w-6 h-6" />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-mono-md text-primary font-semibold">
                {ord.orderNumber}
              </span>
              <StatusBadge variant={statusVariant}>
                {String(ord.orderStatus || 'pending').toUpperCase()}
              </StatusBadge>
              {ord.paymentStatus && (
                <StatusBadge variant={paymentVariant}>
                  Payment: {String(ord.paymentStatus).toUpperCase()}
                </StatusBadge>
              )}
            </div>

            <p className="font-title text-title-md text-on-surface">
              {ord.previewProductName || 'Furniture Order'}
              {ord.itemCount > 1 ? ` (+${ord.itemCount - 1} more)` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-on-surface-variant">
              <span>Placed: {new Date(ord.createdAt).toLocaleString()}</span>
              <span>Payment: {String(ord.paymentMethod || 'N/A').toUpperCase()}</span>
              <span>
                Delivery: {String(ord.deliveryMethod || 'standard').replace(/_/g, ' ')}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 ml-auto">
          <span className="font-title text-[22px] font-bold text-on-surface tabular-nums">
            {formatNPR(ord.totalAmount)}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-outline-variant bg-surface font-label text-label-sm text-on-surface hover:border-primary transition-colors"
            >
              <span>{expanded ? 'Hide Details' : 'All Details'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onTrackTimeline(ord.id)}
              className="btn-sweep-secondary px-3.5 py-1.5 rounded-full border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary"
            >
              Track Timeline
            </button>
            <Link
              to={`/orders/${ord.id}`}
              className="btn-sweep px-4 py-1.5 rounded-full bg-primary text-on-primary border border-primary font-label text-label-sm"
            >
              Full Page
            </Link>
          </div>
        </div>
      </div>

      {/* Expanded Full Order Details */}
      {expanded && (
        <div className="mt-1 pt-4 border-t border-outline-variant bg-surface rounded-lg p-4 sm:p-5 flex flex-col gap-4 animate-slide-in-up">
          {loadingDetails ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              Loading full order details...
            </p>
          ) : fullOrder ? (
            <>
              {/* Line Items */}
              <div className="flex flex-col gap-2">
                <h4 className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
                  Ordered Items ({fullOrder.items?.length || 0})
                </h4>
                <div className="divide-y divide-outline-variant border border-outline-variant rounded-lg bg-surface-container-low">
                  {(fullOrder.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-on-surface">
                          {item.productName}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {item.variantName || item.sku || 'Standard'} • Qty: {item.quantity} ×{' '}
                          {formatNPR(item.unitPrice)}
                        </span>
                      </div>
                      <span className="font-title text-title-lg font-bold text-on-surface tabular-nums">
                        {formatNPR(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial & Shipping Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-outline-variant bg-surface-container-low flex flex-col gap-1.5">
                  <h4 className="font-label text-label-md uppercase tracking-wider text-on-surface-variant mb-1">
                    Shipping &amp; Delivery
                  </h4>
                  {fullOrder.shippingAddress ? (
                    <>
                      <p className="font-title text-title-sm text-on-surface">
                        {fullOrder.shippingAddress.recipientName || fullOrder.shippingAddress.label}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {fullOrder.shippingAddress.streetAddress}, {fullOrder.shippingAddress.city},{' '}
                        {fullOrder.shippingAddress.province}
                      </p>
                      {fullOrder.shippingAddress.phone && (
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          Phone: {fullOrder.shippingAddress.phone}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Delivery Method: {String(fullOrder.deliveryMethod || 'standard').replace(/_/g, ' ')}
                    </p>
                  )}
                  {fullOrder.notes && (
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      Note: {fullOrder.notes}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-lg border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                  <h4 className="font-label text-label-md uppercase tracking-wider text-on-surface-variant mb-1">
                    Payment Summary
                  </h4>
                  <div className="flex justify-between font-body text-body-sm">
                    <span className="text-on-surface-variant">Subtotal</span>
                    <span className="font-mono tabular-nums">{formatNPR(fullOrder.subtotalAmount)}</span>
                  </div>
                  {Number(fullOrder.discountAmount || 0) > 0 && (
                    <div className="flex justify-between font-body text-body-sm text-success">
                      <span>Discount</span>
                      <span className="font-mono tabular-nums">
                        -{formatNPR(fullOrder.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-body text-body-sm">
                    <span className="text-on-surface-variant">Delivery Charge</span>
                    <span className="font-mono tabular-nums">
                      {Number(fullOrder.deliveryCharge || 0) === 0
                        ? 'Complimentary'
                        : formatNPR(fullOrder.deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-outline-variant">
                    <span className="font-title text-title-md text-on-surface">Total Paid / Due</span>
                    <span className="font-title text-[20px] font-bold text-primary tabular-nums">
                      {formatNPR(fullOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="font-body text-body-sm text-error">
              Unable to load detailed order breakdown.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(
    VALID_TABS.includes(initialTab) ? initialTab : 'account'
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    preferredContact: 'phone',
    dateOfBirth: '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('swastik_user_prefs');
      return saved
        ? JSON.parse(saved)
        : { orderUpdates: true, deliveryAlerts: true, promotionalOffers: false };
    } catch {
      return { orderUpdates: true, deliveryAlerts: true, promotionalOffers: false };
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const emptyAddressForm = {
    label: 'Home',
    recipientName: '',
    phone: '',
    province: 'Bagmati',
    city: '',
    streetAddress: '',
    postalCode: '',
    isDefault: false,
  };
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(emptyAddressForm);
  const [addressFeedback, setAddressFeedback] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
    setMobileSidebarOpen(false);
    setMessage('');
    setError('');
  };

  const { data: ordersData, isLoading: loadingOrders } = useQuery({
    queryKey: ['my-orders-dashboard'],
    queryFn: () => fetchMyOrders({ limit: 50 }),
  });

  const { data: addresses = [], isLoading: loadingAddresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: fetchAddresses,
  });

  const { data: wishlist = [], isLoading: loadingWishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
  });

  const removeWishlistMutation = useMutation({
    mutationFn: removeFromWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const saveAddressMutation = useMutation({
    mutationFn: (payload) =>
      editingAddressId ? updateAddress(editingAddressId, payload) : createAddress(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setAddressFeedback(editingAddressId ? 'Address updated.' : 'Address added.');
      setEditingAddressId(null);
      setAddressForm(emptyAddressForm);
      setAddressFormOpen(false);
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setAddressFeedback('Address removed.');
    },
  });

  const orders = ordersData?.orders || [];

  useEffect(() => {
    if (orders.length > 0 && !selectedOrderId) {
      setSelectedOrderId(orders[0].id);
    }
  }, [orders, selectedOrderId]);

  useEffect(() => {
    fetchUserProfile()
      .then((data) => {
        setProfile({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          preferredContact: data.preferredContact === 'email' ? 'email' : 'phone',
          dateOfBirth: data.dateOfBirth ? String(data.dateOfBirth).slice(0, 10) : '',
        });
      })
      .catch(() => setError('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const payload = {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        preferredContact: profile.preferredContact,
        dateOfBirth: profile.dateOfBirth || null,
      };
      await updateUserProfile(payload);
      await refreshUser();
      setMessage('Account information updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('Password updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleSettingsSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await updateUserProfile({ preferredContact: profile.preferredContact });
      localStorage.setItem('swastik_user_prefs', JSON.stringify(notifPrefs));
      await refreshUser();
      setMessage('Settings and preferences saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-body text-body-md text-on-surface-variant">
        Loading your dashboard...
      </div>
    );
  }

  const totalSpent = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const activeOrder = orders.find((o) => o.id === selectedOrderId) || orders[0] || null;

  const filteredOrders = orders.filter((ord) => {
    const matchesStatus =
      orderStatusFilter === 'all' ||
      String(ord.orderStatus || '').toLowerCase() === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(ord.orderNumber || '').toLowerCase().includes(q) ||
      String(ord.previewProductName || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const userInitials = (user?.fullName || profile.fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const b2bTarget =
    user?.businessStatus === 'approved'
      ? '/b2b'
      : user?.businessStatus
        ? '/business/status'
        : '/business/register';

  const sidebarItems = [
    { id: 'account', label: 'Account Info', icon: User },
    { id: 'password', label: 'Password Change', icon: KeyRound },
    { id: 'orders', label: 'Orders History', icon: Package, badge: orders.length },
    { id: 'timeline', label: 'Order Timeline', icon: Clock },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin, badge: addresses.length },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlist.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderSidebarContent = () => (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col">
      {/* User Identity Header */}
      <div className="p-5 border-b border-outline-variant bg-surface flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full bg-primary text-on-primary font-headline text-headline-sm flex items-center justify-center shrink-0">
          {userInitials}
        </div>
        <div className="min-w-0">
          <p className="font-title text-title-md text-on-surface truncate">
            {user?.fullName || profile.fullName}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant truncate">
            {user?.email || profile.email || profile.phone}
          </p>
          <div className="mt-1">
            {user?.businessStatus ? (
              <StatusBadge
                variant={
                  user.businessStatus === 'approved'
                    ? 'success'
                    : user.businessStatus === 'rejected'
                      ? 'error'
                      : 'warning'
                }
              >
                B2B: {user.businessStatus}
              </StatusBadge>
            ) : (
              <StatusBadge variant="success">Personal</StatusBadge>
            )}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Dashboard sections" className="p-3 flex flex-col gap-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg font-label text-label-md transition-colors ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface hover:bg-surface hover:text-primary'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[14px] font-semibold tabular-nums ${
                    active
                      ? 'bg-on-primary/20 text-on-primary'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="my-2 border-t border-outline-variant" />

        <Link
          to={b2bTarget}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label text-label-md text-primary bg-primary-container/35 hover:bg-primary-container/60 transition-colors"
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span>
            {user?.businessStatus === 'approved'
              ? 'B2B Wholesale Portal'
              : user?.businessStatus
                ? 'Business Status'
                : 'Register Business (B2B)'}
          </span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label text-label-md text-error hover:bg-error-container/40 transition-colors mt-1"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Log Out</span>
        </button>
      </nav>
    </div>
  );

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-2 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-primary">
            Customer Dashboard
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mt-0.5">
            Welcome back, {user?.fullName || profile.fullName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen((o) => !o)}
          className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-outline-variant bg-surface-container-low font-label text-label-md text-on-surface"
        >
          {mobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>Dashboard Menu</span>
        </button>
      </div>

      {/* Main Layout: Left Sidebar + Large Content Field */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile Collapsible Sidebar */}
        {mobileSidebarOpen && (
          <div className="lg:hidden col-span-1 animate-slide-in-up">{renderSidebarContent()}</div>
        )}

        {/* Desktop Sticky Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24">
          {renderSidebarContent()}
        </aside>

        {/* Large Main Content Area */}
        <div className="lg:col-span-9 flex flex-col gap-6">
          {message && (
            <div className="p-4 rounded-lg bg-success-container text-on-success-container border border-outline-variant font-body text-body-md">
              {message}
            </div>
          )}
          {error && (
            <div className="p-4 rounded-lg bg-error-container text-on-error-container border border-outline-variant font-body text-body-md">
              {error}
            </div>
          )}

          {/* Section 1: Account Info */}
          {activeTab === 'account' && (
            <div className="flex flex-col gap-6">
              {/* Summary Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex items-center gap-3.5">
                  <span className="w-11 h-11 rounded-full bg-primary-container/60 text-primary flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant uppercase">
                      Total Orders
                    </p>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                      {orders.length}
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex items-center gap-3.5">
                  <span className="w-11 h-11 rounded-full bg-primary-container/60 text-primary flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant uppercase">
                      Total Spend
                    </p>
                    <p className="font-title text-[20px] font-bold text-on-surface tabular-nums">
                      {formatNPR(totalSpent)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleTabChange('addresses')}
                  className="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex items-center gap-3.5 hover:border-primary transition-colors text-left"
                >
                  <span className="w-11 h-11 rounded-full bg-primary-container/60 text-primary flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant uppercase">
                      Addresses
                    </p>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                      {addresses.length}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('wishlist')}
                  className="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex items-center gap-3.5 hover:border-primary transition-colors text-left"
                >
                  <span className="w-11 h-11 rounded-full bg-primary-container/60 text-primary flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant uppercase">
                      Wishlist
                    </p>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                      {wishlist.length}
                    </p>
                  </div>
                </button>
              </div>

              {/* Account Information Form */}
              <form
                onSubmit={handleProfileSave}
                className="bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-5"
              >
                <div className="pb-3 border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Account Information
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Keep your personal contact details up to date for smooth order delivery.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Full Name</span>
                    <input
                      type="text"
                      required
                      value={profile.fullName}
                      onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Email Address</span>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Phone Number</span>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Date of Birth</span>
                    <input
                      type="date"
                      value={profile.dateOfBirth}
                      onChange={(e) => setProfile((p) => ({ ...p, dateOfBirth: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 md:col-span-2">
                    <span className="font-label text-label-md text-on-surface">
                      Preferred Contact Method
                    </span>
                    <select
                      value={profile.preferredContact}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, preferredContact: e.target.value }))
                      }
                      className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                      <option value="phone">Phone</option>
                      <option value="email">Email</option>
                    </select>
                  </label>
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Account Details'}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Section 2: Password Change */}
          {activeTab === 'password' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <form
                onSubmit={handlePasswordChange}
                className="xl:col-span-7 bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-5"
              >
                <div className="pb-3 border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Password Change
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Update your password regularly to keep your account secure.
                  </p>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Current Password</span>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      required
                      value={passwords.currentPassword}
                      onChange={(e) =>
                        setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 pr-10 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                      onClick={() => setShowCurrentPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary"
                    >
                      {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">New Password</span>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={passwords.newPassword}
                      onChange={(e) =>
                        setPasswords((p) => ({ ...p, newPassword: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 pr-10 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Must be at least 8 characters long.
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">
                    Confirm New Password
                  </span>
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={passwords.confirmPassword}
                    onChange={(e) =>
                      setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
                    }
                    className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="pt-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Updating...' : 'Update Password'}
                  </Button>
                </div>
              </form>

              <div className="xl:col-span-5 bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col gap-4 h-fit">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-primary-container/60 text-primary flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    Security Guidelines
                  </h3>
                </div>
                <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-variant list-disc pl-5">
                  <li>Use at least 8 characters with a mix of letters, numbers, and symbols.</li>
                  <li>Avoid reusing passwords from other websites or email accounts.</li>
                  <li>Contact support immediately if you notice any unauthorized order activity.</li>
                </ul>
              </div>
            </div>
          )}

          {/* Section 3: Orders History (Large Field with All Details) */}
          {activeTab === 'orders' && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden flex flex-col">
              <div className="p-6 border-b border-outline-variant flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Orders History
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      View complete order breakdowns, payment status, shipping details, and live
                      tracking.
                    </p>
                  </div>

                  <div className="relative w-full sm:max-w-xs">
                    <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order # or item..."
                      className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-full text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                {/* Status Filter Pills */}
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUS_FILTERS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3.5 py-1 rounded-full font-label text-label-sm capitalize border transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {loadingOrders ? (
                <div className="p-8 font-body text-body-md text-on-surface-variant">
                  Loading order history...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center gap-3">
                  <p className="font-body text-body-md text-on-surface-variant">
                    {orders.length === 0
                      ? "You haven't placed any orders yet."
                      : 'No orders match your current search or filter.'}
                  </p>
                  {orders.length === 0 && (
                    <Link
                      to="/products"
                      className="btn-sweep px-5 py-2.5 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
                    >
                      Browse Furniture
                    </Link>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {filteredOrders.map((ord) => (
                    <OrderHistoryCard
                      key={ord.id}
                      ord={ord}
                      onTrackTimeline={(id) => {
                        setSelectedOrderId(id);
                        handleTabChange('timeline');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 4: Order Timeline */}
          {activeTab === 'timeline' && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-6">
              <div className="pb-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">Order Timeline</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Track real-time craftsmanship, dispatch, and white-glove delivery progress.
                  </p>
                </div>

                {orders.length > 0 && (
                  <select
                    value={activeOrder?.id || ''}
                    onChange={(e) => setSelectedOrderId(Number(e.target.value))}
                    className="px-4 py-2 bg-surface border border-outline-variant rounded-full font-mono text-mono-sm text-on-surface"
                  >
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} ({o.orderStatus})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {orders.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-3">
                  <p className="font-body text-body-md text-on-surface-variant">
                    Place an order to track its live delivery timeline here.
                  </p>
                  <Link
                    to="/products"
                    className="btn-sweep px-5 py-2.5 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                <>
                  {/* Quick Order Pills */}
                  {orders.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {orders.slice(0, 6).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSelectedOrderId(o.id)}
                          className={`px-3.5 py-1.5 rounded-full font-mono text-mono-sm border transition-colors ${
                            activeOrder?.id === o.id
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
                          }`}
                        >
                          {o.orderNumber}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Selected Order Banner */}
                  <div className="p-5 rounded-xl bg-surface border border-outline-variant flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-headline text-headline-sm text-on-surface">
                          {activeOrder?.orderNumber}
                        </span>
                        <StatusBadge
                          variant={
                            activeOrder?.orderStatus === 'delivered'
                              ? 'success'
                              : activeOrder?.orderStatus === 'cancelled'
                                ? 'error'
                                : 'warning'
                          }
                        >
                          {String(activeOrder?.orderStatus || 'pending').toUpperCase()}
                        </StatusBadge>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        Placed on {new Date(activeOrder?.createdAt).toLocaleDateString()} •{' '}
                        {String(activeOrder?.deliveryMethod || 'standard').replace(/_/g, ' ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-title text-[22px] font-bold text-primary tabular-nums">
                        {formatNPR(activeOrder?.totalAmount)}
                      </span>
                      <Link
                        to={`/orders/${activeOrder?.id}`}
                        className="btn-sweep px-4 py-2 rounded-full bg-primary text-on-primary border border-primary font-label text-label-sm"
                      >
                        Full Order Details →
                      </Link>
                    </div>
                  </div>

                  {/* Timeline Component */}
                  <div className="py-4">
                    <OrderTimeline orderStatus={activeOrder?.orderStatus} />
                  </div>

                  {/* Fulfillment Note */}
                  <div className="p-4 rounded-lg bg-surface border border-outline-variant flex items-start gap-3">
                    <Truck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div className="font-body text-body-sm text-on-surface-variant">
                      Need to register a 10-year structural warranty or submit a return request?
                      Open{' '}
                      <Link
                        to={`/orders/${activeOrder?.id}`}
                        className="text-primary font-semibold hover:underline"
                      >
                        Full Order Details
                      </Link>{' '}
                      once your order is delivered.
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Section 5: Saved Addresses */}
          {activeTab === 'addresses' && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-outline-variant">
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Saved Delivery Addresses
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Manage your home, office, or project site delivery addresses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (addressFormOpen && !editingAddressId) {
                      setAddressFormOpen(false);
                    } else {
                      setEditingAddressId(null);
                      setAddressForm({
                        ...emptyAddressForm,
                        recipientName: profile.fullName || '',
                        phone: profile.phone || '',
                      });
                      setAddressFormOpen(true);
                    }
                  }}
                  className="btn-sweep inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary border border-primary rounded-full font-label text-label-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>{addressFormOpen && !editingAddressId ? 'Close Form' : 'Add Address'}</span>
                </button>
              </div>

              {addressFeedback && (
                <div className="p-3 rounded-lg bg-success-container text-on-success-container font-body text-body-sm">
                  {addressFeedback}
                </div>
              )}

              {addressFormOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setAddressFeedback('');
                    saveAddressMutation.mutate(addressForm);
                  }}
                  className="p-5 bg-surface rounded-xl flex flex-col gap-3.5"
                >
                  <h3 className="font-headline text-title-lg text-on-surface">
                    {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Label (e.g., Home, Office) *"
                      value={addressForm.label}
                      onChange={(e) => setAddressForm((f) => ({ ...f, label: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Recipient Full Name *"
                      value={addressForm.recipientName}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, recipientName: e.target.value }))
                      }
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone Number *"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm((f) => ({ ...f, phone: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="text"
                      placeholder="Province"
                      value={addressForm.province}
                      onChange={(e) => setAddressForm((f) => ({ ...f, province: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City *"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))}
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="text"
                      placeholder="Postal Code (Optional)"
                      value={addressForm.postalCode}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, postalCode: e.target.value }))
                      }
                      className="px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Street Address / Landmark *"
                      value={addressForm.streetAddress}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, streetAddress: e.target.value }))
                      }
                      className="sm:col-span-2 px-3.5 py-2.5 bg-surface-container-low rounded-lg text-body-sm text-on-surface"
                    />
                  </div>

                  <label className="flex items-center gap-2 font-body text-body-sm text-on-surface w-fit">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, isDefault: e.target.checked }))
                      }
                      className="text-primary"
                    />
                    <span>Set as default delivery address</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={saveAddressMutation.isPending}>
                      {saveAddressMutation.isPending
                        ? 'Saving...'
                        : editingAddressId
                          ? 'Update Address'
                          : 'Save Address'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddressId(null);
                        setAddressForm(emptyAddressForm);
                        setAddressFormOpen(false);
                      }}
                      className="px-4 py-2 bg-surface-container-low text-on-surface rounded-full font-label text-label-md hover:bg-surface-container"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {loadingAddresses ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  Loading addresses...
                </p>
              ) : addresses.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant py-6 text-center">
                  No saved addresses yet. Add one for faster checkout.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-5 bg-surface border border-outline-variant rounded-lg flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-title text-title-md text-on-surface">
                            {addr.label || 'Address'}
                          </span>
                          {addr.isDefault && <StatusBadge variant="success">Default</StatusBadge>}
                        </div>
                        <p className="font-body text-body-sm text-on-surface">
                          {addr.recipientName}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {addr.streetAddress}, {addr.city}, {addr.province}
                        </p>
                        {addr.phone && (
                          <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
                            {addr.phone}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-4 pt-2 border-t border-outline-variant">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddressId(addr.id);
                            setAddressForm({
                              label: addr.label || 'Home',
                              recipientName: addr.recipientName || '',
                              phone: addr.phone || '',
                              province: addr.province || 'Bagmati',
                              city: addr.city || '',
                              streetAddress: addr.streetAddress || '',
                              postalCode: addr.postalCode || '',
                              isDefault: Boolean(addr.isDefault),
                            });
                            setAddressFormOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAddressMutation.mutate(addr.id)}
                          className="inline-flex items-center gap-1.5 font-label text-label-sm text-error hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 6: Wishlist */}
          {activeTab === 'wishlist' && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-outline-variant">
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">My Wishlist</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Saved handcrafted pieces you are considering.
                  </p>
                </div>
                <Link to="/products" className="font-label text-label-md text-primary hover:underline">
                  Explore Catalog →
                </Link>
              </div>

              {loadingWishlist ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  Loading wishlist...
                </p>
              ) : wishlist.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant py-6 text-center">
                  Your wishlist is currently empty.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {wishlist.map((item) => (
                    <div
                      key={item.productId || item.id}
                      className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col justify-between"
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
                            <div className="w-full h-full flex items-center justify-center font-headline text-title-md text-on-surface-variant">
                              Swastik Interior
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
                          className="btn-sweep px-3.5 py-1.5 bg-primary text-on-primary border border-primary rounded-full font-label text-label-sm"
                        >
                          View Piece
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeWishlistMutation.mutate(item.productId)}
                          className="font-label text-label-sm text-error hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 7: Settings */}
          {activeTab === 'settings' && (
            <div className="flex flex-col gap-6">
              <form
                onSubmit={handleSettingsSave}
                className="bg-surface-container-low border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col gap-5"
              >
                <div className="pb-3 border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Account Settings &amp; Preferences
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Control how Swastik Interior communicates order updates and offers.
                  </p>
                </div>

                <label className="flex flex-col gap-1.5 max-w-md">
                  <span className="font-label text-label-md text-on-surface">
                    Primary Contact Channel
                  </span>
                  <select
                    value={profile.preferredContact}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, preferredContact: e.target.value }))
                    }
                    className="px-3.5 py-2.5 bg-surface border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="phone">Phone Call / SMS</option>
                    <option value="email">Email</option>
                  </select>
                </label>

                <div className="flex flex-col gap-3 pt-2">
                  <span className="font-label text-label-md text-on-surface">
                    Notification Preferences
                  </span>
                  {[
                    {
                      key: 'orderUpdates',
                      title: 'Order Confirmation & Status Updates',
                      desc: 'Receive notifications when your order moves from confirmation to dispatch.',
                    },
                    {
                      key: 'deliveryAlerts',
                      title: 'White-Glove Delivery Scheduling',
                      desc: 'Get notified ahead of scheduled in-room placement and delivery arrival.',
                    },
                    {
                      key: 'promotionalOffers',
                      title: 'New Collections & Seasonal Offers',
                      desc: 'Occasional updates on handcrafted timber releases and showroom events.',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-start justify-between gap-4 p-4 rounded-lg bg-surface border border-outline-variant cursor-pointer hover:border-primary/50 transition-colors"
                    >
                      <div>
                        <p className="font-title text-title-sm text-on-surface">{item.title}</p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {item.desc}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(notifPrefs[item.key])}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="mt-1 w-4 h-4 accent-primary rounded"
                      />
                    </label>
                  ))}
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Settings'}
                  </Button>
                </div>
              </form>

              {/* B2B Account & Session Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      B2B / Wholesale Account
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      {user?.businessStatus === 'approved'
                        ? 'Your business account is approved for tiered wholesale pricing and credit.'
                        : user?.businessStatus
                          ? `Your business application status is currently: ${user.businessStatus}.`
                          : 'Apply for a B2B trade account to unlock wholesale pricing and quotations.'}
                    </p>
                  </div>
                  <Link
                    to={b2bTarget}
                    className="btn-sweep-secondary w-fit px-5 py-2 rounded-full border border-primary text-primary font-label text-label-md"
                  >
                    {user?.businessStatus === 'approved'
                      ? 'Open B2B Portal'
                      : user?.businessStatus
                        ? 'Check Business Status'
                        : 'Register Business'}
                  </Link>
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      Security &amp; Session
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      Manage your password or sign out of your current session.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleTabChange('password')}
                      className="btn-sweep-secondary px-4 py-2 rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:border-primary"
                    >
                      Change Password
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-error/40 bg-error-container/40 text-error hover:bg-error hover:text-on-error font-label text-label-md transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
