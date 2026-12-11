import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { fetchBusinesses, updateBusinessApproval } from '../services/adminDataService';
import { updateBusinessCredit } from '../services/b2bAdminService';
import { formatNPR } from '../utils/formatCurrency';

export function BusinessApprovalsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [creditLimits, setCreditLimits] = useState({});
  const [paymentAmounts, setPaymentAmounts] = useState({});
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const { data: businesses = [], isLoading } = useQuery({
    queryKey: ['admin-businesses', statusFilter],
    queryFn: () => fetchBusinesses(statusFilter),
  });

  const approvalMutation = useMutation({
    mutationFn: ({ id, status, rejectionReason }) =>
      updateBusinessApproval(id, { status, rejectionReason }),
    onSuccess: () => {
      setActionError('');
      setActionSuccess('Business approval status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    },
    onError: (err) => {
      setActionError(err.response?.data?.message || 'Failed to update approval status');
    },
  });

  const creditMutation = useMutation({
    mutationFn: ({ id, payload }) => updateBusinessCredit(id, payload),
    onSuccess: () => {
      setActionError('');
      setActionSuccess('Business credit updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
    },
    onError: (err) => {
      setActionError(err.response?.data?.message || 'Failed to update credit');
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Business Approvals &amp; Credit
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Review B2B registrations and manage credit limits and repayments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3.5 py-2 rounded font-label text-label-md capitalize transition-colors ${
                statusFilter === filter
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 rounded bg-success-container text-on-success-container border border-outline-variant font-body text-body-sm">
          {actionSuccess}
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded bg-error-container text-on-error-container border border-outline-variant font-body text-body-sm">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <p className="font-body text-body-md text-on-surface-variant">Loading businesses...</p>
      ) : businesses.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded p-8 text-center font-body text-body-md text-on-surface-variant">
          No business registrations found for this filter.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {businesses.map((biz) => (
            <div
              key={biz.id}
              className="bg-surface-container-low border border-outline-variant rounded p-6 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-outline-variant">
                <div>
                  <h2 className="font-title text-title-lg text-on-surface">{biz.businessName}</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Owner: {biz.ownerName} • Contact: {biz.contactName} ({biz.phone}) • {biz.email}
                  </p>
                </div>
                <StatusBadge
                  variant={
                    biz.approvalStatus === 'approved'
                      ? 'success'
                      : biz.approvalStatus === 'rejected'
                        ? 'error'
                        : 'warning'
                  }
                >
                  {biz.approvalStatus.toUpperCase()}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-body text-body-sm">
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Registration #
                  </span>
                  <span className="font-mono text-mono-md text-on-surface">
                    {biz.registrationNumber}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    PAN #
                  </span>
                  <span className="font-mono text-mono-md text-on-surface">{biz.panNumber}</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-variant block">
                    Address
                  </span>
                  <span className="text-on-surface">{biz.businessAddress}</span>
                </div>
              </div>

              {biz.approvalStatus !== 'approved' && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-outline-variant">
                  <input
                    type="text"
                    placeholder="Rejection reason (optional)"
                    value={rejectionReasons[biz.id] || ''}
                    onChange={(e) =>
                      setRejectionReasons((prev) => ({ ...prev, [biz.id]: e.target.value }))
                    }
                    className="flex-1 min-w-[200px] px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm text-on-surface"
                  />
                  <button
                    type="button"
                    disabled={approvalMutation.isPending}
                    onClick={() => approvalMutation.mutate({ id: biz.id, status: 'approved' })}
                    className="px-4 py-2 bg-success text-on-success rounded font-label text-label-md hover:opacity-90"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={approvalMutation.isPending}
                    onClick={() =>
                      approvalMutation.mutate({
                        id: biz.id,
                        status: 'rejected',
                        rejectionReason: rejectionReasons[biz.id] || null,
                      })
                    }
                    className="px-4 py-2 bg-error text-on-error rounded font-label text-label-md hover:opacity-90"
                  >
                    Reject
                  </button>
                </div>
              )}

              {biz.approvalStatus === 'approved' && (
                <div className="pt-3 border-t border-outline-variant flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <span className="font-label text-label-md text-primary">
                      Credit Management ({biz.creditEnabled ? 'Enabled' : 'Disabled'})
                    </span>
                    <span className="font-mono text-mono-sm">
                      Limit: {formatNPR(biz.creditLimit)} • Outstanding:{' '}
                      {formatNPR(biz.outstandingBalance)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Credit Limit (NPR)"
                      value={creditLimits[biz.id] ?? biz.creditLimit}
                      onChange={(e) =>
                        setCreditLimits((prev) => ({ ...prev, [biz.id]: e.target.value }))
                      }
                      className="w-44 px-3 py-1.5 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        creditMutation.mutate({
                          id: biz.id,
                          payload: {
                            action: 'configure',
                            creditEnabled: true,
                            creditLimit: Number(creditLimits[biz.id] ?? biz.creditLimit),
                          },
                        })
                      }
                      className="px-3.5 py-1.5 bg-primary text-on-primary rounded font-label text-label-sm"
                    >
                      Enable &amp; Set Limit
                    </button>
                    <input
                      type="number"
                      min={1}
                      placeholder="Payment (NPR)"
                      value={paymentAmounts[biz.id] || ''}
                      onChange={(e) =>
                        setPaymentAmounts((prev) => ({ ...prev, [biz.id]: e.target.value }))
                      }
                      className="w-36 px-3 py-1.5 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        creditMutation.mutate({
                          id: biz.id,
                          payload: {
                            action: 'payment',
                            amount: Number(paymentAmounts[biz.id] || 0),
                          },
                        })
                      }
                      className="px-3.5 py-1.5 border border-primary text-primary rounded font-label text-label-sm"
                    >
                      Record Payment
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
