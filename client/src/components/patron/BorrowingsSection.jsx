import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { borrowService } from '../../services/borrowing.js';
import { formatDate, formatMoney } from '../../utils/format.js';
import Pagination from '../common/Pagination.jsx';
import { EmptyState, ErrorState, LoadingState } from '../common/StateViews.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'RETURNED', 'REJECTED'];
const labelOf = (f) => (f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase());

export default function BorrowingsSection() {
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());
  const fetcher = useCallback(
    (signal) => borrowService.mine({ page, limit: 10, status: status === 'ALL' ? undefined : status }, signal),
    [page, status],
  );
  const { data, error, reload } = useAsync(fetcher);

  function pick(f) {
    setStatus(f);
    setPage(1);
  }

  let body;
  if (error?.status === 404) {
    body = <p className="muted">Borrowing history is not available yet.</p>;
  } else if (error) {
    body = <ErrorState message={error.message} onRetry={reload} />;
  } else if (!data) {
    body = <LoadingState label="Loading your borrowing history&hellip;" />;
  } else if (data.data.length === 0) {
    body = (
      <EmptyState title="No borrow requests here">
        <p>Request a book from its page in the catalog and it will show up here.</p>
        <Link to="/" className="btn btn-primary">Browse the catalog</Link>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Book</th><th>Status</th><th>Requested</th><th>Due</th><th>Returned</th><th>Fine</th></tr>
            </thead>
            <tbody>
              {data.data.map((r) => {
                const overdue = r.status === 'APPROVED' && r.dueDate && new Date(r.dueDate).getTime() < now;
                return (
                  <tr key={r.id}>
                    <td data-label="Book">
                      <Link to={`/books/${r.bookId}`}><strong>{r.book?.title}</strong></Link>
                      <br /><span className="muted">{r.book?.author}</span>
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={r.status} />
                      {overdue && <> <span className="badge badge-danger">Overdue</span></>}
                    </td>
                    <td data-label="Requested">{formatDate(r.createdAt)}</td>
                    <td data-label="Due">{formatDate(r.dueDate)}</td>
                    <td data-label="Returned">{formatDate(r.returnDate)}</td>
                    <td data-label="Fine">{formatMoney(r.fineAmount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
      </>
    );
  }

  return (
    <section aria-labelledby="borrowings-title">
      <div className="page-header">
        <h2 id="borrowings-title">Borrowing history</h2>
        {data && <span className="muted">Fines to date: <strong>{formatMoney(data.totalFines)}</strong></span>}
      </div>
      <div className="chips" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={status === f} onClick={() => pick(f)}>{labelOf(f)}</button>
        ))}
      </div>
      {body}
    </section>
  );
}