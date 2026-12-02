import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      const token = data.access_token || data.token;
      if (token) localStorage.setItem('token', token);
      navigate(token ? '/' : '/login');
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
  }

  return (
    <form className="card" style={{ maxWidth: 420, margin: '2rem auto' }} onSubmit={handleSubmit}>
      <h2>Register</h2>
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      <input className="input" type="text" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
      <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="select" type="submit">Create Account</button>
      <p className="muted">Already have an account? <Link to="/login">Login</Link></p>
    </form>
  );
}
      <button className="select" type="submit">Create Account</button>
      <p className="muted">Already have an account? <Link to="/login">Login</Link></p>
    </form>
  );
}
