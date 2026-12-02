import { createContext, useContext, useEffect, useReducer } from 'react';

const STORAGE_KEY = 'library_reading_list';
const ReadingListContext = createContext(null);

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      return state.some((b) => b.id === action.book.id) ? state : [...state, action.book];
    case 'REMOVE_BOOK':
      return state.filter((b) => b.id !== action.id);
    case 'CLEAR_LIST':
      return [];
    case 'MERGE_LIST': {
      const merged = [...state];
      for (const b of action.books || []) {
        if (!merged.some((item) => item.id === b.id)) merged.push(b);
      }
      return merged;
    }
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

export function ReadingListProvider({ children }) {
  const [items, dispatch] = useReducer(readingListReducer, [], loadInitialList);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  return (
    <ReadingListContext.Provider value={{ items, dispatch }}>
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  return useContext(ReadingListContext);
}
