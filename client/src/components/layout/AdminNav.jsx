import { NavLink } from 'react-router-dom';

const cls = ({ isActive }) => (isActive ? 'active' : undefined);

export default function AdminNav() {
  return (
    <nav className="subnav" aria-label="Admin sections">
      <NavLink to="/admin" end className={cls}>Dashboard</NavLink>
      <NavLink to="/admin/books" className={cls}>Manage books</NavLink>
    </nav>
  );
}