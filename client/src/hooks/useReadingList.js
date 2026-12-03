import { useContext } from 'react';
import { ReadingListContext } from '../context/reading-list-context.js';

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}