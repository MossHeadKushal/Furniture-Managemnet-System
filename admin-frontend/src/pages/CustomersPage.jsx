import { useQuery } from '@tanstack/react-query';
import { StatusBadge } from '../components/StatusBadge';
import { fetchCustomers } from '../services/adminDataService';

export function CustomersPage() {
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: fetchCustomers,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Customers</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Registered retail customers and approved B2B business accounts.
        </p>
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
        {isLoading ? (
          <div className="p-6 font-body text-body-md text-on-surface-variant">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="p-6 font-body text-body-md text-on-surface-variant">
            No customer accounts registered yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Name
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Email
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Phone
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Role
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Business Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-md">
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-4 py-3 font-title text-title-md text-on-surface">
                      {customer.fullName}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {customer.email || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {customer.phone || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={customer.role === 'business' ? 'success' : 'neutral'}>
                        {customer.role}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {customer.businessName
                        ? `${customer.businessName} (${customer.businessStatus})`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
