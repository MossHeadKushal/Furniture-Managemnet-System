export function StatCard({ label, value, subtitle }) {
  return (
    <div className="bg-pure-white border border-soft-grey rounded-xl p-5 flex flex-col gap-1">
      <p className="font-body text-[12px] font-medium text-outline uppercase tracking-wide">{label}</p>
      <p className="font-title text-[24px] font-bold text-charcoal-black tabular-nums">{value}</p>
      {subtitle && <p className="font-body text-[12px] text-on-surface-variant">{subtitle}</p>}
    </div>
  );
}
