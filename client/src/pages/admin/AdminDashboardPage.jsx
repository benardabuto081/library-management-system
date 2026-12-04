import { useState } from 'react';
import AdminNav from '../../components/layout/AdminNav.jsx';
import Alert from '../../components/common/Alert.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { borrowService } from '../../services/borrowing.js';
import { booksService } from '../../services/catalog.js';
import { spacesService } from '../../services/spaces.js';
import { formatDate, formatMoney } from '../../utils/format.js';

const loadRequests = (signal) => borrowService.listAll(signal);
const loadBookings = (signal) => spacesService.listAll(signal);
const loadBookCount = (signal) => booksService.list({ limit: 1 }, signal);
const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'RETURNED', 'REJECTED'];
const count = (list, test) => (list ? list.filter(test).length : '-');

export default function AdminDashboardPage() {
  const requests = useAsync(loadRequests);
  const bookings = useAsync(loadBookings);
  const books = useAsync(loadBookCount);
  const [filter, setFilter] = useState('PENDING');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  async function changeStatus(request, status) {
    setBusyId(request.id);
    setNotice(null);
    try {
      await borrowService.setStatus(request.id, status);
      setNotice({ tone: 'success', text: `"${request.book?.title}" marked ${status.toLowerCase()}.` });
      requests.reload();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  const requestList = requests.data;
  const bookingList = bookings.data;
  const stats = [
    { label: 'Books in catalog', value: books.data?.meta?.total ?? '-' },
    { label: 'Pending requests', value: count(requestList, (r) => r.status === 'PENDING') },
    { label: 'Books on loan', value: count(requestList, (r) => r.status === 'APPROVED') },
    { label: 'Confirmed bookings', value: count(bookingList, (b) => b.status === 'CONFIRMED') },
    { label: 'Fines recorded', value: requestList ? formatMoney(requestList.reduce((s, r) => s + (r.fineAmount || 0), 0)) : '-' },
  ];
  const visible = (requestList || []).filter((r) => filter === 'ALL' || r.status === filter);

  return (
    <section>
      <AdminNav />
      <div className="page-header">
        <div>
          <h1>Librarian dashboard</h1>
          <p className="muted">Review borrow requests and keep an eye on space bookings.</p>
        </div>
      </div>

      <div className="stats">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <h2>Borrow requests</h2>
      <div className="chips" role="group" aria-label="Filter requests by status">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      {requests.error ? (
        <ErrorState message={requests.error.message} onRetry={requests.reload} />
      ) : !requestList ? (
        <LoadingState label="Loading requests&hellip;" />
      ) : visible.length === 0 ? (
        <EmptyState title="Nothing here">No borrow requests match this filter.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Book</th><th>Patron</th><th>Status</th><th>Due</th><th>Fine</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td data-label="Book"><strong>{r.book?.title}</strong></td>
                  <td data-label="Patron">{r.user?.name}<br /><span className="muted">{r.user?.email}</span></td>
                  <td data-label="Status"><StatusBadge status={r.status} /></td>
                  <td data-label="Due">{formatDate(r.dueDate)}</td>
                  <td data-label="Fine">{formatMoney(r.fineAmount)}</td>
                  <td data-label="Actions" className="row-actions">
                    {r.status === 'PENDING' && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" disabled={busyId === r.id} onClick={() => changeStatus(r, 'APPROVED')}>Approve</button>
                        <button type="button" className="btn btn-danger btn-sm" disabled={busyId === r.id} onClick={() => changeStatus(r, 'REJECTED')}>Reject</button>
                      </>
                    )}
                    {r.status === 'APPROVED' && (
                      <button type="button" className="btn btn-ghost btn-sm" disabled={busyId === r.id} onClick={() => changeStatus(r, 'RETURNED')}>Mark returned</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section-gap">Space bookings</h2>
      {bookings.error ? (
        <ErrorState message={bookings.error.message} onRetry={bookings.reload} />
      ) : !bookingList ? (
        <LoadingState label="Loading bookings&hellip;" />
      ) : bookingList.length === 0 ? (
        <EmptyState title="No bookings yet" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Patron</th><th>Date</th><th>Time</th><th>Status</th></tr>
            </thead>
            <tbody>
              {bookingList.map((b) => (
                <tr key={b.id}>
                  <td data-label="Space"><strong>{b.space?.name}</strong></td>
                  <td data-label="Patron">{b.user?.name}</td>
                  <td data-label="Date">{formatDate(b.date)}</td>
                  <td data-label="Time">{b.startTime}&ndash;{b.endTime}</td>
                  <td data-label="Status"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}