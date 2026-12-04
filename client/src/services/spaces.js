import { api } from './api.js';

export const spacesService = {
  list: (signal) => api.get('/bookings/spaces', { signal }),
  book: (payload) => api.post('/bookings', payload),
  listAll: (signal) => api.get('/bookings', { signal }),
  mine: (query, signal) => api.get('/bookings/me', { query, signal }),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`),
};