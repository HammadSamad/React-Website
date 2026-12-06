import { useMemo } from 'react';
import Icon from './Icon.jsx';

export function Pagination({ 
  currentPage = 1, 
  totalPages = 1, 
  onPageChange, 
  showPageSize = false,
  pageSize = 25,
  onPageSizeChange,
  className = '',
  'aria-label': ariaLabel = 'Pagination'
}) {
  if (totalPages <= 1) return null;

  const pages = useMemo(() => {
    const pages = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = start; i <= end; i++) pages.push(i);
      
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    
    return pages;
  }, [currentPage, totalPages]);

  return (
    <nav className={`pagination ${className}`} aria-label={ariaLabel}>
      {showPageSize && (
        <div className="pagination__size">
          <label htmlFor="page-size" className="sr-only">Items per page</label>
          <select
            id="page-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
            className="select select--sm"
            style={{ width: 'auto', paddingRight: '2.5rem' }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      )}
      
      <ul className="pagination__list">
        <li>
          <button
            className="pagination__btn pagination__btn--prev"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
          >
            <Icon name="chevronLeft" size={16} />
          </button>
        </li>
        
        {pages.map((page, idx) => (
          <li key={idx}>
            {page === '...' ? (
              <span className="pagination__ellipsis" aria-hidden="true">…</span>
            ) : (
              <button
                className={`pagination__btn ${page === currentPage ? 'is-active' : ''}`}
                onClick={() => onPageChange(page)}
                aria-label={`Page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            )}
          </li>
        ))}
        
        <li>
          <button
            className="pagination__btn pagination__btn--next"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
          >
            <Icon name="chevronRight" size={16} />
          </button>
        </li>
      </ul>
      
      <div className="pagination__info" aria-live="polite">
        Page {currentPage} of {totalPages}
      </div>
    </nav>
  );
}