"use client";

import { useEffect, useState } from 'react';
import { api } from './api';

export default function useProductPage(filters, enabled = true) {
  const key = JSON.stringify(filters);
  const [position, setPosition] = useState({ key, page: 1, limit: 24 });
  const page = position.key === key ? position.page : 1;
  const limit = position.limit;
  const [result, setResult] = useState({ data: [], total: 0 });
  const [requestKey, setRequestKey] = useState('');
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const currentKey = JSON.stringify([key, page, limit, enabled, retry]);
  useEffect(() => {
    let cancelled = false;
    setPending(true); setError('');
    const timer = setTimeout(async () => {
      try {
        const response = enabled ? await api.products.getAll({ ...JSON.parse(key), page, limit }) : { data: [], total: 0 };
        if (cancelled) return;
        const lastPage = Math.max(1, Math.ceil(response.total / limit));
        if (page > lastPage) { setPosition({ key, page: lastPage, limit }); return; }
        setResult(response);
      } catch (err) {
        if (!cancelled) { setError(err.message || 'Unable to load products.'); setResult({ data: [], total: 0 }); }
      } finally {
        if (!cancelled) { setPending(false); setRequestKey(currentKey); }
      }
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [key, page, limit, enabled, retry, currentKey]);
  return { products: result.data || [], total: result.total || 0, maxPrice: result.maxPrice,
    loading: pending || requestKey !== currentKey, error, page, limit,
    onPageChange: next => setPosition({ key, page: next, limit }),
    onLimitChange: next => setPosition({ key, page: 1, limit: next }),
    retry: () => setRetry(value => value + 1) };
}
