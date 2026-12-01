/** Pure helpers for the window: sky colors by time of day and the season. */

type RGB = [number, number, number];

const hex = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, t: number): string => {
  const x = hex(a);
  const y = hex(b);
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB);
};

/** [hour, top color, bottom color, night amount 0..1] */
const STOPS: [number, string, string, number][] = [
  [0, '#0B1026', '#252A5C', 1],
  [5, '#1D2155', '#5B4B8A', 0.85],
  [6.5, '#F59E8B', '#FFD6A5', 0.3],
  [8, '#7CC8F8', '#CDEBFF', 0],
  [16.5, '#6BB9F0', '#BFE3FF', 0],
  [18.5, '#FF8A65', '#FFC371', 0.25],
  [20, '#4A3C8C', '#C06C84', 0.6],
  [21.5, '#141A40', '#2E2F6E', 0.95],
  [24, '#0B1026', '#252A5C', 1],
];

export interface Sky {
  top: string;
  bottom: string;
  night: number;
  /** 0..1 position across the window for the sun (day) or moon (night). */
  sun: { x: number; y: number; visible: boolean };
  moon: { x: number; y: number; visible: boolean };
}

export function skyAt(date: Date): Sky {
  const hour = date.getHours() + date.getMinutes() / 60;
  let i = 0;
  while (i < STOPS.length - 2 && hour >= STOPS[i + 1][0]) i++;
  const [h0, t0, b0, n0] = STOPS[i];
  const [h1, t1, b1, n1] = STOPS[i + 1];
  const k = (hour - h0) / (h1 - h0);
  const arc = (from: number, to: number): { x: number; y: number; visible: boolean } => {
    let p = (hour - from) / (to - from);
    if (to < from) p = ((hour - from + 24) % 24) / (to - from + 24);
    return { x: p, y: 1 - Math.sin(Math.PI * Math.min(1, Math.max(0, p))), visible: p >= 0 && p <= 1 };
  };
  return {
    top: mix(t0, t1, k),
    bottom: mix(b0, b1, k),
    night: n0 + (n1 - n0) * k,
    sun: arc(6, 19.5),
    moon: arc(19, 6.5),
  };
}

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export const seasonOf = (date: Date): Season => {
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
};
