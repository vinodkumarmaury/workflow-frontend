import { useState, useEffect, useCallback } from "react";

/**
 * useFetch — minimal data-fetching hook.
 * @param {Function} fn  — async function that returns data
 * @param {Array}    deps — dependency array (re-fetches when deps change)
 */
export function useFetch(fn, deps = [], defaultValue = null) {
  const [data, setData] = useState(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const run = useCallback(() => {
    setLoading(true);
    fn()
      .then((d) => { setData(d); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { run(); }, [run]);

  return { data, loading, error, refetch: run };
}
