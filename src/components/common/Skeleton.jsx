import { useMemo } from 'react';
import { Pagination } from './Pagination.jsx';

export function Skeleton({ className = '', style, ...props }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ ...style, '--skeleton-bg': 'var(--ink-soft, #6b7280)' }}
      {...props}
    />
  );
}

export function SkeletonText({ lines = 3, className = '', style }) {
  return useMemo(() => (
    <div className={`skeleton-text ${className}`} style={style}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton-line" style={{ width: i === lines - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  ), [lines, className, style]);
}

export function SkeletonCard({ className = '', style }) {
  return (
    <div className={`skeleton-card ${className}`} style={style}>
      <Skeleton className="skeleton-card__image" style={{ aspectRatio: '4/3' }} />
      <div className="skeleton-card__body">
        <SkeletonText lines={2} />
        <SkeletonText lines={1} style={{ marginTop: '0.5rem' }} />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 6, className = '', style }) {
  return useMemo(() => (
    <div className={`skeleton-table ${className}`} style={style}>
      <div className="skeleton-table__header">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="skeleton-table__cell" style={{ width: i === 0 ? '25%' : '15%' }} />
        ))}
      </div>
      <div className="skeleton-table__body">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="skeleton-table__row">
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton key={c} className="skeleton-table__cell" style={{ width: c === 0 ? '25%' : '15%' }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  ), [rows, columns, className, style]);
}

export function SkeletonStatCard({ className = '', style }) {
  return (
    <div className={`skeleton-stat-card ${className}`} style={style}>
      <div className="skeleton-stat__icon">
        <Skeleton className="skeleton-stat__icon-inner" style={{ width: 36, height: 36, borderRadius: '50%' }} />
      </div>
      <SkeletonText lines={2} style={{ marginTop: '0.5rem' }} />
    </div>
  );
}

export function SkeletonListItem({ className = '', style }) {
  return (
    <div className={`skeleton-list-item ${className}`} style={style}>
      <Skeleton className="skeleton-avatar" style={{ width: 40, height: 40, borderRadius: '50%' }} />
      <div className="skeleton-list__content">
        <SkeletonText lines={2} />
      </div>
    </div>
  );
}

export function SkeletonKpiGrid({ count = 3, className = '', style }) {
  return useMemo(() => (
    <div className={`skeleton-kpi-grid ${className}`} style={style}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonStatCard key={i} />
      ))}
    </div>
  ), [count, className, style]);
}

export { Pagination };