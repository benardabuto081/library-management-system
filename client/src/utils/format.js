export const CURRENCY_SYMBOL = '$';

export const formatMoney = (n) => `${CURRENCY_SYMBOL}${Number(n || 0).toFixed(2)}`;

export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

export function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}