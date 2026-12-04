import { useCallback, useState } from 'react';
import SearchBar from '../../components/books/SearchBar.jsx';
import Alert from '../../components/common/Alert.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import Field from '../../components/forms/Field.jsx';
import AdminNav from '../../components/layout/AdminNav.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { booksService, genresService } from '../../services/catalog.js';

const PAGE_SIZE = 10;
const EMPTY = { title: '', author: '', isbn: '', publishedYear: '', totalCopies: '1', genreId: '' };
const loadGenres = (signal) => genresService.list(signal);

export default function AdminBooksPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const fetcher = useCallback(
    (signal) => booksService.list({ page, search, limit: PAGE_SIZE }, signal),
    [page, search],
  );
  const books = useAsync(fetcher);
  const genres = useAsync(loadGenres);

  const [editing, setEditing] = useState(null); // null | 'new' | book id
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const handleSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const genreList = genres.data || [];

  function openNew() {
    setForm({ ...EMPTY, genreId: genreList[0]?.id || '' });
    setEditing('new');
    setNotice(null);
  }

  function openEdit(book) {
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      publishedYear: String(book.publishedYear),
      totalCopies: String(book.totalCopies),
      genreId: book.genreId,
    });
    setEditing(book.id);
    setNotice(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      publishedYear: Number(form.publishedYear),
      genreId: form.genreId,
    };
    try {
      if (editing === 'new') {
        await booksService.create({ ...payload, totalCopies: Number(form.totalCopies) });
        setNotice({ tone: 'success', text: `"${payload.title}" was added to the catalog.` });
      } else {
        await booksService.update(editing, payload);
        setNotice({ tone: 'success', text: `"${payload.title}" was updated.` });
      }
      setEditing(null);
      books.reload();
    } catch (err) {
      const text = err.status >= 500
        ? 'The server could not save this book. Check that the ISBN is not already in use.'
        : err.message;
      setNotice({ tone: 'danger', text });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    setNotice(null);
    try {
      await booksService.remove(book.id);
      setNotice({ tone: 'success', text: `"${book.title}" was removed.` });
      setConfirmId(null);
      if (books.data?.data.length === 1 && page > 1) setPage(page - 1);
      else books.reload();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    }
  }

  const list = books.data?.data;

  return (
    <section>
      <AdminNav />
      <div className="page-header">
        <div>
          <h1>Manage books</h1>
          <p className="muted">Add, edit and remove titles in the catalog.</p>
        </div>
        {editing === null && <button type="button" className="btn btn-primary" onClick={openNew}>Add a book</button>}
      </div>

      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      {editing !== null && (
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <h2>{editing === 'new' ? 'Add a book' : 'Edit book'}</h2>
          <Field label="Title" id="b-title" value={form.title} onChange={set('title')} required />
          <Field label="Author" id="b-author" value={form.author} onChange={set('author')} required />
          <div className="field-row">
            <Field label="ISBN" id="b-isbn" value={form.isbn} onChange={set('isbn')} required />
            <Field label="Year published" id="b-year" type="number" min="1" max="2100" value={form.publishedYear} onChange={set('publishedYear')} required />
          </div>
          <div className="field-row">
            <Field as="select" label="Genre" id="b-genre" value={form.genreId} onChange={set('genreId')} required>
              <option value="" disabled>Select a genre</option>
              {genreList.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Field>
            {editing === 'new' ? (
              <Field label="Copies" id="b-copies" type="number" min="1" value={form.totalCopies} onChange={set('totalCopies')} required />
            ) : (
              <Field label="Copies" id="b-copies" value={form.totalCopies} disabled hint="Copy counts change through borrowing." />
            )}
          </div>
          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving\u2026' : 'Save book'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="toolbar"><SearchBar onSearch={handleSearch} /></div>

      {books.error ? (
        <ErrorState message={books.error.message} onRetry={books.reload} />
      ) : !list ? (
        <LoadingState label="Loading books&hellip;" />
      ) : list.length === 0 ? (
        <EmptyState title="No books found">Try a different search, or add a new book.</EmptyState>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Title</th><th>Genre</th><th>ISBN</th><th>Copies</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {list.map((b) => (
                  <tr key={b.id}>
                    <td data-label="Title"><strong>{b.title}</strong><br /><span className="muted">{b.author}</span></td>
                    <td data-label="Genre">{b.genre?.name}</td>
                    <td data-label="ISBN">{b.isbn}</td>
                    <td data-label="Copies">{b.availableCopies} / {b.totalCopies}</td>
                    <td data-label="Actions" className="row-actions">
                      {confirmId === b.id ? (
                        <>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(b)}>Confirm delete</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(b)}>Edit</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmId(b.id)}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={books.data.meta.page} totalPages={books.data.meta.totalPages} onChange={setPage} />
        </>
      )}
    </section>
  );
}