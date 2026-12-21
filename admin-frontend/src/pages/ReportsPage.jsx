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

function ProgressBar({ percent, tone = 'bg-primary' }) {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${tone}`}
        style={{ width: `${safePercent}%` }}
      />
    </div>
  );
}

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

  // Sales derived metrics
  const channels = sales?.b2cVsB2b || [];
  const totalSalesOrders = channels.reduce((sum, c) => sum + (c.orderCount || 0), 0);
  const totalSalesRevenue = channels.reduce((sum, c) => sum + (c.revenue || 0), 0);
  const avgOrderValue = totalSalesOrders > 0 ? totalSalesRevenue / totalSalesOrders : 0;
  const b2bChannel = channels.find((c) => c.orderType === 'b2b');
  const b2bSharePct =
    totalSalesRevenue > 0 ? (((b2bChannel?.revenue || 0) / totalSalesRevenue) * 100).toFixed(1) : '0.0';

  const trends = sales?.trends || [];
  const maxTrendRevenue = Math.max(...trends.map((t) => t.revenue || 0), 1);

  const bestProducts = sales?.bestSellingProducts || [];
  const maxProductRevenue = Math.max(...bestProducts.map((p) => p.revenue || 0), 1);

  const categorySales = sales?.salesByCategory || [];
  const maxCategoryRevenue = Math.max(...categorySales.map((c) => c.revenue || 0), 1);

  // Inventory derived metrics
  const invSummary = inv?.summary || {};
  const potentialMargin = (invSummary.retailValuation || 0) - (invSummary.costValuation || 0);
  const warehouseList = inv?.warehouseStock || [];
  const totalWarehouseVal = warehouseList.reduce((sum, w) => sum + (w.valuation || 0), 0);
  const lowStockList = inv?.lowStock || [];
  const outOfStockList = inv?.outOfStock || [];

  // Customer derived metrics
  const custSummary = cust?.summary || {};
  const totalReg = custSummary.totalRegistrations || 0;
  const activePct = totalReg > 0 ? ((custSummary.activeCustomers / totalReg) * 100).toFixed(0) : 0;
  const bizPct = totalReg > 0 ? ((custSummary.businessCustomers / totalReg) * 100).toFixed(0) : 0;
  const topBiz = cust?.topBusinessCustomers || [];
  const maxBizSpent = Math.max(...topBiz.map((b) => b.totalSpent || 0), 1);

  // Order derived metrics
  const orderStatuses = ord?.byStatus || [];
  const totalStatusOrders = orderStatuses.reduce((sum, s) => sum + (s.orderCount || 0), 0);
  const totalOrderPages = Math.max(1, Math.ceil((ord?.total || 0) / 15));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Analytics &amp; Reports
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Sales performance, inventory valuation, customer rankings, and order settlement insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setOrderPage(1);
            }}
            className="px-3 py-1.5 bg-surface-container-low rounded text-body-sm"
          />
          <input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setOrderPage(1);
            }}
            className="px-3 py-1.5 bg-surface-container-low rounded text-body-sm"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setOrderPage(1);
              }}
              className="px-3 py-1.5 bg-surface-container-low text-on-surface-variant font-label text-label-sm hover:text-primary"
            >
              Clear
            </button>
          )}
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
                : 'bg-surface-container-low text-on-surface'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sales' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <span className="font-label text-label-md text-on-surface-variant">Granularity:</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low rounded text-body-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <span className="font-body text-body-sm text-on-surface-variant">
              Showing {startDate || 'all time'} to {endDate || 'present'}
            </span>
          </div>

          {loadingSales ? (
            <div className="h-48 bg-surface-container-low rounded-xl animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Total Revenue</p>
                  <p className="font-headline text-headline-md text-primary">
                    {formatNPR(totalSalesRevenue)}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Excluding cancelled orders
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Total Orders</p>
                  <p className="font-headline text-headline-md">{totalSalesOrders}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Across {trends.length} {period} interval(s)
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Average Order Value
                  </p>
                  <p className="font-headline text-headline-md">{formatNPR(avgOrderValue)}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Revenue per order
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">B2B Revenue Share</p>
                  <p className="font-headline text-headline-md">{b2bSharePct}%</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {b2bChannel?.orderCount || 0} wholesale order(s)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">
                    Revenue Trend ({period.charAt(0).toUpperCase() + period.slice(1)})
                  </h2>
                  {trends.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">
                      No trend data for the selected range.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {trends.map((t) => {
                        const pct = (t.revenue / maxTrendRevenue) * 100;
                        return (
                          <div
                            key={t.periodStart}
                            className="p-3.5 bg-surface rounded-lg flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between text-body-sm">
                              <span className="font-medium">
                                {new Date(t.periodStart).toLocaleDateString()} ({t.orderCount} orders)
                              </span>
                              <span className="font-mono text-primary">{formatNPR(t.revenue)}</span>
                            </div>
                            <ProgressBar percent={pct} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">Channel Split (B2C vs B2B)</h2>
                  {channels.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">No channel orders yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {channels.map((ch) => {
                        const share =
                          totalSalesRevenue > 0 ? (ch.revenue / totalSalesRevenue) * 100 : 0;
                        return (
                          <div
                            key={ch.orderType}
                            className="p-4 bg-surface rounded-lg flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-title text-title-md uppercase">
                                  {ch.orderType === 'b2b' ? 'B2B Wholesale' : 'B2C Retail'}
                                </p>
                                <p className="text-body-sm text-on-surface-variant">
                                  {ch.orderCount} order(s) • {share.toFixed(1)}% of revenue
                                </p>
                              </div>
                              <span className="font-mono text-mono-md text-primary">
                                {formatNPR(ch.revenue)}
                              </span>
                            </div>
                            <ProgressBar percent={share} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">Best-Selling Products</h2>
                  {bestProducts.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">No sales yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {bestProducts.map((p, idx) => (
                        <div
                          key={p.productId}
                          className="p-3.5 bg-surface rounded-lg flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between gap-3 text-body-sm">
                            <span className="font-medium">
                              #{idx + 1} {p.productName}{' '}
                              <span className="text-on-surface-variant">({p.unitsSold} sold)</span>
                            </span>
                            <span className="font-mono text-primary">{formatNPR(p.revenue)}</span>
                          </div>
                          <ProgressBar percent={(p.revenue / maxProductRevenue) * 100} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">Sales by Category</h2>
                  {categorySales.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">No category sales yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {categorySales.map((c) => {
                        const share =
                          totalSalesRevenue > 0 ? (c.revenue / totalSalesRevenue) * 100 : 0;
                        return (
                          <div
                            key={c.categoryId}
                            className="p-3.5 bg-surface rounded-lg flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-3 text-body-sm">
                              <span className="font-medium">
                                {c.categoryName}{' '}
                                <span className="text-on-surface-variant">
                                  ({c.unitsSold} units • {share.toFixed(1)}%)
                                </span>
                              </span>
                              <span className="font-mono text-primary">{formatNPR(c.revenue)}</span>
                            </div>
                            <ProgressBar percent={(c.revenue / maxCategoryRevenue) * 100} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="flex flex-col gap-6">
          {loadingInv ? (
            <div className="h-48 bg-surface-container-low rounded-xl animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Total Physical</p>
                  <p className="font-headline text-headline-md">{invSummary.totalPhysical || 0}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {invSummary.totalReserved || 0} reserved
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Available Units</p>
                  <p className="font-headline text-headline-md text-success">
                    {invSummary.totalAvailable || 0}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Ready for dispatch
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Cost Valuation</p>
                  <p className="font-headline text-headline-sm">
                    {formatNPR(invSummary.costValuation || 0)}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">Inventory cost</p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Retail Valuation
                  </p>
                  <p className="font-headline text-headline-sm text-primary">
                    {formatNPR(invSummary.retailValuation || 0)}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Est. margin: {formatNPR(potentialMargin)}
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">Stock Alerts</p>
                  <p className="font-headline text-headline-md text-error">
                    {lowStockList.length + outOfStockList.length}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {lowStockList.length} low • {outOfStockList.length} out of stock
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                <h2 className="font-headline text-headline-sm">Warehouse Valuation Breakdown</h2>
                {warehouseList.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">No warehouse stock data.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {warehouseList.map((w) => {
                      const share =
                        totalWarehouseVal > 0 ? (w.valuation / totalWarehouseVal) * 100 : 0;
                      return (
                        <div
                          key={w.warehouseId}
                          className="p-4 bg-surface rounded-lg flex flex-col gap-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
                            <div>
                              <span className="font-title text-title-md">
                                {w.warehouseName} ({w.warehouseCode})
                              </span>
                              <p className="text-on-surface-variant">
                                Physical: {w.physicalQty} • Reserved: {w.reservedQty} • Available:{' '}
                                {w.availableQty}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="font-mono text-primary">
                                {formatNPR(w.valuation)}
                              </span>
                              <p className="text-on-surface-variant">{share.toFixed(1)}% share</p>
                            </div>
                          </div>
                          <ProgressBar percent={share} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">
                    Low Stock Alerts ({lowStockList.length})
                  </h2>
                  {lowStockList.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">
                      All active variants are above reorder levels.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {lowStockList.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 bg-surface rounded-lg flex items-center justify-between gap-3 text-body-sm"
                        >
                          <div>
                            <p className="font-medium">
                              {item.productName} ({item.variantName})
                            </p>
                            <p className="font-mono text-mono-sm text-on-surface-variant">
                              SKU: {item.sku} • {item.warehouseCode}
                            </p>
                          </div>
                          <StatusBadge variant="warning">
                            {item.availableQty} / {item.reorderLevel} min
                          </StatusBadge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">
                    Out of Stock ({outOfStockList.length})
                  </h2>
                  {outOfStockList.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">
                      No out-of-stock variants.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {outOfStockList.map((item, idx) => (
                        <div
                          key={item.variant_id || item.sku || idx}
                          className="p-3.5 bg-surface rounded-lg flex items-center justify-between gap-3 text-body-sm"
                        >
                          <div>
                            <p className="font-medium">
                              {item.product_name || item.productName} (
                              {item.variant_name || item.variantName})
                            </p>
                            <p className="font-mono text-mono-sm text-on-surface-variant">
                              SKU: {item.sku} • {item.warehouse_name || item.warehouseName || 'All'}
                            </p>
                          </div>
                          <StatusBadge variant="error">Out of Stock</StatusBadge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'customers' && (
        <div className="flex flex-col gap-6">
          {loadingCust ? (
            <div className="h-48 bg-surface-container-low rounded-xl animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Total Customers
                  </p>
                  <p className="font-headline text-headline-md">{totalReg}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Registered in selected period
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Active Accounts
                  </p>
                  <p className="font-headline text-headline-md text-success">
                    {custSummary.activeCustomers || 0}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {activePct}% active rate
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Business (B2B) Accounts
                  </p>
                  <p className="font-headline text-headline-md text-primary">
                    {custSummary.businessCustomers || 0}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {bizPct}% of registrations
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">Top Business Customers</h2>
                  {topBiz.length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">
                      No approved business customers yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {topBiz.map((b, idx) => (
                        <div
                          key={b.businessId}
                          className="p-3.5 bg-surface rounded-lg flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-body-sm">
                            <div>
                              <span className="font-medium">
                                #{idx + 1} {b.businessName}
                              </span>
                              <p className="text-on-surface-variant">
                                PAN: {b.panNumber || '—'} • {b.orderCount} order(s)
                              </p>
                            </div>
                            <span className="font-mono text-primary">
                              {formatNPR(b.totalSpent)}
                            </span>
                          </div>
                          <ProgressBar percent={(b.totalSpent / maxBizSpent) * 100} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">
                    Customer Order History Summary
                  </h2>
                  {(cust?.customerOrderHistory || []).length === 0 ? (
                    <p className="text-body-sm text-on-surface-variant">No customer orders yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {(cust?.customerOrderHistory || []).slice(0, 10).map((c) => (
                        <div
                          key={c.userId}
                          className="p-3.5 bg-surface rounded-lg flex flex-wrap items-center justify-between gap-2 text-body-sm"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{c.fullName}</span>
                              <StatusBadge variant={c.role === 'business' ? 'warning' : 'success'}>
                                {c.role === 'business' ? 'Business' : 'Personal'}
                              </StatusBadge>
                            </div>
                            <p className="text-on-surface-variant">
                              {c.email || c.phone} • {c.orderCount} order(s)
                              {c.lastOrderAt
                                ? ` • Last: ${new Date(c.lastOrderAt).toLocaleDateString()}`
                                : ''}
                            </p>
                          </div>
                          <span className="font-mono text-primary">{formatNPR(c.totalSpent)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="flex flex-col gap-6">
          {loadingOrd ? (
            <div className="h-48 bg-surface-container-low rounded-xl animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Matching Orders
                  </p>
                  <p className="font-headline text-headline-md">{ord?.total || 0}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Filter: {orderStatus}
                  </p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Delivered Orders
                  </p>
                  <p className="font-headline text-headline-md text-success">
                    {ord?.deliveredCount || 0}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">Completed</p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Cancelled Orders
                  </p>
                  <p className="font-headline text-headline-md text-error">
                    {ord?.cancelledCount || 0}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">Voided</p>
                </div>
                <div className="p-5 bg-surface-container-low rounded-xl flex flex-col gap-1">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Outstanding Payments
                  </p>
                  <p className="font-headline text-headline-sm text-warning">
                    {formatNPR(ord?.outstandingPayments || 0)}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Pending / partial settlement
                  </p>
                </div>
              </div>

              {orderStatuses.length > 0 && (
                <div className="bg-surface-container-low rounded-xl p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm">Orders by Status</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {orderStatuses.map((s) => {
                      const share =
                        totalStatusOrders > 0 ? (s.orderCount / totalStatusOrders) * 100 : 0;
                      return (
                        <div
                          key={s.orderStatus}
                          className="p-3.5 bg-surface rounded-lg flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between text-body-sm">
                            <span className="font-medium capitalize">
                              {s.orderStatus} ({s.orderCount})
                            </span>
                            <span className="font-mono text-primary">
                              {formatNPR(s.totalAmount)}
                            </span>
                          </div>
                          <ProgressBar percent={share} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={orderStatus}
                  onChange={(e) => {
                    setOrderStatus(e.target.value);
                    setOrderPage(1);
                  }}
                  className="px-3 py-2 bg-surface-container-low rounded text-body-sm"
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

                <div className="flex items-center gap-2 text-body-sm">
                  <button
                    type="button"
                    disabled={orderPage <= 1}
                    onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-surface-container-low disabled:opacity-40 font-label text-label-sm"
                  >
                    Previous
                  </button>
                  <span className="text-on-surface-variant">
                    Page {orderPage} of {totalOrderPages}
                  </span>
                  <button
                    type="button"
                    disabled={orderPage >= totalOrderPages}
                    onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                    className="px-3 py-1.5 bg-surface-container-low disabled:opacity-40 font-label text-label-sm"
                  >
                    Next
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {(ord?.orders || []).map((o) => (
                  <div
                    key={o.id}
                    className="bg-surface-container-low rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-body-sm"
                  >
                    <div>
                      <p className="font-mono text-primary">
                        {o.orderNumber} ({(o.orderType || 'b2c').toUpperCase()})
                      </p>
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
                {(ord?.orders || []).length === 0 && (
                  <div className="bg-surface-container-low rounded-xl p-6 text-body-sm text-on-surface-variant">
                    No orders match the selected filters.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
