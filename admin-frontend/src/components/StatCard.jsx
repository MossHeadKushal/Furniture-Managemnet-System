export function StatCard({ label, value, subtitle }) {
  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 flex flex-col gap-1.5 hover:border-[#B58B60] transition-colors">
      <p className="font-label text-[13px] font-semibold text-outline uppercase tracking-wide">
        {label}
      </p>
      <p className="font-title text-[24px] font-bold text-charcoal-black tabular-nums">{value}</p>
      {subtitle && <p className="font-body text-[14px] text-on-surface-variant">{subtitle}</p>}
    </div>
  );
}
