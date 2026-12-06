import { createContext, useCallback, useContext, useMemo, useState } from 'react';

/* Toast state lives in its own context so showing/hiding a toast no longer
   re-renders every useData() consumer. The API (notify/dismiss) is exposed
   through a separate, identity-stable context so DataProvider can call notify
   without subscribing to toast changes. */
const ToastStateContext = createContext(null);
const ToastApiContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, kind = 'success') => {
    setToast({ message, kind, id: Date.now() });
    window.clearTimeout(notify._t);
    const duration = kind === 'error' ? 6000 : kind === 'warn' ? 4500 : 3200;
    notify._t = window.setTimeout(() => setToast(null), duration);
  }, []);

  const dismissToast = useCallback(() => {
    window.clearTimeout(notify._t);
    setToast(null);
  }, []);

  const api = useMemo(() => ({ notify, dismissToast }), [notify, dismissToast]);
  const state = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastApiContext.Provider value={api}>
      <ToastStateContext.Provider value={state}>
        {children}
      </ToastStateContext.Provider>
    </ToastApiContext.Provider>
  );
}

export function useToast() {
  const state = useContext(ToastStateContext);
  const api = useContext(ToastApiContext);
  if (!state || !api) throw new Error('useToast must be used within ToastProvider');
  return { toast: state.toast, notify: api.notify, dismissToast: api.dismissToast };
}

export function useToastApi() {
  const api = useContext(ToastApiContext);
  if (!api) throw new Error('useToastApi must be used within ToastProvider');
  return api;
}
