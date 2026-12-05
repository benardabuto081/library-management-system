import { Link } from 'react-router-dom';
import BookCover from '../../components/books/BookCover.jsx';
import BookingsSection from '../../components/patron/BookingsSection.jsx';
import BorrowingsSection from '../../components/patron/BorrowingsSection.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useReadingList } from '../../hooks/useReadingList.js';

function ReadingListPreview() {
  const { items } = useReadingList();
  const preview = items.slice(0, 4);
  return (
    <section aria-labelledby="rl-title">
      <div className="page-header">
        <h2 id="rl-title">Reading list ({items.length})</h2>
        <Link to="/reading-list" className="btn btn-ghost btn-sm">View all</Link>
      </div>
      {preview.length === 0 ? (
        <p className="muted">Nothing saved yet. <Link to="/">Browse the catalog</Link> to add books.</p>
      ) : (
        <ul className="list">
          {preview.map((b) => (
            <li key={b.id} className="list-row">
              <BookCover title={b.title} author={b.author} size="sm" />
              <div className="list-main">
                <Link to={`/books/${b.id}`}><strong>{b.title}</strong></Link>
                <p className="muted">by {b.author}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function PatronDashboardPage() {
  const { user } = useAuth();
  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Your dashboard</h1>
          <p className="muted">Signed in as {user.email}. Borrowing, fines, bookings and your reading list in one place.</p>
        </div>
      </div>
      <BorrowingsSection />
      <div className="section-gap"><BookingsSection /></div>
      <div className="section-gap"><ReadingListPreview /></div>
    </section>
  );
}