import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useReadingList } from '../../hooks/useReadingList.js';

const BRAND = 'Library Hub';

export default function Navbar() {
  const { user, isAuthenticated, isLibrarian, logout } = useAuth();
  const { items } = useReadingList();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

  function handleLogout() {
    logout();
    close();
    navigate('/login');
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <svg className="brand-mark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path fill="currentColor" d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5v-15Zm16 0A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5v-15Z" />
          </svg>
          <span>{BRAND}</span>
        </Link>
        <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((v) => !v)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="main-nav" className={open ? 'nav open' : 'nav'} aria-label="Main">
          <NavLink to="/" end className={linkClass} onClick={close}>Catalog</NavLink>
          <NavLink to="/reading-list" className={linkClass} onClick={close}>
            Reading list <span className="count">{items.length}</span>
          </NavLink>
          {isAuthenticated && <NavLink to="/book-space" className={linkClass} onClick={close}>Book a space</NavLink>}
          {isAuthenticated && !isLibrarian && <NavLink to="/dashboard" className={linkClass} onClick={close}>Dashboard</NavLink>}
          {isLibrarian && <NavLink to="/admin" className={linkClass} onClick={close}>Admin</NavLink>}
          <span className="nav-spacer" />
          {isAuthenticated ? (
            <>
              <span className="who" title={user.email}>{user.email}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass} onClick={close}>Log in</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}