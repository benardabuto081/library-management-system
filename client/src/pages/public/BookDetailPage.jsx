import { useCallback, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import BookCover from '../../components/books/BookCover.jsx';
import Alert from '../../components/common/Alert.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import Stars from '../../components/common/Stars.jsx';
import ReviewsSection from '../../components/reviews/ReviewsSection.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useReadingList } from '../../hooks/useReadingList.js';
import { borrowService } from '../../services/borrowing.js';
import { booksService } from '../../services/catalog.js';

function BookView({ book }) {
  const location = useLocation();
  const { isAuthenticated, isLibrarian } = useAuth();
  const { items, dispatch } = useReadingList();
  const [request, setRequest] = useState({ status: 'idle', message: '' });

  const saved = items.some((item) => item.id === book.id);
  const available = book.availableCopies > 0;
  const reviews = book.reviews || [];
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;

  async function handleBorrow() {
    setRequest({ status: 'sending', message: '' });
    try {
      await borrowService.request(book.id);
      setRequest({ status: 'sent', message: 'Request sent. A librarian will review it shortly.' });
    } catch (err) {
      setRequest({ status: 'error', message: err.message });
    }
  }

  return (
    <>
      <article className="detail">
      <BookCover title={book.title} author={book.author} size="lg" />
      <div className="detail-body">
        <Link to="/" className="back-link">&larr; Back to catalog</Link>
        {book.genre?.name && <span className="badge badge-neutral">{book.genre.name}</span>}
        <h1>{book.title}</h1>
        <p className="lead">by {book.author}</p>

        <div className="rating-row">
          {average === null ? (
            <span className="muted">No reviews yet</span>
          ) : (
            <>
              <Stars value={average} />
              <span className="muted">{average.toFixed(1)} ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})</span>
            </>
          )}
        </div>

        <dl className="facts">
          <div><dt>Published</dt><dd>{book.publishedYear}</dd></div>
          <div><dt>ISBN</dt><dd>{book.isbn}</dd></div>
          <div>
            <dt>Availability</dt>
            <dd className={available ? 'availability ok' : 'availability out'}>
              {available ? `${book.availableCopies} of ${book.totalCopies} copies available` : 'All copies on loan'}
            </dd>
          </div>
        </dl>

        {request.status === 'sent' && <Alert tone="success">{request.message}</Alert>}
        {request.status === 'error' && <Alert tone="danger">{request.message}</Alert>}

        <div className="actions">
          {!isAuthenticated && (
            <Link to="/login" state={{ from: location }} className="btn btn-primary">Log in to request this book</Link>
          )}
          {isAuthenticated && !isLibrarian && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!available || request.status === 'sending' || request.status === 'sent'}
              onClick={handleBorrow}
            >
              {request.status === 'sending' ? 'Sending\u2026' : request.status === 'sent' ? 'Request sent' : 'Request to borrow'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            aria-pressed={saved}
            onClick={() => dispatch(saved ? { type: 'REMOVE_BOOK', id: book.id } : { type: 'ADD_BOOK', book })}
          >
            {saved ? 'Remove from reading list' : 'Add to reading list'}
          </button>
        </div>
        {isLibrarian && <p className="muted">Librarian accounts process borrow requests from the admin dashboard.</p>}
      </div>
    </article>
      <ReviewsSection bookId={book.id} />
    </>
  );
}

export default function BookDetailPage() {
  const { id } = useParams();
  const fetcher = useCallback((signal) => booksService.get(id, signal), [id]);
  const { data: book, error, loading, reload } = useAsync(fetcher);

  if (loading) return <LoadingState label="Loading book&hellip;" />;
  if (error?.status === 404) {
    return (
      <EmptyState title="Book not found">
        <Link to="/" className="btn btn-primary">Back to the catalog</Link>
      </EmptyState>
    );
  }
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  return <BookView key={book.id} book={book} />;
}