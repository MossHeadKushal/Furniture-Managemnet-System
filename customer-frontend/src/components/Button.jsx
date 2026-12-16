export function Button({ variant = 'primary', className = '', children, ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-label text-label-lg';
  const variants = {
    primary: 'btn-sweep bg-primary text-on-primary border border-primary',
    secondary: 'btn-sweep-secondary bg-surface-container-low text-primary border border-primary',
  };

  return (
    <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}
