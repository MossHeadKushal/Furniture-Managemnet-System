import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { fetchOverviewReport, fetchSalesReport } from '../services/reportsService';
import { formatNPR } from '../utils/formatCurrency';

export function DashboardPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [period, setPeriod] = useState('monthly');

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

  const trends = sales?.trends || [];
  const maxRevenue = Math.max(1, ...trends.map((t) => t.revenue));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Executive Overview
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Real-time SQL-aggregated KPIs across B2C, B2B, inventory, and operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded text-body-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded text-body-sm"
          />
          <button
            type="button"
            onClick={() => refetchHealth()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-on-primary rounded font-label text-label-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          Unable to load dashboard overview metrics.
        </div>
      )}

      {/* 10 KPI Summary Cards */}
      {loadingOverview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 bg-surface-container-low border border-outline-variant rounded animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Total Sales" value={formatNPR(overview?.totalSales || 0)} />
          <StatCard label="Total Orders" value={overview?.totalOrders ?? 0} />
          <StatCard label="Pending Orders" value={overview?.pendingOrders ?? 0} />
          <StatCard label="Total Customers" value={overview?.totalCustomers ?? 0} />
          <StatCard label="Approved B2B" value={overview?.approvedBusinesses ?? 0} />
          <StatCard label="Pending B2B" value={overview?.pendingBusinesses ?? 0} />
          <StatCard label="Active Products" value={overview?.totalProducts ?? 0} />
          <StatCard label="Low-Stock Items" value={overview?.lowStockProducts ?? 0} />
          <StatCard label="Inventory Value" value={formatNPR(overview?.inventoryValue || 0)} />
          <StatCard label="Pending Quotes" value={overview?.pendingQuotations ?? 0} />
        </div>
      )}

      {/* Sales Trends Chart & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm text-on-surface">Sales Trends</h2>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-1.5 bg-surface border border-outline-variant rounded text-body-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          {trends.length === 0 ? (
            <p className="py-8 text-center font-body text-body-sm text-on-surface-variant">
              No sales data recorded for the selected date range.
            </p>
          ) : (
            <div className="flex items-end gap-3 h-48 pt-4 overflow-x-auto">
              {trends.map((t, i) => {
                const heightPct = Math.max(8, Math.round((t.revenue / maxRevenue) * 100));
                return (
                  <div key={i} className="flex-1 min-w-[48px] flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {Math.round(t.revenue / 1000)}k
                    </span>
                    <div
                      className="w-full max-w-[40px] bg-primary rounded-t transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${new Date(t.periodStart).toLocaleDateString()}: ${formatNPR(t.revenue)}`}
                    />
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {new Date(t.periodStart).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm text-on-surface">System Status</h2>
            <StatusBadge variant={isDbConnected ? 'success' : 'error'}>
              {isDbConnected ? 'HEALTHY' : 'OFFLINE'}
            </StatusBadge>
          </div>
          <div className="flex flex-col gap-2 font-body text-body-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">PostgreSQL</span>
              <span className="font-mono">{healthData?.data?.database?.status || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Currency</span>
              <span className="font-mono">{healthData?.data?.currency || 'NPR'}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-outline-variant">
            <h3 className="font-label text-label-md text-on-surface mb-2">B2C vs B2B Sales</h3>
            {(sales?.b2cVsB2b || []).map((row) => (
              <div key={row.orderType} className="flex justify-between font-body text-body-sm py-1">
                <span className="uppercase font-mono">{row.orderType}</span>
                <span className="font-mono">
                  {row.orderCount} order(s) • {formatNPR(row.revenue)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
