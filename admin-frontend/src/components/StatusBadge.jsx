export function StatusBadge({ variant = 'neutral', children }) {
  const variants = {
    success: 'bg-success-container text-on-success-container border-outline-variant',
    warning: 'bg-warning-container text-on-warning-container border-outline-variant',
    error: 'bg-error-container text-on-error-container border-outline-variant',
    neutral: 'bg-surface-container text-on-surface-variant border-outline-variant',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm border font-label text-label-sm ${variants[variant] || variants.neutral}`}
    >
      {children}
    </span>
  );
}
