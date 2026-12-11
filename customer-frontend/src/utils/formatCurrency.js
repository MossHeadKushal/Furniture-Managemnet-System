export const formatNPR = (amount) => {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Price on request';
  }
  return `NPR ${Number(amount).toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
