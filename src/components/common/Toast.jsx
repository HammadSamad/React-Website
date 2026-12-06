import { AnimatePresence, motion } from 'framer-motion';
import { useToast } from '../../context/ToastContext.jsx';
import Icon from './Icon.jsx';

export default function Toast() {
  const { toast, dismissToast } = useToast();
  return (
    <div className="toast-wrap" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast ${toast.kind === 'warn' ? 'toast--warn' : ''} ${toast.kind === 'error' ? 'toast--error' : ''}`}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            role={toast.kind === 'error' ? 'alert' : 'status'}
          >
            <Icon
              name={toast.kind === 'error' ? 'ban' : toast.kind === 'warn' ? 'info' : 'circleCheck'}
              size={18}
              className="toast__icon"
            />
            <span>{toast.message}</span>
            <button className="toast__dismiss" onClick={dismissToast} aria-label="Dismiss notification">
              <Icon name="close" size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}