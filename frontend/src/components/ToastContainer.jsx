import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export default function ToastContainer() {
  const { toasts, removeToast } = useStore()
  if (!toasts.length) return null
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.type === 'error' ? (
            <AlertCircle size={18} color="#fb7185" />
          ) : t.type === 'info' ? (
            <Info size={18} color="#fbbf24" />
          ) : (
            <CheckCircle2 size={18} color="#34d399" />
          )}
          <span style={{ flex: 1 }}>{t.message}</span>
          <button
            onClick={() => removeToast(t.id)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', padding: 2 }}
            aria-label="Close notification"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  )
}
