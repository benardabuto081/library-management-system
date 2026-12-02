import { useCallback, useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function HomePage() {
  const [genres, setGenres] = useState([]);
  const [genreId, setGenreId] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('title');

  useEffect(() => {
    fetch(`${API_URL}/genres`).then((r) => (r.ok ? r.json() : [])).then(setGenres).catch(() => {});
  }, []);

  const handleSearch = useCallback((value) => setSearch(value), []);

  return (
    <section>
      <div className="toolbar">
        <SearchBar onSearch={handleSearch} />
        <select className="select" value={genreId} onChange={(e) => setGenreId(e.target.value)} aria-label="Filter by genre">
          <option value="">All Genres</option>
          {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort books">
          <option value="title">Sort: Title (A–Z)</option>
          <option value="author">Sort: Author (A–Z)</option>
        </select>
      </div>
      <BookGrid genreId={genreId} search={search} sortBy={sortBy} />
    </section>
  );
}
