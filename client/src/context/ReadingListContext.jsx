import { useEffect, useReducer } from 'react';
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
    default:
      return state;
  }
}

function loadInitialList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Local-only until the server-side /reading-list endpoints exist (see docs/API_CONTRACT.md).
export function ReadingListProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], loadInitialList);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: list stays in memory only */
    }
  }, [items]);

  return <ReadingListContext.Provider value={{ items, dispatch }}>{children}</ReadingListContext.Provider>;
}