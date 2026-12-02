import { useEffect, useState } from 'react';
import BookCard from './BookCard.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function BookGrid({ genreId, search, sortBy = 'title' }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);
    fetch(`${API_URL}/books?${params.toString()}`, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error(`Failed (${res.status})`); return res.json(); })
      .then((payload) => setBooks(Array.isArray(payload) ? payload : payload.data || []))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message || 'Error loading books'); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [genreId, search]);

  if (loading) return <div className="grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" />)}</div>;
  if (error) return <div className="state-box"><p>⚠️ {error}</p></div>;
  if (books.length === 0) return <div className="state-box"><p>No books match your current search or filter.</p></div>;

  const sorted = [...books].sort((a, b) => (a[sortBy] || '').localeCompare(b[sortBy] || ''));
  return <div className="grid">{sorted.map((book) => <BookCard key={book.id} book={book} />)}</div>;
}
