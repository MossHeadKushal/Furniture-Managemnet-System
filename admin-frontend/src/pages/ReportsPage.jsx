import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import {
  fetchCustomerReport,
  fetchInventoryReport,
  fetchOrderReport,
  fetchSalesReport,
} from '../services/reportsService';
import { formatNPR } from '../utils/formatCurrency';

export function ReportsPage() {
  const [tab, setTab] = useState('sales');
  const [period, setPeriod] = useState('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderPage, setOrderPage] = useState(1);

  const { data: sales, isLoading: loadingSales } = useQuery({
    queryKey: ['report-sales', period, startDate, endDate],
    queryFn: () =>
      fetchSalesReport({
        period,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    enabled: tab === 'sales',
  });

  const { data: inv, isLoading: loadingInv } = useQuery({
    queryKey: ['report-inventory'],
    queryFn: fetchInventoryReport,
    enabled: tab === 'inventory',
  });

  const { data: cust, isLoading: loadingCust } = useQuery({
    queryKey: ['report-customers', startDate, endDate],
    queryFn: () =>
      fetchCustomerReport({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    enabled: tab === 'customers',
  });

  const { data: ord, isLoading: loadingOrd } = useQuery({
    queryKey: ['report-orders', startDate, endDate, orderStatus, orderPage],
    queryFn: () =>
      fetchOrderReport({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: orderStatus,
        page: orderPage,
        limit: 15,
      }),
    enabled: tab === 'orders',
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Analytics &amp; Reports
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Sales, inventory valuation, customer rankings, and order settlement reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setOrderPage(1);
            }}
            className="px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded text-body-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setOrderPage(1);
            }}
            className="px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded text-body-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sales', label: 'Sales Analytics' },
          { id: 'inventory', label: 'Inventory Reports' },
          { id: 'customers', label: 'Customer Reports' },
          { id: 'orders', label: 'Order Reports' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded font-label text-label-md ${
              tab === t.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sales' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <span className="font-label text-label-md">Granularity:</span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded text-body-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          {loadingSales ? (
            <div className="h-40 bg-surface-container-low border border-outline-variant rounded animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-surface-container-low border border-outline-variant rounded p-6">
                <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
                  Best-Selling Products
                </h2>
                {(sales?.bestSellingProducts || []).map((p) => (
                  <div key={p.productId} className="flex justify-between py-2 text-body-sm">
                    <span>
                      {p.productName} ({p.unitsSold} sold)
                    </span>
                    <span className="font-mono">{formatNPR(p.revenue)}</span>
                  </div>
                ))}
                {(sales?.bestSellingProducts || []).length === 0 && (
                  <p className="text-body-sm text-on-surface-variant">No sales yet.</p>
                )}
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded p-6">
                <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
                  Sales by Category
                </h2>
                {(sales?.salesByCategory || []).map((c) => (
                  <div key={c.categoryId} className="flex justify-between py-2 text-body-sm">
                    <span>
                      {c.categoryName} ({c.unitsSold} units)
                    </span>
                    <span className="font-mono">{formatNPR(c.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="flex flex-col gap-6">
          {loadingInv ? (
            <div className="h-40 bg-surface-container-low border border-outline-variant rounded animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Total Physical</p>
                  <p className="font-headline text-headline-md">{inv?.summary?.totalPhysical}</p>
                </div>
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Available</p>
                  <p className="font-headline text-headline-md">{inv?.summary?.totalAvailable}</p>
                </div>
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Cost Valuation</p>
                  <p className="font-headline text-headline-sm">
                    {formatNPR(inv?.summary?.costValuation)}
                  </p>
                </div>
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Out of Stock</p>
                  <p className="font-headline text-headline-md text-error">
                    {(inv?.outOfStock || []).length}
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded p-6">
                <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
                  Warehouse Valuation Breakdown
                </h2>
                {(inv?.warehouseStock || []).map((w) => (
                  <div key={w.warehouseId} className="flex justify-between py-2 text-body-sm">
                    <span>
                      {w.warehouseName} ({w.warehouseCode}) — {w.availableQty} avail
                    </span>
                    <span className="font-mono">{formatNPR(w.valuation)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'customers' && (
        <div className="flex flex-col gap-6">
          {loadingCust ? (
            <div className="h-40 bg-surface-container-low border border-outline-variant rounded animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-surface-container-low border border-outline-variant rounded p-6">
                <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
                  Top Business Customers
                </h2>
                {(cust?.topBusinessCustomers || []).map((b) => (
                  <div key={b.businessId} className="flex justify-between py-2 text-body-sm">
                    <span>
                      {b.businessName} ({b.orderCount} orders)
                    </span>
                    <span className="font-mono">{formatNPR(b.totalSpent)}</span>
                  </div>
                ))}
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded p-6">
                <h2 className="font-headline text-headline-sm pb-3 mb-3 border-b border-outline-variant">
                  Customer Order History Summary
                </h2>
                {(cust?.customerOrderHistory || []).slice(0, 10).map((c) => (
                  <div key={c.userId} className="flex justify-between py-2 text-body-sm">
                    <span>
                      {c.fullName} ({c.role}) — {c.orderCount} order(s)
                    </span>
                    <span className="font-mono">{formatNPR(c.totalSpent)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="flex flex-col gap-6">
          {loadingOrd ? (
            <div className="h-40 bg-surface-container-low border border-outline-variant rounded animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Delivered Orders</p>
                  <p className="font-headline text-headline-md">{ord?.deliveredCount || 0}</p>
                </div>
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">Cancelled Orders</p>
                  <p className="font-headline text-headline-md">{ord?.cancelledCount || 0}</p>
                </div>
                <div className="p-4 bg-surface-container-low border border-outline-variant rounded">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Outstanding Payments
                  </p>
                  <p className="font-headline text-headline-sm text-warning">
                    {formatNPR(ord?.outstandingPayments || 0)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <select
                  value={orderStatus}
                  onChange={(e) => {
                    setOrderStatus(e.target.value);
                    setOrderPage(1);
                  }}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded text-body-sm"
                >
                  <option value="all">All Order Statuses</option>
                  {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded divide-y divide-outline-variant">
                {(ord?.orders || []).map((o) => (
                  <div key={o.id} className="p-4 flex items-center justify-between gap-4 text-body-sm">
                    <div>
                      <p className="font-mono text-primary">{o.orderNumber}</p>
                      <p className="text-on-surface-variant">
                        {o.customerName} • {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge variant="neutral">{o.orderStatus}</StatusBadge>
                      <StatusBadge variant={o.paymentStatus === 'paid' ? 'success' : 'warning'}>
                        {o.paymentStatus}
                      </StatusBadge>
                      <span className="font-mono">{formatNPR(o.totalAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
