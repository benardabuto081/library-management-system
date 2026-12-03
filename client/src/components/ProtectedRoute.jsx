import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { EmptyState } from './common/StateViews.jsx';

// UI-level guard only. The API enforces authorization on every request.
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <EmptyState title="You do not have access to this page">
        <Link to="/" className="btn btn-primary">Back to the catalog</Link>
      </EmptyState>
    );
  }
  return children;
}