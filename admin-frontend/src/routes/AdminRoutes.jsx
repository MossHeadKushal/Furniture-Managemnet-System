import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from '../components/ProtectedAdminRoute';
import { AdminLayout } from '../layouts/AdminLayout';

const AdminLoginPage = lazy(() =>
  import('../pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProductsPage = lazy(() =>
  import('../pages/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductFormPage = lazy(() =>
  import('../pages/ProductFormPage').then((m) => ({ default: m.ProductFormPage }))
);
const ProductDetailAdminPage = lazy(() =>
  import('../pages/ProductDetailAdminPage').then((m) => ({ default: m.ProductDetailAdminPage }))
);
const CategoriesPage = lazy(() =>
  import('../pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const WarehousesPage = lazy(() =>
  import('../pages/WarehousesPage').then((m) => ({ default: m.WarehousesPage }))
);
const InventoryPage = lazy(() =>
  import('../pages/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const PricingPage = lazy(() =>
  import('../pages/PricingPage').then((m) => ({ default: m.PricingPage }))
);
const AdminQuotationsPage = lazy(() =>
  import('../pages/AdminQuotationsPage').then((m) => ({ default: m.AdminQuotationsPage }))
);
const OrdersPaymentsPage = lazy(() =>
  import('../pages/OrdersPaymentsPage').then((m) => ({ default: m.OrdersPaymentsPage }))
);
const SuppliersPage = lazy(() =>
  import('../pages/SuppliersPage').then((m) => ({ default: m.SuppliersPage }))
);
const PurchaseOrdersPage = lazy(() =>
  import('../pages/PurchaseOrdersPage').then((m) => ({ default: m.PurchaseOrdersPage }))
);
const FulfillmentPage = lazy(() =>
  import('../pages/FulfillmentPage').then((m) => ({ default: m.FulfillmentPage }))
);
const BusinessApprovalsPage = lazy(() =>
  import('../pages/BusinessApprovalsPage').then((m) => ({ default: m.BusinessApprovalsPage }))
);
const CustomersPage = lazy(() =>
  import('../pages/CustomersPage').then((m) => ({ default: m.CustomersPage }))
);
const ReportsPage = lazy(() =>
  import('../pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const AdminManagementPage = lazy(() =>
  import('../pages/AdminManagementPage').then((m) => ({ default: m.AdminManagementPage }))
);

function ProtectedShell() {
  return (
    <ProtectedAdminRoute>
      <AdminLayout>
        <Suspense
          fallback={
            <div className="py-12 font-body text-body-md text-on-surface-variant">
              Loading module...
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </AdminLayout>
    </ProtectedAdminRoute>
  );
}

export function AdminRoutes() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface font-body text-body-md text-on-surface-variant">
          Loading...
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<AdminLoginPage />} />
        <Route element={<ProtectedShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/new" element={<ProductFormPage />} />
          <Route path="/products/:id" element={<ProductDetailAdminPage />} />
          <Route path="/products/:id/edit" element={<ProductFormPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/warehouses" element={<WarehousesPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/quotations" element={<AdminQuotationsPage />} />
          <Route path="/orders" element={<OrdersPaymentsPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="/fulfillment" element={<FulfillmentPage />} />
          <Route path="/businesses" element={<BusinessApprovalsPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<AdminManagementPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
