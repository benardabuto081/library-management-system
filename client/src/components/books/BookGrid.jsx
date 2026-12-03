import { useCallback } from 'react';
import { useAsync } from '../../hooks/useAsync.js';
import { booksService } from '../../services/catalog.js';
import { EmptyState, ErrorState, GridSkeleton } from '../common/StateViews.jsx';
import Pagination from '../common/Pagination.jsx';
import BookCard from './BookCard.jsx';

const PAGE_SIZE = 12;

export default function BookGrid({ genreId, search, page, onPageChange }) {
  const fetcher = useCallback(
    (signal) => booksService.list({ genreId, search, page, limit: PAGE_SIZE }, signal),
    [genreId, search, page],
  );
  const { data, error, loading, reload } = useAsync(fetcher);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return <GridSkeleton />;
  if (data.data.length === 0) {
    return <EmptyState title="No books found">Try a different search term or genre.</EmptyState>;
  }

  return (
    <>
      <p className="muted results-count">{data.meta.total} {data.meta.total === 1 ? 'book' : 'books'}</p>
      <div className={loading ? 'grid is-loading' : 'grid'}>
        {data.data.map((book) => <BookCard key={book.id} book={book} />)}
      </div>
      <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={onPageChange} />
    </>
  );
}