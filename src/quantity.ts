export const UNITS = ['', 'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'piece', 'bunch', 'clove', 'inch', 'pinch', 'packet'];

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

/** Reads "250", "1.5", "1/2", "1 1/2" and "1½". Returns null for anything else. */
export function parseQty(text: string): number | null {
  let t = text.trim().replace(',', '.');
  if (!t) return null;
  for (const [value, glyph] of FRACTIONS) t = t.replace(glyph, ` ${value}`);
  let total = 0;
  for (const part of t.trim().split(/\s+/)) {
    const fraction = /^(\d+)\/(\d+)$/.exec(part);
    const n = fraction ? Number(fraction[1]) / Number(fraction[2]) : /^\d*\.?\d+$|^\d+\.$/.test(part) ? Number(part) : NaN;
    if (!Number.isFinite(n)) return null;
    total += n;
  }
  return total > 0 ? total : null;
}

export function formatNumber(n: number): string {
  const whole = Math.floor(n + 0.01);
  const rest = n - whole;
  if (Math.abs(rest) < 0.02) return String(whole);
  const fraction = FRACTIONS.find(([value]) => Math.abs(rest - value) < 0.02);
  if (fraction) return `${whole || ''}${fraction[1]}`;
  return String(Number(n.toFixed(n < 10 ? 1 : 0)) || Number(n.toPrecision(1)));
}

const PLURAL: Record<string, string> = { cup: 'cups', piece: 'pieces', bunch: 'bunches', clove: 'cloves', inch: 'inches', pinch: 'pinches', packet: 'packets' };

export function formatQty(qty: number | null, unit: string): string {
  if (qty === null) return '';
  let n = qty;
  let u = unit;
  if ((u === 'g' || u === 'ml') && n >= 1000) {
    n /= 1000;
    u = u === 'g' ? 'kg' : 'l';
    return `${Number(n.toFixed(2))} ${u}`;
  }
  if (u === 'g' || u === 'ml') return `${n < 10 ? Number(n.toFixed(1)) : Math.round(n)} ${u}`;
  if (u === 'kg' || u === 'l') return `${Number(n.toFixed(2))} ${u}`;
  if (!u) return formatNumber(n);
  return `${formatNumber(n)} ${n > 1.01 ? (PLURAL[u] ?? u) : u}`;
}

/** Units that can be added together share a family; the amount is stored in the family's base unit. */
export function toFamily(qty: number, unit: string): [family: string, amount: number] {
  switch (unit) {
    case 'kg':
      return ['g', qty * 1000];
    case 'l':
      return ['ml', qty * 1000];
    case 'tbsp':
      return ['tsp', qty * 3];
    case '':
      return ['piece', qty];
    default:
      return [unit, qty];
  }
}

export function formatFamily(family: string, amount: number): string {
  if (family === 'tsp' && amount >= 3) return formatQty(amount / 3, 'tbsp');
  return formatQty(amount, family === 'piece' ? '' : family);
}
