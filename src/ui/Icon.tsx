const paths = {
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M15 5l-7 7 7 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  chevron: 'M9 5l7 7-7 7',
  leaf: 'M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7',
  chart: 'M5 19V11M12 19V5M19 19v-6',
  share: 'M12 4v11M7.5 8.5L12 4l4.5 4.5M5 13v5a2 2 0 002 2h10a2 2 0 002-2v-5',
  lock: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z',
  backspace: 'M9 6h10a1 1 0 011 1v10a1 1 0 01-1 1H9l-5-6zM12 10l4 4M16 10l-4 4',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, stroke = 1.8 }: { name: IconName; size?: number; stroke?: number }) {
  const s = name === 'more' ? 3 : stroke;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={s} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
