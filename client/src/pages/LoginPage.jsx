import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { items, dispatch } = useReadingList();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      const token = data.access_token || data.token;
      localStorage.setItem('token', token);
      const userKey = `reading_list_${email.trim().toLowerCase()}`;
      const savedUserList = JSON.parse(localStorage.getItem(userKey) || '[]');
      dispatch({ type: 'MERGE_LIST', books: [...savedUserList, ...items] });
      localStorage.setItem(userKey, JSON.stringify([...savedUserList, ...items]));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    }
  }

  return (
    <form className="card" style={{ maxWidth: 420, margin: '2rem auto' }} onSubmit={handleSubmit}>
      <h2>Login</h2>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="select" type="submit">Sign In</button>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
    </form>
  );
}
  return (
    <form className="card" style={{ maxWidth: 420, margin: '2rem auto' }} onSubmit={handleSubmit}>
      <h2>Login</h2>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="select" type="submit">Sign In</button>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
    </form>
  );
}
