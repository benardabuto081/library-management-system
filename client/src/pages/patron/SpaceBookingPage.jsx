import { useState } from 'react';
import Alert from '../../components/common/Alert.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import Field from '../../components/forms/Field.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { spacesService } from '../../services/spaces.js';
import { formatDate, todayISO } from '../../utils/format.js';

const loadSpaces = (signal) => spacesService.list(signal);

export default function SpaceBookingPage() {
  const spaces = useAsync(loadSpaces);
  const [form, setForm] = useState({ spaceId: '', date: '', startTime: '', endTime: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const spaceId = form.spaceId || spaces.data?.[0]?.id || '';
  const timeError = form.startTime && form.endTime && form.startTime >= form.endTime ? 'End time must be after start time.' : '';

  async function handleSubmit(e) {
    e.preventDefault();
    if (timeError) return;
    setSubmitting(true);
    setError('');
    try {
      const booking = await spacesService.book({ spaceId, date: form.date, startTime: form.startTime, endTime: form.endTime });
      setConfirmed(booking);
    } catch (err) {
      setError(err.status === 409 ? 'That space is already booked for part of this time. Try another time or space.' : err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (spaces.loading && !spaces.data) return <LoadingState label="Loading study spaces&hellip;" />;
  if (spaces.error) return <ErrorState message={spaces.error.message} onRetry={spaces.reload} />;
  if (!spaces.data || spaces.data.length === 0) {
    return <EmptyState title="No study spaces yet">A librarian needs to add spaces before they can be booked.</EmptyState>;
  }

  if (confirmed) {
    return (
      <section className="panel auth-card">
        <h1>Booking confirmed</h1>
        <Alert tone="success">
          {confirmed.space?.name} on {formatDate(confirmed.date)}, {confirmed.startTime}&ndash;{confirmed.endTime}.
        </Alert>
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={() => { setConfirmed(null); setForm({ spaceId: '', date: '', startTime: '', endTime: '' }); }}
        >
          Book another space
        </button>
      </section>
    );
  }

  return (
    <form className="panel auth-card" onSubmit={handleSubmit}>
      <h1>Book a study space</h1>
      <p className="muted">Pick a space and a time slot. Overlapping bookings are rejected automatically.</p>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field as="select" label="Space" id="space" value={spaceId} onChange={set('spaceId')}>
        {spaces.data.map((s) => <option key={s.id} value={s.id}>{s.name} (seats {s.capacity})</option>)}
      </Field>
      <Field label="Date" id="date" type="date" min={todayISO()} value={form.date} onChange={set('date')} required />
      <div className="field-row">
        <Field label="Start time" id="start" type="time" value={form.startTime} onChange={set('startTime')} required />
        <Field label="End time" id="end" type="time" value={form.endTime} onChange={set('endTime')} error={timeError} required />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? 'Booking\u2026' : 'Confirm booking'}
      </button>
    </form>
  );
}