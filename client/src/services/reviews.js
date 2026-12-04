import { api } from './api.js';

export const reviewsService = {
  list: (bookId, query, signal) => api.get(`/books/${bookId}/reviews`, { query, signal, auth: false }),
  create: (bookId, payload) => api.post(`/books/${bookId}/reviews`, payload),
  update: (id, payload) => api.patch(`/reviews/${id}`, payload),
  remove: (id) => api.del(`/reviews/${id}`),
};