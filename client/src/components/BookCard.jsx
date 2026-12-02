import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card">
      {book.genre?.name && <span className="badge">{book.genre.name}</span>}
      <h3>{book.title}</h3>
      <p className="muted">by {book.author}</p>
      <p className="muted">
        {book.availableCopies} of {book.totalCopies} available · {book.publishedYear}
      </p>
    </Link>
  );
}
