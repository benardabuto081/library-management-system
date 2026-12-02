import { useEffect, useState } from 'react';

export default function SearchBar({ onSearch, initialValue = '' }) {
  const [term, setTerm] = useState(initialValue);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(term.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [term, onSearch]);

  return (
    <input
      type="search"
      className="input"
      placeholder="Search books by title or author..."
      value={term}
      onChange={(e) => setTerm(e.target.value)}
    />
  );
}
