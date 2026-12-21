export function StatusBadge({ variant = 'neutral', children }) {
  const variants = {
    success: 'bg-[#E6F4EA] text-[#1E6B3A] border-[#CEEAD6]',
    warning: 'bg-[#FEF3E2] text-[#A15C07] border-[#FDE2B8]',
    error: 'bg-[#FCE8E6] text-[#C5221F] border-[#FAD2CF]',
    info: 'bg-[#E8F0FE] text-[#1967D2] border-[#D2E3FC]',
    neutral: 'bg-[#F4F3F0] text-[#5C5C5C] border-[#E5E5E5]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border font-label text-[13px] font-semibold ${variants[variant] || variants.neutral}`}
    >
      {children}
    </span>
  );
}
