import { useState, type ReactNode } from 'react';
import { Sheet } from './Sheet';

export function ConfirmSheet({ open, onClose, title, children, confirmLabel, danger, onConfirm }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} label={title}>
      <h2 className="sheet-title">{title}</h2>
      {children && <div className="sheet-text">{children}</div>}
      <div className="sheet-actions">
        <button className={`btn btn-block ${danger ? 'btn-danger' : 'btn-ink'}`} disabled={busy} onClick={run}>{confirmLabel}</button>
        <button className="btn btn-ghost btn-block" onClick={onClose}>Cancel</button>
      </div>
    </Sheet>
  );
}
