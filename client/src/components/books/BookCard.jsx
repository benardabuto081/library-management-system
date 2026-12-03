import { Link } from 'react-router-dom';
import { useReadingList } from '../../hooks/useReadingList.js';
import BookCover from './BookCover.jsx';

export default function BookCard({ book }) {
  const { items, dispatch } = useReadingList();
  const saved = items.some((item) => item.id === book.id);
  const available = book.availableCopies > 0;

  function toggleList() {
    dispatch(saved ? { type: 'REMOVE_BOOK', id: book.id } : { type: 'ADD_BOOK', book });
  }

  return (
    <article className="book-card">
      <Link to={`/books/${book.id}`} className="book-card-link">
        <BookCover title={book.title} author={book.author} />
        <div className="book-card-body">
          {book.genre?.name && <span className="badge badge-neutral">{book.genre.name}</span>}
          <h3>{book.title}</h3>
          <p className="muted">by {book.author}</p>
          <p className={available ? 'availability ok' : 'availability out'}>
            {available ? `${book.availableCopies} of ${book.totalCopies} available` : 'All copies on loan'}
          </p>
        </div>
      </Link>
      <button type="button" className="btn btn-ghost btn-block" aria-pressed={saved} onClick={toggleList}>
        {saved ? 'Remove from reading list' : 'Add to reading list'}
      </button>
    </article>
  );
}