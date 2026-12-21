import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Banknote,
  Boxes,
  MoreHorizontal,
  Package,
  RefreshCw,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { fetchAdminOrders } from '../services/operationsService';
import { fetchOverviewReport, fetchSalesReport } from '../services/reportsService';
import { formatNPR } from '../utils/formatCurrency';

function formatCompactNPR(amount) {
  const num = Number(amount || 0);
  if (num >= 1_000_000) return `NPR ${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `NPR ${(num / 1_000).toFixed(1)}k`;
  return `NPR ${Math.round(num).toLocaleString()}`;
}

function SemiGaugeCard({ title, subtitle, value, ratio = 0.65, icon: Icon }) {
  const clamped = Math.max(0.08, Math.min(1, ratio));
  // Semi-circle arc from (-80, 0) to (80, 0) with radius 74
  const radius = 72;
  const cx = 100;
  const cy = 92;
  const startAngle = Math.PI;
  const endAngle = 0;
  const activeAngle = startAngle - clamped * Math.PI;

  const arcPath = (r, a1, a2) => {
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy - r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy - r * Math.sin(a2);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  const dotX = cx + radius * Math.cos(activeAngle);
  const dotY = cy - radius * Math.sin(activeAngle);

  return (
    <div className="bg-pure-white p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-body text-[14px] font-semibold text-charcoal-black">{title}</p>
          <p className="font-body text-[12px] text-outline mt-0.5">{subtitle}</p>
        </div>
        <div className="w-9 h-9 rounded-full border border-soft-grey flex items-center justify-center text-on-surface-variant shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="relative mt-4 flex flex-col items-center">
        <svg viewBox="0 0 200 105" className="w-full max-w-[210px] overflow-visible">
          {/* Outer subtle track */}
          <path
            d={arcPath(radius, startAngle, endAngle)}
            fill="none"
            stroke="#E5E5E5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Inner dotted guide */}
          <path
            d={arcPath(radius - 12, startAngle, endAngle)}
            fill="none"
            stroke="#D6D3CE"
            strokeWidth="1.5"
            strokeDasharray="2 5"
            strokeLinecap="round"
          />
          {/* Active progress arc */}
          <path
            d={arcPath(radius, startAngle, activeAngle)}
            fill="none"
            stroke="#7B3F00"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Indicator ring */}
          <circle cx={dotX} cy={dotY} r="4.5" fill="#FFFFFF" stroke="#7B3F00" strokeWidth="2.5" />
        </svg>

        <div className="-mt-9 text-center">
          <p className="font-title text-[24px] font-bold tracking-tight text-charcoal-black leading-none">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function RevenueAreaChart({ trends }) {
  const chartData = useMemo(() => {
    if (!trends || trends.length === 0) return [];
    return trends.slice(-9).map((t) => ({
      label: new Date(t.periodStart).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      revenue: Number(t.revenue || 0),
    }));
  }, [trends]);

  if (chartData.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center font-body text-body-sm text-outline">
        No revenue data recorded for the selected range.
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const padLeft = 52;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(1000, ...chartData.map((d) => d.revenue)) * 1.15;
  const points = chartData.map((d, idx) => {
    const x =
      chartData.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (chartData.length - 1)) * plotW;
    const y = padTop + plotH - (d.revenue / maxVal) * plotH;
    return { ...d, x, y };
  });

  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = points[idx - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const areaPath =
    points.length === 1
      ? ''
      : `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const lastPt = points[points.length - 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-60 min-w-[420px]">
        <defs>
          <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7B3F00" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#7B3F00" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines + Y-axis labels */}
        {yTicks.map((t) => {
          const y = padTop + plotH - t * plotH;
          const val = Math.round((t * maxVal) / 1000);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={t === 0.5 ? '#CFCBC4' : '#F0EFEA'}
                strokeDasharray={t === 0.5 ? '4 4' : undefined}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#82746F] text-[10px] font-mono"
              >
                {val}k
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill="url(#revAreaFill)" />}

        {/* Smooth curve */}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#7B3F00" strokeWidth="2.2" />
        )}

        {/* Data points */}
        {points.map((pt, i) => (
          <g key={i}>
            <circle cx={pt.x} cy={pt.y} r="3" fill="#FFFFFF" stroke="#7B3F00" strokeWidth="1.8" />
            <text
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-[#82746F] text-[10px] font-body"
            >
              {pt.label}
            </text>
          </g>
        ))}

        {/* Highlight pill on latest point */}
        {lastPt && (
          <g transform={`translate(${Math.min(lastPt.x, width - 58)}, ${Math.max(lastPt.y - 24, 8)})`}>
            <rect x="-32" y="-11" width="64" height="20" rx="10" fill="#F8F2EC" stroke="#E5E5E5" />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              className="fill-[#7B3F00] text-[10px] font-mono font-semibold"
            >
              {Math.round(lastPt.revenue / 1000)}k
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function ColumnCapChart({ trends }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const bars = useMemo(() => {
    if (!trends || trends.length === 0) return [];
    return trends.slice(-7).map((t) => ({
      label: new Date(t.periodStart).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      revenue: Number(t.revenue || 0),
    }));
  }, [trends]);

  if (bars.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center font-body text-body-sm text-outline">
        No period revenue bars available yet.
      </div>
    );
  }

  const maxRev = Math.max(1000, ...bars.map((b) => b.revenue));
  const peakIdx = bars.reduce(
    (best, cur, idx) => (cur.revenue > bars[best].revenue ? idx : best),
    0
  );
  const activeIdx = hoveredIdx !== null ? hoveredIdx : peakIdx;

  return (
    <div className="h-60 flex flex-col justify-end pt-6">
      <div className="flex-1 flex items-end gap-2.5 px-2 border-b border-soft-grey pb-2">
        {bars.map((bar, idx) => {
          const pct = Math.max(12, Math.round((bar.revenue / maxRev) * 100));
          const isActive = idx === activeIdx;
          return (
            <div
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex-1 h-full flex flex-col justify-end items-center relative cursor-pointer group"
            >
              {/* Floating pill badge */}
              {isActive && (
                <div
                  style={{ backgroundColor: '#7B3F00' }}
                  className="mb-1.5 px-2 py-0.5 rounded-full text-pure-white font-mono text-[10px] whitespace-nowrap shadow-sm"
                >
                  {Math.round(bar.revenue / 1000)}k
                </div>
              )}

              {/* Gradient column with crisp #7B3F00 top cap */}
              <div
                className="w-full rounded-t-sm transition-all flex flex-col justify-start"
                style={{
                  height: `${pct}%`,
                  background: isActive
                    ? 'linear-gradient(to bottom, rgba(123, 63, 0, 0.28), rgba(123, 63, 0, 0.05))'
                    : 'linear-gradient(to bottom, rgba(123, 63, 0, 0.14), rgba(123, 63, 0, 0.02))',
                }}
              >
                <div
                  style={{ backgroundColor: '#7B3F00' }}
                  className="h-1 w-full rounded-t-sm"
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2.5 px-2 pt-2">
        {bars.map((bar, idx) => (
          <div
            key={idx}
            className="flex-1 text-center font-body text-[11px] text-outline truncate"
          >
            {bar.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function getOrderBadgeStyle(status) {
  switch (status) {
    case 'delivered':
      return 'bg-[#E6F4EA] text-[#1E6B3A]';
    case 'shipped':
    case 'confirmed':
      return 'bg-[#E8F0FE] text-[#1967D2]';
    case 'cancelled':
      return 'bg-[#FCE8E6] text-[#C5221F]';
    default:
      return 'bg-[#FEF3E2] text-[#A15C07]';
  }
}

export function DashboardPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [period, setPeriod] = useState('daily');

  const { data: healthData, refetch: refetchHealth, isFetching } = useHealthCheck();
  const isDbConnected = healthData?.data?.database?.status === 'connected';

  const { data: overview, isLoading: loadingOverview, isError } = useQuery({
    queryKey: ['report-overview', startDate, endDate],
    queryFn: () =>
      fetchOverviewReport({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
  });

  const { data: sales } = useQuery({
    queryKey: ['report-sales-dash', period, startDate, endDate],
    queryFn: () =>
      fetchSalesReport({
        period,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
  });

  const { data: recentOrders = [] } = useQuery({
    queryKey: ['dashboard-recent-orders'],
    queryFn: () => fetchAdminOrders('all'),
  });

  const topProducts = (sales?.bestSellingProducts || []).slice(0, 4);
  const latestFiveOrders = recentOrders.slice(0, 5);
  const trends = sales?.trends || [];

  return (
    <div className="flex flex-col gap-5">
      {/* Subtle Top Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              isDbConnected
                ? 'bg-[#E6F4EA] text-[#1E6B3A] border-[#CEEAD6]'
                : 'bg-[#FCE8E6] text-[#C5221F] border-[#FAD2CF]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isDbConnected ? 'bg-[#1E6B3A]' : 'bg-[#C5221F]'
              }`}
            />
            {isDbConnected ? 'PostgreSQL Connected' : 'DB Offline'}
          </span>
          <span className="font-body text-[12px] text-outline hidden sm:inline">
            Pending B2B: {overview?.pendingBusinesses ?? 0} • Pending Quotes:{' '}
            {overview?.pendingQuotations ?? 0}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="px-2.5 py-1.5 bg-pure-white border border-soft-grey rounded-lg font-body text-[12px] text-charcoal-black focus:outline-none focus:border-charcoal-black"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="px-2.5 py-1.5 bg-pure-white border border-soft-grey rounded-lg font-body text-[12px] text-charcoal-black focus:outline-none focus:border-charcoal-black"
          />
          <button
            type="button"
            onClick={() => refetchHealth()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-charcoal-black text-pure-white rounded-lg font-body text-[12px] font-medium transition-colors duration-300"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-xl bg-error-container text-on-error-container border border-soft-grey font-body text-body-sm">
          Unable to load dashboard overview metrics.
        </div>
      )}

      {/* Row 1: 4 Semi-Circular Gauge KPI Cards */}
      {loadingOverview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-soft-grey rounded-xl overflow-hidden border border-soft-grey">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-44 bg-pure-white animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-soft-grey rounded-xl overflow-hidden border border-soft-grey">
          <SemiGaugeCard
            title="Total Orders"
            subtitle={`${overview?.pendingOrders ?? 0} pending fulfillment`}
            value={overview?.totalOrders ?? 0}
            ratio={Math.min(1, Math.max(0.2, (overview?.totalOrders || 0) / 50))}
            icon={ShoppingBag}
          />
          <SemiGaugeCard
            title="Total Revenue"
            subtitle="B2C + B2B combined"
            value={formatCompactNPR(overview?.totalSales || 0)}
            ratio={0.72}
            icon={Banknote}
          />
          <SemiGaugeCard
            title="Inventory Value"
            subtitle={`${overview?.lowStockProducts ?? 0} low-stock alerts`}
            value={formatCompactNPR(overview?.inventoryValue || 0)}
            ratio={0.64}
            icon={Boxes}
          />
          <SemiGaugeCard
            title="Customers & B2B"
            subtitle={`${overview?.approvedBusinesses ?? 0} approved B2B`}
            value={overview?.totalCustomers ?? 0}
            ratio={Math.min(1, Math.max(0.25, (overview?.totalCustomers || 0) / 40))}
            icon={Users}
          />
        </div>
      )}

      {/* Row 2: Revenue Overview (Area) + Total Revenue (Column Caps) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-pure-white border border-soft-grey rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h2 className="font-body text-[16px] font-semibold text-charcoal-black">
                Revenue Overview
              </h2>
              <p className="font-body text-[12px] text-outline">
                Aggregated sales trend ({period})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                aria-label="Trend period"
                className="px-2.5 py-1 bg-[#F7F7F5] border border-soft-grey rounded-lg font-body text-[12px] text-charcoal-black focus:outline-none"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
              <Link
                to="/reports"
                title="Detailed Reports"
                className="w-8 h-8 rounded-full border border-soft-grey flex items-center justify-center text-on-surface-variant hover:border-charcoal-black"
              >
                <MoreHorizontal className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <RevenueAreaChart trends={trends} />
        </section>

        <section className="lg:col-span-5 bg-pure-white border border-soft-grey rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-body text-[16px] font-semibold text-charcoal-black">
                Period Revenue
              </h2>
              <p className="font-body text-[12px] text-outline">
                Recent {period} intervals
              </p>
            </div>
            <Link
              to="/reports"
              title="Detailed Reports"
              className="w-8 h-8 rounded-full border border-soft-grey flex items-center justify-center text-on-surface-variant hover:border-charcoal-black"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Link>
          </div>

          <ColumnCapChart trends={trends} />
        </section>
      </div>

      {/* Row 3: Top Products + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Products */}
        <section className="lg:col-span-5 bg-pure-white border border-soft-grey rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-body text-[16px] font-semibold text-charcoal-black">
                Top Products
              </h2>
              <p className="font-body text-[12px] text-outline">By revenue &amp; units sold</p>
            </div>
            <Link
              to="/products"
              title="View all products"
              className="w-8 h-8 rounded-full border border-soft-grey flex items-center justify-center text-on-surface-variant hover:border-charcoal-black"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Link>
          </div>

          {topProducts.length === 0 ? (
            <p className="py-8 text-center font-body text-body-sm text-outline">
              No product sales recorded yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {topProducts.map((prod) => (
                <div
                  key={prod.productId || prod.productName}
                  className="p-3 bg-surface-container-low rounded-xl flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#F4F3F0] border border-soft-grey flex items-center justify-center text-primary shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-body text-[13px] font-semibold text-charcoal-black truncate">
                        {prod.productName}
                      </p>
                      <p className="font-body text-[11px] text-outline">
                        {prod.unitsSold} units sold
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[13px] font-semibold text-charcoal-black shrink-0">
                    {formatNPR(prod.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Orders */}
        <section className="lg:col-span-7 bg-pure-white border border-soft-grey rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-body text-[16px] font-semibold text-charcoal-black">
                Recent Orders
              </h2>
              <p className="font-body text-[12px] text-outline">Latest 5 transactions</p>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-soft-grey font-body text-[12px] font-medium text-charcoal-black hover:border-charcoal-black transition-colors"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {latestFiveOrders.length === 0 ? (
            <p className="py-8 text-center font-body text-body-sm text-outline">
              No orders placed yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2.5">
                <thead>
                  <tr className="border-b border-soft-grey font-body text-[11px] font-medium text-outline">
                    <th className="pb-2.5 pl-3 pr-3 font-medium">Customer</th>
                    <th className="pb-2.5 pr-3 font-medium">Order</th>
                    <th className="pb-2.5 pr-3 font-medium">Type</th>
                    <th className="pb-2.5 pr-3 font-medium">Status</th>
                    <th className="pb-2.5 pr-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="font-body text-[13px]">
                  {latestFiveOrders.map((order) => {
                    const customerInitial = (order.customerName || 'C')
                      .trim()
                      .charAt(0)
                      .toUpperCase();
                    return (
                      <tr
                        key={order.id}
                        className="bg-surface-container-low hover:bg-surface-container transition-colors [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                      >
                        <td className="py-3 pl-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-[#EFECE6] text-primary flex items-center justify-center font-label text-[11px] shrink-0">
                              {customerInitial}
                            </span>
                            <span className="font-medium text-charcoal-black truncate max-w-[140px]">
                              {order.customerName || 'Customer'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-mono text-[12px] text-on-surface-variant whitespace-nowrap">
                          #{order.orderNumber}
                        </td>
                        <td className="py-3 pr-3 font-mono text-[11px] uppercase text-outline">
                          {order.orderType}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${getOrderBadgeStyle(
                              order.orderStatus
                            )}`}
                          >
                            {order.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono text-[13px] font-semibold text-charcoal-black whitespace-nowrap">
                          {formatNPR(order.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
