export function StatCard({ label, value, subtitle }) {
  return (
    <div className="bg-surface-container-low border border-outline-variant rounded p-5 flex flex-col gap-1">
      <p className="font-label text-label-sm text-on-surface-variant uppercase">{label}</p>
      <p className="font-headline text-headline-md text-on-surface tabular-nums">{value}</p>
      {subtitle && <p className="font-body text-body-sm text-on-surface-variant">{subtitle}</p>}
    </div>
  );
}
