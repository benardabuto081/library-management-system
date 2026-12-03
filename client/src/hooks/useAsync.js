import { useCallback, useEffect, useState } from 'react';

// Runs `fetcher(signal)` whenever the (memoised) fetcher changes.
// Keeps the previous data on screen while a refetch is in flight.
export function useAsync(fetcher) {
  const [result, setResult] = useState({ fetcher: null, version: -1, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetcher(controller.signal)
      .then((data) => setResult({ fetcher, version, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ fetcher, version, data: null, error });
      });
    return () => controller.abort();
  }, [fetcher, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading = result.fetcher !== fetcher || result.version !== version;
  return { data: result.data, error: loading ? null : result.error, loading, reload };
}