import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { StorefrontLayout } from '../layouts/StorefrontLayout';

const HomePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const ProductsPage = lazy(() =>
  import('../pages/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductDetailsPage = lazy(() =>
  import('../pages/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage }))
);
const AboutPage = lazy(() =>
  import('../pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('../pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = lazy(() => import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('../pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const CartPage = lazy(() => import('../pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('../pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrdersPage = lazy(() =>
  import('../pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const OrderDetailsPage = lazy(() =>
  import('../pages/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage }))
);
const AddressesPage = lazy(() =>
  import('../pages/AddressesPage').then((m) => ({ default: m.AddressesPage }))
);
const WishlistPage = lazy(() =>
  import('../pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const BusinessRegisterPage = lazy(() =>
  import('../pages/BusinessRegisterPage').then((m) => ({ default: m.BusinessRegisterPage }))
);
const BusinessStatusPage = lazy(() =>
  import('../pages/BusinessStatusPage').then((m) => ({ default: m.BusinessStatusPage }))
);
const B2BDashboardPage = lazy(() =>
  import('../pages/B2BDashboardPage').then((m) => ({ default: m.B2BDashboardPage }))
);

export function AppRoutes() {
  return (
    <StorefrontLayout>
      <Suspense
        fallback={
          <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-body text-body-md text-on-surface-variant">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailsPage />} />
          <Route path="/categories" element={<Navigate to="/products" replace />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/cart"
            element={
              <ProtectedRoute>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/addresses"
            element={
              <ProtectedRoute>
                <AddressesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <WishlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/b2b"
            element={
              <ProtectedRoute>
                <B2BDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/register"
            element={
              <ProtectedRoute>
                <BusinessRegisterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/status"
            element={
              <ProtectedRoute>
                <BusinessStatusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={
              <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center flex flex-col items-center gap-4">
                <p className="font-label text-label-sm uppercase tracking-[0.14em] text-primary font-semibold">
                  404
                </p>
                <h1 className="font-headline text-headline-lg text-on-surface">Page Not Found</h1>
                <p className="font-body text-body-md text-on-surface-variant max-w-md">
                  The page you are looking for does not exist or may have been moved.
                </p>
                <Link
                  to="/"
                  className="btn-sweep mt-2 px-6 py-3 bg-primary text-on-primary rounded-full font-label text-label-md"
                >
                  Back to Home
                </Link>
              </div>
            }
          />
        </Routes>
      </Suspense>
    </StorefrontLayout>
  );
}
