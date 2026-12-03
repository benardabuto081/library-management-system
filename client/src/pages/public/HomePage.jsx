import { useCallback, useState } from 'react';
import BookGrid from '../../components/books/BookGrid.jsx';
import SearchBar from '../../components/books/SearchBar.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { genresService } from '../../services/catalog.js';

const loadGenres = (signal) => genresService.list(signal);

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [page, setPage] = useState(1);
  const { data: genres } = useAsync(loadGenres);

  const handleSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  function pickGenre(id) {
    setGenreId(id);
    setPage(1);
  }

  return (
    <>
      <section className="hero">
        <p className="eyebrow">UN SDG 4 &middot; Quality Education</p>
        <h1>Find your next great read.</h1>
        <p className="lead">
          Browse the catalog, save books to your reading list, request to borrow, and reserve a study space.
        </p>
        <SearchBar onSearch={handleSearch} />
      </section>

      <section aria-label="Catalog">
        <div className="chips" role="group" aria-label="Filter by genre">
          <button type="button" className="chip" aria-pressed={genreId === ''} onClick={() => pickGenre('')}>All genres</button>
          {(genres || []).map((g) => (
            <button key={g.id} type="button" className="chip" aria-pressed={genreId === g.id} onClick={() => pickGenre(g.id)}>
              {g.name}
            </button>
          ))}
        </div>
        <BookGrid genreId={genreId} search={search} page={page} onPageChange={setPage} />
      </section>
    </>
  );
}