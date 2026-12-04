import { api } from './api.js';

export const borrowService = {
  request: (bookId) => api.post('/borrow-requests', { bookId }),
  listAll: (signal) => api.get('/borrow-requests', { signal }),
  setStatus: (id, status) => api.patch(`/borrow-requests/${id}`, { status }),
  mine: (query, signal) => api.get('/borrow-requests/me', { query, signal }),
};