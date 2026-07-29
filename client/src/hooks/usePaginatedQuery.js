import { useCallback, useEffect, useState } from 'react';

/**
 * Generic paginated-list state, shaped around the backend's shared
 * pagination contract (server/src/utils/apiFeatures.js): every list endpoint
 * returns `{ data, meta: { page, limit, total, totalPages } }` and accepts
 * `page/limit/sort/search/<filters>` query params. Reused by every
 * feature module with a list page (Users, Drivers, Vehicles, ...) instead of
 * each one re-implementing the same fetch/loading/params bookkeeping.
 */
const usePaginatedQuery = (fetchFn, initialParams = {}) => {
  const [params, setParamsState] = useState({ page: 1, limit: 10, ...initialParams });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn(params);
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
    // fetchFn is expected to be stable (defined outside render or memoized by the caller).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const setParams = useCallback((patch) => {
    setParamsState((prev) => ({
      ...prev,
      ...patch,
      // Any filter/search/sort change should reset back to page 1, unless the
      // caller is explicitly changing the page itself.
      page: 'page' in patch ? patch.page : 1,
    }));
  }, []);

  return { rows, meta, loading, error, params, setParams, refetch: fetchPage };
};

export default usePaginatedQuery;
