import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Alert from '../../components/common/Alert.jsx';
import Field from '../../components/forms/Field.jsx';
import { useAuth } from '../../hooks/useAuth.js';

export default function LoginPage() {
  const { login, isAuthenticated, isLibrarian } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || (isLibrarian ? '/admin' : '/');
  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form.email.trim(), form.password);
    } catch (err) {
      setError(err.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : err.message || 'Login failed');
      setSubmitting(false);
    }
  }

  return (
    <form className="panel auth-card" onSubmit={handleSubmit} noValidate={false}>
      <h1>Welcome back</h1>
      <p className="muted">Log in to request books and reserve study spaces.</p>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="Email" id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
      <Field label="Password" id="password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} required />
      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? 'Signing in\u2026' : 'Log in'}
      </button>
      <p className="muted center">No account? <Link to="/register">Register</Link></p>
    </form>
  );
}