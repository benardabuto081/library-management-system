import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import { ReadingListContext } from './reading-list-context.js';

const STORAGE_KEY = 'library_reading_list';

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      return state.some((b) => b.id === action.book.id) ? state : [...state, action.book];
    case 'REMOVE_BOOK':
      return state.filter((b) => b.id !== action.id);
    case 'CLEAR_LIST':
      return [];
    case 'SET_LIST':
      return action.books;
    default:
      return state;
  }
}

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const fetchServerList = () => api.get('/reading-list').then((rows) => rows.map((row) => row.book));

function ReadingListState({ userId, children }) {
  const [items, rawDispatch] = useReducer(reducer, userId, (id) => (id ? [] : readLocal()));

  // Guests keep their list on this device.
  useEffect(() => {
    if (userId) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: the list stays in memory only */
    }
  }, [items, userId]);

  // On login: move any guest list into the account, then load the account list.
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    (async () => {
      const guestBooks = readLocal();
      if (guestBooks.length > 0) {
        await Promise.allSettled(guestBooks.map((b) => api.post('/reading-list', { bookId: b.id })));
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
      }
      try {
        const books = await fetchServerList();
        if (!cancelled) rawDispatch({ type: 'SET_LIST', books });
      } catch {
        /* keep the empty list; the next action will re-sync */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const dispatch = useCallback((action) => {
    rawDispatch(action);
    if (!userId) return;
    const resync = () => fetchServerList().then((books) => rawDispatch({ type: 'SET_LIST', books })).catch(() => {});
    if (action.type === 'ADD_BOOK') api.post('/reading-list', { bookId: action.book.id }).catch(resync);
    if (action.type === 'REMOVE_BOOK') api.del(`/reading-list/${action.id}`).catch(resync);
    if (action.type === 'CLEAR_LIST') Promise.allSettled(items.map((b) => api.del(`/reading-list/${b.id}`))).then(resync);
  }, [userId, items]);

  const value = useMemo(() => ({ items, dispatch }), [items, dispatch]);
  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

// Re-mounts when the user changes, so a guest list never leaks into an account (or the reverse).
export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return <ReadingListState key={userId ?? 'guest'} userId={userId}>{children}</ReadingListState>;
}