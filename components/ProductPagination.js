"use client";

export default function ProductPagination({ page, total, limit, loading, onPageChange, onLimitChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const button = 'px-3 py-2 rounded border border-slate-300 bg-white text-sm disabled:opacity-40 disabled:cursor-not-allowed';
  return <nav aria-label="Product pagination" className="flex flex-wrap items-center justify-between gap-4 py-5">
    <p className="text-sm text-slate-600" aria-live="polite">{total ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total} products` : '0 products'}</p>
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-sm">Per page <select aria-label="Products per page" className={button} value={limit} disabled={loading} onChange={e => onLimitChange(Number(e.target.value))}>{[12, 24, 48].map(n => <option key={n}>{n}</option>)}</select></label>
      <button className={button} disabled={loading || page <= 1} onClick={() => onPageChange(1)}>First</button>
      <button className={button} disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      {Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).map(n => <button key={n} aria-current={n === page ? 'page' : undefined} className={`${button} ${n === page ? '!bg-[#0c2340] text-white' : ''}`} disabled={loading || n === page} onClick={() => onPageChange(n)}>{n}</button>)}
      <button className={button} disabled={loading || page >= pages} onClick={() => onPageChange(page + 1)}>Next</button>
      <button className={button} disabled={loading || page >= pages} onClick={() => onPageChange(pages)}>Last</button>
    </div>
  </nav>;
}
