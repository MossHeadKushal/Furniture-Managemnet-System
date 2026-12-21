import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, MessageSquare, Phone } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiClient } from '../services/apiClient';

const STATUS_BADGE = {
  new: 'warning',
  reviewed: 'info',
  resolved: 'success',
};

export function InquiriesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: inquiries = [], isLoading } = useQuery({
    queryKey: ['admin-inquiries', statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const res = await apiClient.get('/inquiries/admin', { params });
      return res.data.data.inquiries || [];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const res = await apiClient.patch(`/inquiries/admin/${id}`, { status });
      return res.data.data.inquiry;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-inquiries'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-md text-charcoal-black">Customer Inquiries</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Messages and consultation requests submitted through the Contact Us page.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'new', 'reviewed', 'resolved'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 rounded-full font-label text-label-sm capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-primary text-pure-white'
                  : 'bg-[#FAFAFA] text-on-surface-variant hover:bg-primary-container/50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 rounded-2xl bg-[#FAFAFA] font-body text-body-md text-on-surface-variant">
          Loading inquiries...
        </div>
      ) : inquiries.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#FAFAFA] text-center flex flex-col items-center gap-2">
          <MessageSquare className="w-8 h-8 text-primary/60" />
          <p className="font-headline text-title-lg text-charcoal-black">No inquiries found</p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Customer messages from the Contact Us page will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              className="p-6 rounded-2xl bg-[#FAFAFA] flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-headline text-title-lg text-charcoal-black">{inq.name}</span>
                  <StatusBadge variant={STATUS_BADGE[inq.status] || 'neutral'}>
                    {inq.status}
                  </StatusBadge>
                  <span className="px-2.5 py-0.5 rounded-full bg-pure-white font-label text-[12px] text-primary">
                    {inq.subject}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 font-body text-body-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-primary" />
                    {inq.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                    {inq.phone}
                  </span>
                  <span>{new Date(inq.createdAt).toLocaleString()}</span>
                </div>

                <p className="font-body text-body-md text-charcoal-black pt-1 leading-relaxed">
                  {inq.message}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {['new', 'reviewed', 'resolved'].map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={inq.status === nextStatus || updateMutation.isPending}
                    onClick={() => updateMutation.mutate({ id: inq.id, status: nextStatus })}
                    className={`px-3.5 py-1.5 rounded-full font-label text-[12px] capitalize transition-colors ${
                      inq.status === nextStatus
                        ? 'bg-primary text-pure-white'
                        : 'bg-pure-white text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {nextStatus}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
