import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { items, dispatch } = useReadingList();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  function handleLogout() {
    localStorage.removeItem('token');
    navigate('/login');
  }

  return (
    <header className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
      <Link to="/" className="brand">📚 Library Catalog</Link>
      <nav style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <Link to="/book-space">Book Space</Link>
        <span className="badge">Reading List ({items.length})</span>
        {items.length > 0 && <button type="button" className="select" onClick={() => dispatch({ type: 'CLEAR_LIST' })}>Clear</button>}
        {token ? <button type="button" className="select" onClick={handleLogout}>Logout</button> : <><Link to="/login">Login</Link><Link to="/register">Register</Link></>}
      </nav>
    </header>
  );
}
