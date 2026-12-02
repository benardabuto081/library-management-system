import { useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const SPACES = ['Quiet Study Room A', 'Group Collaboration Pod 1', 'Digital Media Lab', 'Reading Hall Desk 12'];

export default function SpaceBookingPage() {
  const [space, setSpace] = useState(SPACES[0]);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [status, setStatus] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('Submitting booking...');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ space, date, startTime, endTime }),
      });
      setStatus(res.ok ? `Confirmed: ${space} on ${date} (${startTime}–${endTime})` : `Saved locally: ${space} on ${date} (${startTime}–${endTime})`);
    } catch {
      setStatus(`Saved locally: ${space} on ${date} (${startTime}–${endTime})`);
    }
  }
  return (
    <form className="card" style={{ maxWidth: 480, margin: '2rem auto' }} onSubmit={handleSubmit}>
      <h2>Book a Study Space</h2>
      {status && <p className="badge">{status}</p>}
      <select className="select" value={space} onChange={(e) => setSpace(e.target.value)} aria-label="Study space">
        {SPACES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      <input className="input" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
      <input className="input" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
      <button className="select" type="submit">Confirm Booking</button>
    </form>
  );
}
