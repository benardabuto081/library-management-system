const TONES = {
  PENDING: 'warn', APPROVED: 'info', RETURNED: 'ok', REJECTED: 'danger',
  CONFIRMED: 'ok', CANCELLED: 'neutral',
};

export default function StatusBadge({ status }) {
  const label = status ? status.charAt(0) + status.slice(1).toLowerCase() : '';
  return <span className={`badge badge-${TONES[status] || 'neutral'}`}>{label}</span>;
}