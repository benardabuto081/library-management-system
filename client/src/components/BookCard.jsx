import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookCard({ book }) {
  const { items, dispatch } = useReadingList();
  const saved = items.some((item) => item.id === book.id);

  function toggleList(e) {
    e.preventDefault();
    dispatch(saved ? { type: 'REMOVE_BOOK', id: book.id } : { type: 'ADD_BOOK', book });
  }

  return (
    <Link to={`/books/${book.id}`} className="card">
      {book.genre?.name && <span className="badge">{book.genre.name}</span>}
      <h3>{book.title}</h3>
      <p className="muted">by {book.author}</p>
      <p className="muted">{book.availableCopies} of {book.totalCopies} available · {book.publishedYear}</p>
      <button type="button" className="select" onClick={toggleList}>{saved ? 'Remove from List' : '+ Reading List'}</button>
    </Link>
  );
}
