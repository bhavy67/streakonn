import { format } from '../domain/format-date';
import { loadImage } from './svg';

/*
 * Draws a milestone card (1080×1350, 4:5) on a canvas, entirely on the
 * device. Only loaded when the share sheet opens.
 */
export interface CardInput {
  days: number;
  /** Shown only if the user chose to. */
  name?: string;
  since: Date;
  theme: 'light' | 'dark';
  /** The pet as an SVG data URL (see svg.ts). Drawn top right. */
  pet?: string;
}

const W = 1080;
const H = 1350;
const P = 96;

const palette = {
  dark: { bg: '#0D0D0C', ink: '#F2F2EE', ink3: '#76766F', border: '#2C2C29', dot: '#C6F135' },
  light: { bg: '#F7F7F4', ink: '#111110', ink3: '#8A8A83', border: '#E2E2DC', dot: '#5A8F00' },
};

const SANS = '"Geist Variable", system-ui, sans-serif';
const MONO = '"Geist Mono Variable", ui-monospace, monospace';

async function fontsReady() {
  await Promise.all([document.fonts.load(`600 100px ${SANS}`), document.fonts.load(`500 100px ${MONO}`)]).catch(() => undefined);
}

function spacing(ctx: CanvasRenderingContext2D, em: number, size: number) {
  // letterSpacing is missing in older browsers; the card still reads fine without it.
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${em * size}px`;
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: { font: string; size: number; weight: number; color: string; track?: number; align?: CanvasTextAlign }) {
  ctx.font = `${o.weight} ${o.size}px ${o.font}`;
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'left';
  spacing(ctx, o.track ?? 0, o.size);
  ctx.fillText(s, x, y);
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export async function renderCard(input: CardInput): Promise<Blob> {
  await fontsReady();
  const c = palette[input.theme];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);

  // Wordmark
  text(ctx, 'streakonn', P, P + 44, { font: SANS, size: 48, weight: 600, color: c.ink, track: -0.02 });
  const wm = ctx.measureText('streakonn').width;
  dot(ctx, P + wm + 26, P + 28, 9, c.dot);

  if (input.pet) {
    const img = await loadImage(input.pet).catch(() => null);
    if (img) ctx.drawImage(img, W - P - 300, 96, 300, 300);
  }

  // The number, as large as fits
  const n = String(input.days);
  let size = 470;
  for (; size > 120; size -= 10) {
    ctx.font = `500 ${size}px ${MONO}`;
    spacing(ctx, -0.05, size);
    if (ctx.measureText(n).width <= W - 2 * P) break;
  }
  text(ctx, n, P - size * 0.04, 770, { font: MONO, size, weight: 500, color: c.ink, track: -0.05 });
  text(ctx, input.days === 1 ? 'day.' : 'days.', P, 900, { font: SANS, size: 116, weight: 600, color: c.ink, track: -0.045 });
  text(ctx, 'Still on.', P, 1022, { font: SANS, size: 116, weight: 600, color: c.ink3, track: -0.045 });

  // Footer
  ctx.fillStyle = c.border;
  ctx.fillRect(P, 1124, W - 2 * P, 2);
  const since = `SINCE ${format(input.since, 'd MMM yyyy').toUpperCase()}`;
  const foot = { font: MONO, size: 28, weight: 500, color: c.ink3, track: 0.06 };
  if (input.name) {
    text(ctx, input.name, P, 1206, { font: SANS, size: 46, weight: 600, color: c.ink, track: -0.02 });
    text(ctx, since, P, 1256, foot);
  } else {
    text(ctx, since, P, 1232, foot);
  }
  text(ctx, 'streakonn.vercel.app', W - P, input.name ? 1256 : 1232, { ...foot, track: 0, align: 'right' });

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the card'))), 'image/png'));
}

export function cardFileName(days: number) {
  return `streakonn-${days}-days.png`;
}
