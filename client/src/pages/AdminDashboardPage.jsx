import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function AdminDashboardPage() {
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  async function loadData() {
    try {
      const [reqRes, bookRes] = await Promise.all([
        fetch(`${API_URL}/borrow-requests`, { headers }),
        fetch(`${API_URL}/bookings`, { headers }),
      ]);
      if (!reqRes.ok || !bookRes.ok) throw new Error('Librarian access required');
      setRequests(await reqRes.json());
      setBookings(await bookRes.json());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { loadData(); }, []);
  async function updateStatus(id, status) {
    await fetch(`${API_URL}/borrow-requests/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  return (
    <section>
      <h2>Librarian Admin Dashboard</h2>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <h3>Borrow Requests ({requests.length})</h3>
      {requests.map((r) => (
        <div key={r.id} className="card" style={{ marginBottom: '0.75rem' }}>
          <strong>{r.book?.title}</strong> — {r.user?.name} ({r.status}) · Fine: ${r.fineAmount}
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button className="select" onClick={() => updateStatus(r.id, 'APPROVED')}>Approve</button>
            <button className="select" onClick={() => updateStatus(r.id, 'RETURNED')}>Mark Returned</button>
            <button className="select" onClick={() => updateStatus(r.id, 'REJECTED')}>Reject</button>
          </div>
        </div>
      ))}
      <h3>Space Bookings ({bookings.length})</h3>
      {bookings.map((b) => (
        <div key={b.id} className="card" style={{ marginBottom: '0.5rem' }}>
          <strong>{b.space?.name}</strong> — {b.user?.name} on {new Date(b.date).toLocaleDateString()} ({b.startTime}–{b.endTime})
        </div>
      ))}
    </section>
  );
}
