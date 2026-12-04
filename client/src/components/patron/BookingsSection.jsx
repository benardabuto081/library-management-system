import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { spacesService } from '../../services/spaces.js';
import { formatDate } from '../../utils/format.js';
import Alert from '../common/Alert.jsx';
import Pagination from '../common/Pagination.jsx';
import { EmptyState, ErrorState, LoadingState } from '../common/StateViews.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

const FILTERS = ['ALL', 'CONFIRMED', 'CANCELLED'];
const labelOf = (f) => (f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase());

export default function BookingsSection() {
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);
  const fetcher = useCallback(
    (signal) => spacesService.mine({ page, limit: 10, status: status === 'ALL' ? undefined : status }, signal),
    [page, status],
  );
  const { data, error, reload } = useAsync(fetcher);

  function pick(f) {
    setStatus(f);
    setPage(1);
  }

  async function handleCancel(booking) {
    setBusyId(booking.id);
    setNotice(null);
    try {
      await spacesService.cancel(booking.id);
      setConfirmId(null);
      setNotice({ tone: 'success', text: `${booking.space?.name} on ${formatDate(booking.date)} was cancelled.` });
      reload();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  let body;
  if (error?.status === 404) {
    body = <p className="muted">Booking history is not available yet.</p>;
  } else if (error) {
    body = <ErrorState message={error.message} onRetry={reload} />;
  } else if (!data) {
    body = <LoadingState label="Loading your bookings&hellip;" />;
  } else if (data.data.length === 0) {
    body = (
      <EmptyState title="No bookings here">
        <p>Reserve a quiet spot to study.</p>
        <Link to="/book-space" className="btn btn-primary">Book a space</Link>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Date</th><th>Time</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {data.data.map((b) => (
                <tr key={b.id}>
                  <td data-label="Space"><strong>{b.space?.name}</strong></td>
                  <td data-label="Date">{formatDate(b.date)}</td>
                  <td data-label="Time">{b.startTime}&ndash;{b.endTime}</td>
                  <td data-label="Status"><StatusBadge status={b.status} /></td>
                  <td data-label="Actions" className="row-actions">
                    {b.status === 'CONFIRMED' && (confirmId === b.id ? (
                      <>
                        <button type="button" className="btn btn-danger btn-sm" disabled={busyId === b.id} onClick={() => handleCancel(b)}>Confirm cancel</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Keep it</button>
                      </>
                    ) : (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmId(b.id)}>Cancel booking</button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
      </>
    );
  }

  return (
    <section aria-labelledby="bookings-title">
      <div className="page-header">
        <h2 id="bookings-title">Study space bookings</h2>
        <Link to="/book-space" className="btn btn-ghost btn-sm">Book a space</Link>
      </div>
      <div className="chips" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={status === f} onClick={() => pick(f)}>{labelOf(f)}</button>
        ))}
      </div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {body}
    </section>
  );
}