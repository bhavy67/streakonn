import { useSyncExternalStore } from 'react';

interface Toast {
  id: number;
  title: string;
  body?: string;
  /** Milestones pulse the ON dot. */
  milestone?: boolean;
  action?: { label: string; onClick: () => void };
}

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function showToast(t: Omit<Toast, 'id'>, ms = 5000) {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { ...t, id }];
  emit();
  setTimeout(() => dismissToast(id), ms);
}

function useToasts() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => toasts);
}

export function Toasts() {
  const list = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          <button className="toast-main" onClick={() => dismissToast(t.id)}>
            <span className={`on-dot${t.milestone ? ' is-pulse' : ''}`} />
            <span>
              <span className="toast-title">{t.title}</span>
              {t.body && <span className="toast-body" style={{ display: 'block' }}>{t.body}</span>}
            </span>
          </button>
          {t.action && (
            <button className="toast-action" onClick={() => { dismissToast(t.id); t.action!.onClick(); }}>{t.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}
