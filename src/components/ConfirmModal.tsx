import { Loader2 } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Eliminar definitivamente',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-card">
        <h3 id="confirm-modal-title" style={{ margin: 0, color: 'var(--color-navy)' }}>
          {title}
        </h3>
        <p style={{ margin: '10px 0 0', color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>{description}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={onConfirm} disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} className="spin" aria-hidden="true" />
                <span>Eliminando...</span>
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
