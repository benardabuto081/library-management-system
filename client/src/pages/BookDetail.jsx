import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetch(`${API_URL}/books/${id}`)
      .then((res) => { if (!res.ok) throw new Error('Book not found'); return res.json(); })
      .then(setBook)
      .catch((err) => setError(err.message || 'Failed to load book'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="skeleton" style={{ height: 260 }} />;
  if (error || !book) return <div className="state-box"><p>⚠️ {error || 'Book not found'}</p><Link to="/">← Back to Catalog</Link></div>;

  return (
    <article className="card" style={{ maxWidth: 680 }}>
      <Link to="/" className="muted">← Back to Catalog</Link>
      {book.genre?.name && <span className="badge">{book.genre.name}</span>}
      <h1>{book.title}</h1>
      <p className="muted">by {book.author} · Published {book.publishedYear}</p>
      <p><strong>ISBN:</strong> {book.isbn}</p>
      <p><strong>Availability:</strong> {book.availableCopies} of {book.totalCopies} copies available</p>
    </article>
  );
}
