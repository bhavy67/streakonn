import { useSyncExternalStore } from 'react';

/*
 * One shared clock for the whole app. Ticks once a second, aligned to the
 * second boundary so every counter changes together, and stops while the
 * page is hidden. The counters derive from stored timestamps, so pausing
 * never loses time.
 */
let now = Date.now();
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

function schedule() {
  timer = setTimeout(() => {
    now = Date.now();
    emit();
    schedule();
  }, 1000 - (Date.now() % 1000) + 5);
}

function start() {
  if (timer !== undefined || document.hidden) return;
  now = Date.now();
  schedule();
}

function stop() {
  clearTimeout(timer);
  timer = undefined;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return stop();
    if (listeners.size) {
      start();
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stop();
  };
}

/** Current time in ms, re-rendering once a second while visible. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, () => now);
}
