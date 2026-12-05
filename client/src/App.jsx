import { Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import AdminBooksPage from './pages/admin/AdminBooksPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import PatronDashboardPage from './pages/patron/PatronDashboardPage.jsx';
import ReadingListPage from './pages/patron/ReadingListPage.jsx';
import SpaceBookingPage from './pages/patron/SpaceBookingPage.jsx';
import BookDetailPage from './pages/public/BookDetailPage.jsx';
import HomePage from './pages/public/HomePage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import NotFoundPage from './pages/public/NotFoundPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';
import { ROLES } from './utils/roles.js';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="books/:id" element={<BookDetailPage />} />
            <Route path="reading-list" element={<ReadingListPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="book-space" element={<ProtectedRoute><SpaceBookingPage /></ProtectedRoute>} />
            <Route path="dashboard" element={<ProtectedRoute roles={[ROLES.PATRON]}><PatronDashboardPage /></ProtectedRoute>} />
            <Route path="admin" element={<ProtectedRoute roles={[ROLES.LIBRARIAN]}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="admin/books" element={<ProtectedRoute roles={[ROLES.LIBRARIAN]}><AdminBooksPage /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ReadingListProvider>
    </AuthProvider>
  );
}