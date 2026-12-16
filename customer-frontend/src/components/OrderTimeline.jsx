import { Check, ClipboardCheck, Clock, Cog, Home, Truck, XCircle } from 'lucide-react';

const STEPS = [
  {
    key: 'pending',
    label: 'Order',
    sublabel: 'Pending',
    icon: Clock,
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-50',
  },
  {
    key: 'confirmed',
    label: 'Order',
    sublabel: 'Confirmed',
    icon: ClipboardCheck,
    iconColor: 'text-blue-600',
    iconBg: 'bg-blue-50',
  },
  {
    key: 'processing',
    label: 'In',
    sublabel: 'Processing',
    icon: Cog,
    iconColor: 'text-indigo-600',
    iconBg: 'bg-indigo-50',
  },
  {
    key: 'shipped',
    label: 'Order',
    sublabel: 'Shipped',
    icon: Truck,
    iconColor: 'text-cyan-600',
    iconBg: 'bg-cyan-50',
  },
  {
    key: 'delivered',
    label: 'Order',
    sublabel: 'Delivered',
    icon: Home,
    iconColor: 'text-emerald-600',
    iconBg: 'bg-emerald-50',
  },
];

function getCompletedIndex(orderStatus, deliveryStatus) {
  const oStatus = String(orderStatus || '').toLowerCase();
  const dStatus = String(deliveryStatus || '').toLowerCase();

  if (oStatus === 'cancelled' || dStatus === 'cancelled') return -1;
  if (oStatus === 'delivered' || dStatus === 'delivered') return 4;
  if (oStatus === 'shipped' || dStatus === 'in_transit' || dStatus === 'out_for_delivery') return 3;
  if (oStatus === 'processing' || dStatus === 'scheduled') return 2;
  if (oStatus === 'confirmed') return 1;
  return 0; // pending
}

export function OrderTimeline({ orderStatus, deliveryStatus }) {
  const isCancelled =
    String(orderStatus || '').toLowerCase() === 'cancelled' ||
    String(deliveryStatus || '').toLowerCase() === 'cancelled';

  if (isCancelled) {
    return (
      <div className="p-4 rounded-lg bg-error-container text-on-error-container flex items-center gap-3">
        <XCircle className="w-5 h-5 text-error shrink-0" />
        <span className="font-label text-label-md">This order has been cancelled.</span>
      </div>
    );
  }

  const activeIdx = getCompletedIndex(orderStatus, deliveryStatus);

  return (
    <div className="w-full py-2">
      {/* Progress Track */}
      <div className="relative flex items-center justify-between px-3 sm:px-6">
        {STEPS.map((step, idx) => {
          const isCompleted = idx <= activeIdx;
          const isSegmentCompleted = idx < activeIdx;
          return (
            <div key={step.key} className="flex-1 flex items-center last:flex-none">
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300 ${
                  isCompleted ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white'
                }`}
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-1.5 flex-1 transition-colors duration-300 ${
                    isSegmentCompleted ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step Labels & Icons */}
      <div className="grid grid-cols-5 gap-1.5 mt-4">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx <= activeIdx;
          return (
            <div
              key={step.key}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 text-center sm:text-left transition-opacity duration-300 ${
                isCompleted ? 'opacity-100' : 'opacity-80'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${step.iconBg} ${step.iconColor}`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="leading-tight hidden sm:block">
                <p className="font-label text-[14px] font-semibold text-on-surface">
                  {step.label}
                </p>
                <p className="font-label text-[14px] font-semibold text-on-surface">
                  {step.sublabel}
                </p>
              </div>
              <div className="leading-tight sm:hidden">
                <p className="font-label text-[10px] font-semibold text-on-surface">
                  {step.sublabel}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
