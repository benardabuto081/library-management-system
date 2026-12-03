import { api } from './api.js';

export const booksService = {
  list: (query, signal) => api.get('/books', { query, signal, auth: false }),
  get: (id, signal) => api.get(`/books/${id}`, { signal, auth: false }),
};

export const genresService = {
  list: (signal) => api.get('/genres', { signal, auth: false }),
};