import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from './Icon.jsx';

const focusables = (root) => {
  if (!root) return [];
  return [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
};

export default function Modal({ open, onClose, title, subtitle, children, footer, wide = false }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const [contentReady, setContentReady] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Defer heavy children until the dialog shell has painted once, so the
  // opening animation isn't competing with layout/decode of the content.
  useEffect(() => {
    if (!open) {
      setContentReady(false);
      return undefined;
    }
    const raf = window.requestAnimationFrame(() => setContentReady(true));
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  // Focus once content is mounted (the body may still be empty on the first frame).
  useEffect(() => {
    if (!open || !contentReady) return undefined;
    const raf = window.requestAnimationFrame(() => {
      const scope = dialogRef.current?.querySelector('.modal__body') || dialogRef.current;
      const target = scope
        ? [...scope.querySelectorAll('input, select, textarea')].find((el) => !el.disabled && el.offsetParent !== null)
        : null;
      (target || focusables(dialogRef.current)[0] || dialogRef.current)?.focus?.({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, contentReady]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
    const onKey = (e) => {
      if (e.key === 'Escape') { onCloseRef.current?.(); return; }
      if (e.key !== 'Tab') return;
      const list = focusables(dialogRef.current);
      if (list.length === 0) { e.preventDefault(); return; }
      const firstEl = list[0];
      const lastEl = list[list.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      document.body.classList.remove('modal-open');
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        >
          {/* The blur lives on a static layer that never animates, so the browser
              blurs the backdrop once instead of re-blurring every frame while the
              dialog transition runs — the per-frame blur was the source of the
              modal-open jank. The dim + dialog animations below are unchanged. */}
          <div className="modal-blur" aria-hidden="true" />
          <motion.div
            ref={dialogRef}
            className={`modal ${wide ? 'modal--wide' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            {(title || subtitle) && (
              <div className="modal__head">
                <div>
                  {title && <h3 className="modal__title">{title}</h3>}
                  {subtitle && <p className="modal__sub">{subtitle}</p>}
                </div>
                <button className="modal__close" onClick={onClose} aria-label="Close dialog">
                  <Icon name="close" size={20} />
                </button>
              </div>
            )}
            <div className="modal__body">{contentReady ? children : null}</div>
            {footer && <div className="modal__foot">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
