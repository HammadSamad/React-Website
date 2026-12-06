import { useState, useMemo } from 'react';

const DEFAULT_WIDTHS = [400, 800, 1200, 1600];

/* Image with a themed shimmer while loading and a graceful gradient
   fallback if the request ever fails — so nothing looks broken. */
export default function SmartImage({
  src,
  alt = '',
  ratio,
  className = '',
  imgClassName = '',
  eager = false,
  label,
  style,
  // New responsive props
  srcSet,
  sizes,
  fetchPriority,
  widths = DEFAULT_WIDTHS,
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Auto-generate srcSet for Unsplash URLs if not provided
  const generatedSrcSet = useMemo(() => {
    if (srcSet) return srcSet;
    if (!src || !src.includes('unsplash.com')) return undefined;
    return widths
      .map(w => {
        const url = new URL(src);
        url.searchParams.set('w', String(w));
        url.searchParams.set('q', '80');
        url.searchParams.set('auto', 'format');
        url.searchParams.set('fit', 'crop');
        return `${url.toString()} ${w}w`;
      })
      .join(', ');
  }, [src, srcSet, widths]);

  const generatedSizes = sizes || '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

  return (
    <div
      className={`smart-img ${className}`}
      style={{ ...(ratio ? { aspectRatio: ratio } : null), ...style }}
      data-loaded={loaded}
      data-failed={failed}
    >
      {!failed && (
        <img
          src={src}
          srcSet={generatedSrcSet}
          sizes={generatedSizes}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchpriority={fetchPriority}
          className={imgClassName}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
      {failed && (
        <div className="smart-img__fallback">
          <span>{label || alt || 'LuxuryStay'}</span>
        </div>
      )}
    </div>
  );
}
