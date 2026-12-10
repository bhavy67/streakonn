import { useCallback, useEffect, useState } from 'react';
import { syncStatusBar } from '../native/chrome';

export type ThemePref = 'system' | 'light' | 'dark';
const KEY = 'streakonn.theme';

/* Theme lives in localStorage (not IndexedDB) so index.html can apply it before first paint. */
export function readTheme(): ThemePref {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

function apply(pref: ThemePref) {
  const root = document.documentElement;
  if (pref === 'system') delete root.dataset.theme;
  else root.dataset.theme = pref;
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0D0D0C' : '#F7F7F4');
  void syncStatusBar(dark);
}

export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readTheme);

  useEffect(() => {
    apply(pref);
    if (pref !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  const set = useCallback((p: ThemePref) => {
    if (p === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, p);
    setPref(p);
  }, []);

  return [pref, set];
}
