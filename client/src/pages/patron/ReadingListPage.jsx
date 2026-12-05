import { Link } from 'react-router-dom';
import BookCover from '../../components/books/BookCover.jsx';
import { EmptyState } from '../../components/common/StateViews.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useReadingList } from '../../hooks/useReadingList.js';

export default function ReadingListPage() {
  const { items, dispatch } = useReadingList();
  const { isAuthenticated } = useAuth();

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Reading list</h1>
          <p className="muted">{isAuthenticated ? 'Saved to your account.' : 'Saved on this device. Log in to keep it with your account.'}</p>
        </div>
        {items.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'CLEAR_LIST' })}>Clear all</button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="Your reading list is empty">
          <p>Save books from the catalog to find them here later.</p>
          <Link to="/" className="btn btn-primary">Browse the catalog</Link>
        </EmptyState>
      ) : (
        <ul className="list">
          {items.map((book) => (
            <li key={book.id} className="list-row">
              <BookCover title={book.title} author={book.author} size="sm" />
              <div className="list-main">
                <Link to={`/books/${book.id}`}><strong>{book.title}</strong></Link>
                <p className="muted">by {book.author}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: 'REMOVE_BOOK', id: book.id })}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}