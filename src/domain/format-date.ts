const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The few date patterns the app uses, in English. Same tokens and output as date-fns `format`
 * (yyyy, MMMM, MMM, MM, dd, d, HH, h, mm, a, and 'quoted' text), without its formatter table and
 * locale, which were about 10 KB of the first download.
 */
export function format(date: Date, pattern: string): string {
  return pattern.replace(/'([^']*)'|yyyy|MMMM|MMM|MM|dd|d|HH|h|mm|a/g, (token, quoted: string | undefined) => {
    if (quoted !== undefined) return quoted;
    switch (token) {
      case 'yyyy': return String(date.getFullYear()).padStart(4, '0');
      case 'MMMM': return MONTHS[date.getMonth()]!;
      case 'MMM': return MONTHS[date.getMonth()]!.slice(0, 3);
      case 'MM': return pad(date.getMonth() + 1);
      case 'dd': return pad(date.getDate());
      case 'd': return String(date.getDate());
      case 'HH': return pad(date.getHours());
      case 'h': return String(date.getHours() % 12 || 12);
      case 'mm': return pad(date.getMinutes());
      case 'a': return date.getHours() < 12 ? 'AM' : 'PM';
      default: return token;
    }
  });
}
