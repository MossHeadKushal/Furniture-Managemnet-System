import { useQuery } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { formatImageUrl } from '../services/catalogService';
import { fetchMyOrders } from '../services/shopService';
import { formatNPR } from '../utils/formatCurrency';

export function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => fetchMyOrders({ limit: 20 }),
  });

  const orders = data?.orders || [];

  return (
    <div className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">My Orders</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Track your furniture orders and payment status.
          </p>
        </div>
        <Link to="/products" className="font-label text-label-md text-primary hover:underline">
          Continue Shopping →
        </Link>
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
        {isLoading ? (
          <div className="p-6 font-body text-body-md text-on-surface-variant">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center font-body text-body-md text-on-surface-variant">
            You have not placed any orders yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Order #
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Date
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Order Status
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Payment
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-md">
                {orders.map((order) => {
                  const imgUrl = formatImageUrl(order.primaryImage);
                  return (
                    <tr key={order.id}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={order.previewProductName || order.orderNumber}
                              className="w-11 h-10 rounded object-cover border border-outline-variant shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-10 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-on-surface-variant shrink-0">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                          <div>
                            <Link
                              to={`/orders/${order.orderNumber}`}
                              className="font-mono text-mono-md text-primary hover:underline block"
                            >
                              {order.orderNumber}
                            </Link>
                            {order.previewProductName && (
                              <span className="font-body text-body-sm text-on-surface-variant">
                                {order.previewProductName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    <td className="px-4 py-3.5 text-on-surface-variant tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        variant={
                          order.orderStatus === 'delivered'
                            ? 'success'
                            : order.orderStatus === 'cancelled'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {order.orderStatus.toUpperCase()}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-on-surface-variant">
                      {order.paymentMethod} ({order.paymentStatus})
                    </td>
                    <td className="px-4 py-3.5 font-title text-title-lg font-bold text-right tabular-nums">
                      {formatNPR(order.totalAmount)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
