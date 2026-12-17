import { useCallback, useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';

// Hook daftar generik: state loading/error/data + query (search, filter, page)
export function useApiList<T>(endpoint: string, query: Record<string, string | number | undefined>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const serialized = JSON.stringify(query);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries(JSON.parse(serialized) as Record<string, unknown>).filter(
          ([, v]) => v !== undefined && v !== ''
        )
      );
      const res = await api.get<T>(endpoint, { params });
      setData(res.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [endpoint, serialized]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

// Debounce input pencarian
export function useDebounced(value: string, delay = 400): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export interface LaravelPage<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}
