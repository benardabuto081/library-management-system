import { api } from './api.js';

export const booksService = {
  list: (query, signal) => api.get('/books', { query, signal, auth: false }),
  get: (id, signal) => api.get(`/books/${id}`, { signal, auth: false }),
  create: (payload) => api.post('/books', payload),
  update: (id, payload) => api.patch(`/books/${id}`, payload),
  remove: (id) => api.del(`/books/${id}`),
};

export const genresService = {
  list: (signal) => api.get('/genres', { signal, auth: false }),
};