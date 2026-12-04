import { useCallback, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../hooks/useAuth.js';
import { reviewsService } from '../../services/reviews.js';
import { formatDate } from '../../utils/format.js';
import Alert from '../common/Alert.jsx';
import Pagination from '../common/Pagination.jsx';
import { ErrorState, LoadingState } from '../common/StateViews.jsx';
import Stars from '../common/Stars.jsx';
import Field from '../forms/Field.jsx';

const PAGE_SIZE = 5;
const MAX_COMMENT = 2000;

function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
          className={n <= value ? 'star-btn on' : 'star-btn'}
          onClick={() => onChange(n)}
        >
          {'\u2605'}
        </button>
      ))}
    </div>
  );
}

export default function ReviewsSection({ bookId }) {
  const location = useLocation();
  const { user, isAuthenticated, isLibrarian } = useAuth();
  const [page, setPage] = useState(1);
  const fetcher = useCallback(
    (signal) => reviewsService.list(bookId, { page, limit: PAGE_SIZE }, signal),
    [bookId, page],
  );
  const { data, error, reload } = useAsync(fetcher);

  const [editingId, setEditingId] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const reviews = data?.reviews || [];
  const mine = reviews.find((r) => r.userId === user?.id);
  const canWrite = isAuthenticated && !isLibrarian;

  function refresh() {
    if (page !== 1) setPage(1);
    else reload();
  }

  function reset() {
    setEditingId(null);
    setRating(0);
    setComment('');
  }

  function startEdit(review) {
    setEditingId(review.id);
    setRating(review.rating);
    setComment(review.comment || '');
    setNotice(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (rating < 1) {
      setNotice({ tone: 'danger', text: 'Choose a star rating first.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      if (editingId) {
        await reviewsService.update(editingId, { rating, comment: comment.trim() });
        setNotice({ tone: 'success', text: 'Your review was updated.' });
      } else {
        await reviewsService.create(bookId, { rating, comment: comment.trim() || undefined });
        setNotice({ tone: 'success', text: 'Thanks for your review!' });
      }
      reset();
      refresh();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(review) {
    setNotice(null);
    try {
      await reviewsService.remove(review.id);
      setConfirmId(null);
      setNotice({ tone: 'success', text: 'The review was deleted.' });
      if (reviews.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    }
  }

  let body;
  if (error?.status === 404) {
    body = <p className="muted">Reviews are not available yet.</p>;
  } else if (error) {
    body = <ErrorState message={error.message} onRetry={reload} />;
  } else if (!data) {
    body = <LoadingState label="Loading reviews&hellip;" />;
  } else {
    body = (
      <>
        <div className="review-summary">
          {data.reviewCount === 0 ? (
            <span className="muted">{isLibrarian ? 'No reviews yet.' : 'No reviews yet. Be the first to share what you thought.'}</span>
          ) : (
            <>
              <Stars value={data.averageRating} />
              <strong>{data.averageRating.toFixed(1)}</strong>
              <span className="muted">({data.reviewCount} {data.reviewCount === 1 ? 'review' : 'reviews'})</span>
            </>
          )}
        </div>

        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        {!isAuthenticated && (
          <p className="muted"><Link to="/login" state={{ from: location }}>Log in</Link> to write a review.</p>
        )}

        {canWrite && (editingId || !mine) && (
          <form className="panel form-panel" onSubmit={handleSubmit}>
            <h3>{editingId ? 'Edit your review' : 'Write a review'}</h3>
            <StarInput value={rating} onChange={setRating} />
            <Field
              as="textarea"
              label="Comment (optional)"
              id="review-comment"
              rows={3}
              maxLength={MAX_COMMENT}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              hint={`${comment.length}/${MAX_COMMENT}`}
            />
            <div className="actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving\u2026' : editingId ? 'Save changes' : 'Post review'}
              </button>
              {editingId && <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>}
            </div>
          </form>
        )}

        {reviews.map((r) => {
          const own = r.userId === user?.id;
          return (
            <article key={r.id} className="review">
              <div className="review-head">
                <span><strong>{r.user?.name || 'Reader'}</strong>{own && <span className="muted"> (you)</span>}</span>
                <span className="muted">{formatDate(r.createdAt)}</span>
              </div>
              <Stars value={r.rating} />
              {r.comment && <p>{r.comment}</p>}
              {(own || isLibrarian) && (
                <div className="row-actions">
                  {confirmId === r.id ? (
                    <>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>Confirm delete</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      {own && !isLibrarian && <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmId(r.id)}>Delete</button>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}

        <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
      </>
    );
  }

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>
      {body}
    </section>
  );
}