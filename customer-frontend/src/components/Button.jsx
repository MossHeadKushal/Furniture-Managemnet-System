export function Button({ variant = 'primary', className = '', children, ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 px-6 py-3 rounded font-label text-label-lg transition-colors duration-state-change';
  const variants = {
    primary:
      'bg-primary text-on-primary border border-primary hover:bg-charcoal-black hover:border-charcoal-black',
    secondary:
      'bg-surface-container-low text-primary border border-primary hover:bg-primary-container',
  };

  return (
    <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}
