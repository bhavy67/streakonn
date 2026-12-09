import { useSyncExternalStore } from 'react';
import { readLock } from './pin';

/* Locked at start when a PIN is set; locks again after the app has been in the background for the chosen time. */
let locked = readLock() !== null;
let hiddenAt: number | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function unlock() {
  locked = false;
  emit();
}

export function lockNow() {
  if (!readLock()) return;
  locked = true;
  emit();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    const lock = readLock();
    if (lock && hiddenAt !== null && Date.now() - hiddenAt >= lock.after) lockNow();
    hiddenAt = null;
  });
}

export function useLocked(): boolean {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => locked);
}
