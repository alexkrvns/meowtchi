import { TRAITS, bondTier } from '../game/content';
import { moodOf, type Cat } from '../game/state';
import { t, type Key } from '../i18n';
import { catSvg, PALETTES } from './catSvg';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Builds a portrait card of the cat as an SVG string. */
export function cardSvg(cat: Cat, days: number): string {
  const p = PALETTES[cat.fur];
  const cat2 = catSvg(cat, moodOf(cat) === 'sleeping' ? 'sleeping' : 'happy')
    .replace('<svg ', '<svg x="60" y="120" width="480" height="560" ');
  const traits = cat.traits.map((id) => `${TRAITS[id].icon} ${t(`trait.${id}` as Key)}`).join('   ') || t('profile.noTraits');
  const font = `font-family="'Fredoka Variable', ui-rounded, system-ui, sans-serif"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4E6"/><stop offset="1" stop-color="#FFD9E4"/></linearGradient>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.5" fill="${p.base}" opacity=".35"/></pattern>
  </defs>
  <rect width="600" height="840" rx="40" fill="url(#bg)"/>
  <rect width="600" height="840" rx="40" fill="url(#dots)"/>
  <rect x="18" y="18" width="564" height="804" rx="28" fill="none" stroke="#4B3A36" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
  <text x="300" y="92" text-anchor="middle" font-size="58" font-weight="800" fill="#4B3A36" ${font}>${esc(cat.name)}</text>
  <ellipse cx="300" cy="640" rx="200" ry="26" fill="#000" opacity=".06"/>
  ${cat2}
  <text x="300" y="712" text-anchor="middle" font-size="26" font-weight="700" fill="#6B5552" ${font}>${esc(traits)}</text>
  <text x="300" y="756" text-anchor="middle" font-size="24" fill="#8C7470" ${font}>${esc(`${t('lvl', { level: cat.level })} · ${t(`bond.${bondTier(cat.bond)}` as Key)} · ${days === 1 ? t('profile.togetherOne') : t('profile.together', { days })}`)}</text>
  <text x="300" y="800" text-anchor="middle" font-size="20" font-weight="800" fill="#E07A5F" ${font}>Meowtchi 🐾</text>
</svg>`;
}

export async function cardBlob(cat: Cat, days: number): Promise<Blob> {
  const svg = cardSvg(cat, days);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1680;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadCard(cat: Cat, days: number): Promise<void> {
  const blob = await cardBlob(cat, days);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${cat.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'cat'}-meowtchi.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const canShareFiles = (): boolean =>
  typeof navigator.canShare === 'function' &&
  navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] });

export async function shareCard(cat: Cat, days: number): Promise<void> {
  const blob = await cardBlob(cat, days);
  const file = new File([blob], `${cat.name}-meowtchi.png`, { type: 'image/png' });
  await navigator.share({ files: [file], title: `${cat.name} · Meowtchi` });
}
