import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Alert from '../../components/common/Alert.jsx';
import Field from '../../components/forms/Field.jsx';
import { useAuth } from '../../hooks/useAuth.js';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const passwordError = form.password && form.password.length < 6 ? 'Use at least 6 characters.' : '';
  const confirmError = form.confirm && form.confirm !== form.password ? 'Passwords do not match.' : '';

  async function handleSubmit(e) {
    e.preventDefault();
    if (passwordError || confirmError) return;
    setError('');
    setSubmitting(true);
    try {
      // Never send a role: new accounts are always patrons.
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setError(err.message || 'Registration failed');
      setSubmitting(false);
    }
  }

  return (
    <form className="panel auth-card" onSubmit={handleSubmit}>
      <h1>Create your account</h1>
      <p className="muted">Join to borrow books and reserve study spaces.</p>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="Full name" id="name" autoComplete="name" value={form.name} onChange={set('name')} required />
      <Field label="Email" id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
      <Field label="Password" id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={passwordError} required />
      <Field label="Confirm password" id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={confirmError} required />
      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? 'Creating account\u2026' : 'Create account'}
      </button>
      <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}