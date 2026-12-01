import type { ItemId, Slot } from '../game/content';
import type { EyeColor, Fur, Mood } from '../game/state';

export interface CatLook {
  fur: Fur;
  eyes: EyeColor;
  outfit: Record<Slot, ItemId | null>;
}

/** A mood, or a short-lived reaction shown for a moment. */
export type Face = Mood | 'purr' | 'hiss' | 'eat';

interface Palette {
  base: string;
  dark: string;
  belly: string;
  ear: string;
  line: string;
  pattern: 'stripes' | 'calico' | 'points' | 'tuxedo' | 'none';
  /** Optional colors for patches/points. */
  a?: string;
  b?: string;
}

export const PALETTES: Record<Fur, Palette> = {
  ginger: { base: '#F4A259', dark: '#D8782A', belly: '#FCE6CC', ear: '#F7B0A2', line: '#5A3622', pattern: 'stripes' },
  gray: { base: '#A9AFBC', dark: '#6F7686', belly: '#E8EAF0', ear: '#F2B4B8', line: '#3A3E4A', pattern: 'stripes' },
  black: { base: '#33313F', dark: '#22212C', belly: '#4A4858', ear: '#8C5A6E', line: '#121118', pattern: 'none' },
  white: { base: '#FBF8F3', dark: '#E8E1D6', belly: '#FFFFFF', ear: '#F9B9C4', line: '#6B5B57', pattern: 'none' },
  calico: { base: '#FBF4E9', dark: '#E3D4BF', belly: '#FFFFFF', ear: '#F7B5B0', line: '#5B4636', pattern: 'calico', a: '#F2A04F', b: '#3B3740' },
  siamese: { base: '#F4E8D6', dark: '#E2CDB0', belly: '#FBF4EA', ear: '#5B4537', line: '#4A3628', pattern: 'points', a: '#5B4537' },
  tuxedo: { base: '#2F2D3A', dark: '#1F1E27', belly: '#F8F7F4', ear: '#8C5A6E', line: '#121118', pattern: 'tuxedo', a: '#F8F7F4' },
  cream: { base: '#F5DDB8', dark: '#E5BF88', belly: '#FFF5E6', ear: '#F6B7A8', line: '#6B4B33', pattern: 'stripes' },
};

export const EYE_HEX: Record<Exclude<EyeColor, 'odd'>, string> = {
  green: '#7BC86C',
  blue: '#63B3ED',
  amber: '#F4B63F',
};

const eyePair = (eyes: EyeColor): [string, string] =>
  eyes === 'odd' ? [EYE_HEX.blue, EYE_HEX.amber] : [EYE_HEX[eyes], EYE_HEX[eyes]];

export const furSwatch = (fur: Fur): string => {
  const p = PALETTES[fur];
  if (p.pattern === 'calico') return `conic-gradient(${p.base} 0 33%, ${p.a} 0 66%, ${p.b} 0)`;
  if (p.pattern === 'points') return `radial-gradient(circle at 50% 60%, ${p.a} 0 30%, ${p.base} 32%)`;
  if (p.pattern === 'tuxedo') return `linear-gradient(180deg, ${p.base} 55%, ${p.a} 55%)`;
  if (p.pattern === 'stripes') return `repeating-linear-gradient(135deg, ${p.base} 0 6px, ${p.dark} 6px 9px)`;
  return p.base;
};
export const eyeSwatch = (eyes: EyeColor): string => {
  const [l, r] = eyePair(eyes);
  return l === r ? l : `linear-gradient(90deg, ${l} 50%, ${r} 50%)`;
};

let uid = 0;

const HEAD = { cx: 100, cy: 84, rx: 60, ry: 50 };
const EYES = { l: 76, r: 124, y: 86, rx: 13, ry: 15 };
const BODY = 'M56,205 C44,168 58,124 100,122 C142,124 156,168 144,205 Q100,215 56,205 Z';
const EAR = 'M44,74 Q44,34 52,10 Q58,2 66,8 Q82,22 96,40 Z';
const EAR_IN = 'M55,60 Q56,36 60,20 Q72,30 84,42 Z';
const TAIL = 'M138,198 C178,204 190,166 174,134 C168,122 176,108 186,118';
const MIRROR = 'translate(200,0) scale(-1,1)';
const HEART = 'M0,-3 C-5,-10 -14,-4 0,7 C14,-4 5,-10 0,-3 Z';
const SPARK = 'M0,-8 Q1,-1 8,0 Q1,1 0,8 Q-1,1 -8,0 Q-1,-1 0,-8 Z';

interface EyeShape {
  lid: number;
  angle: number;
  pupil: [number, number];
  closed?: 'down' | 'up';
}

function eyeShape(face: Face): EyeShape {
  const base: EyeShape = { lid: 0.12, angle: 0, pupil: [5.5, 10] };
  switch (face) {
    case 'sleeping':
      return { ...base, closed: 'down' };
    case 'loving':
    case 'purr':
    case 'eat':
      return { ...base, closed: 'up' };
    case 'excited':
      return { lid: 0, angle: 0, pupil: [8, 11] };
    case 'happy':
      return { ...base, lid: 0.08, pupil: [6.5, 10.5] };
    case 'hungry':
      return { lid: 0.05, angle: 0, pupil: [7.5, 11] };
    case 'bored':
      return { ...base, lid: 0.48 };
    case 'tired':
      return { ...base, lid: 0.58, angle: -10 };
    case 'sad':
      return { ...base, lid: 0.3, angle: -16, pupil: [6.5, 10] };
    case 'grumpy':
      return { ...base, lid: 0.42, angle: 20, pupil: [3.5, 9] };
    case 'hiss':
      return { lid: 0.3, angle: 22, pupil: [2.2, 10] };
    case 'dirty':
      return { ...base, lid: 0.25, angle: -6 };
    default:
      return base;
  }
}

function eye(id: string, cx: number, iris: string, shape: EyeShape, lidColor: string, line: string, side: 1 | -1): string {
  const { y, rx, ry } = EYES;
  if (shape.closed) {
    const d =
      shape.closed === 'down'
        ? `M${cx - 12},${y} Q${cx},${y + 9} ${cx + 12},${y}`
        : `M${cx - 12},${y + 3} Q${cx},${y - 10} ${cx + 12},${y + 3}`;
    return `<path d="${d}" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  const [pw, ph] = shape.pupil;
  const lidY = y - ry - 36 + shape.lid * 2 * ry;
  return `
    <clipPath id="${id}"><ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath>
    <g clip-path="url(#${id})">
      <ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="${iris}"/>
      <ellipse cx="${cx}" cy="${y + 4}" rx="${rx}" ry="${ry * 0.6}" fill="#000" opacity=".12"/>
      <g class="pupil">
        <ellipse cx="${cx}" cy="${y}" rx="${pw}" ry="${ph}" fill="#1B1420"/>
        <circle cx="${cx + 3.5}" cy="${y - 5}" r="3.2" fill="#fff"/>
        <circle cx="${cx - 3}" cy="${y + 4}" r="1.4" fill="#fff" opacity=".8"/>
      </g>
      <g transform="rotate(${shape.angle * side} ${cx} ${y})">
        <rect class="lid" x="${cx - 20}" y="${lidY}" width="40" height="36" fill="${lidColor}" stroke="${line}" stroke-width="2.6"/>
      </g>
    </g>
    <ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${line}" stroke-width="2.6"/>`;
}

function mouth(face: Face, line: string): string {
  const stroke = `fill="none" stroke="${line}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
  const open = (h: number): string =>
    `<path d="M89,110 Q100,${110 + h} 111,110 Z" fill="#7A2E3B" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/>
     <ellipse cx="100" cy="${110 + h * 0.62}" rx="6" ry="${h * 0.22}" fill="#F27B92"/>`;
  switch (face) {
    case 'excited':
    case 'hungry':
      return open(face === 'excited' ? 16 : 12);
    case 'eat':
      return open(8);
    case 'hiss':
      return `${open(15)}<path d="M92,110 L94.5,116 L97,110 Z M103,110 L105.5,116 L108,110 Z" fill="#fff"/>`;
    case 'sad':
    case 'grumpy':
      return `<path d="M90,117 Q100,109 110,117" ${stroke}/>`;
    case 'bored':
    case 'dirty':
      return `<path d="M93,113 L107,113" ${stroke}/>`;
    case 'tired':
      return `<ellipse cx="100" cy="114" rx="4" ry="5" fill="#7A2E3B" stroke="${line}" stroke-width="2"/>`;
    case 'sleeping':
      return `<path d="M95,111 Q100,114 105,111" ${stroke}/>`;
    default:
      return `<path d="M88,109 Q94,116 100,109 Q106,116 112,109" ${stroke}/>`;
  }
}

function patternHead(p: Palette): string {
  switch (p.pattern) {
    case 'stripes':
      return `<g stroke="${p.dark}" stroke-width="4.5" stroke-linecap="round" fill="none">
        <path d="M91,38 Q93,48 91,58"/><path d="M100,36 L100,56"/><path d="M109,38 Q107,48 109,58"/>
        <path d="M40,80 L56,83"/><path d="M41,92 L54,92"/>
        <path d="M160,80 L144,83"/><path d="M159,92 L146,92"/></g>`;
    case 'calico':
      return `<ellipse cx="56" cy="52" rx="34" ry="28" fill="${p.a}"/><ellipse cx="150" cy="60" rx="24" ry="22" fill="${p.b}"/>`;
    case 'points':
      return `<ellipse cx="100" cy="102" rx="38" ry="32" fill="url(#mask-${'$ID'})"/>`;
    case 'tuxedo':
      return `<path d="M100,52 Q92,80 78,100 Q100,128 122,100 Q108,80 100,52 Z" fill="${p.a}"/>`;
    default:
      return '';
  }
}

function patternBody(p: Palette): string {
  switch (p.pattern) {
    case 'stripes':
      return `<g stroke="${p.dark}" stroke-width="5" stroke-linecap="round" fill="none">
        <path d="M54,150 Q66,150 72,160"/><path d="M52,172 Q64,170 70,180"/>
        <path d="M146,150 Q134,150 128,160"/><path d="M148,172 Q136,170 130,180"/></g>`;
    case 'calico':
      return `<ellipse cx="66" cy="150" rx="24" ry="20" fill="${p.a}"/><ellipse cx="140" cy="182" rx="20" ry="18" fill="${p.b}"/>`;
    default:
      return '';
  }
}

function accessory(id: ItemId | null, line: string): string {
  const s = `stroke="${line}" stroke-width="2.4" stroke-linejoin="round"`;
  switch (id) {
    case 'bow':
      return `<g class="acc"><path d="M140,40 L120,26 L122,54 Z M140,40 L160,26 L158,54 Z" fill="#FF6FA5" ${s}/>
        <circle cx="140" cy="40" r="6.5" fill="#FF4F8F" ${s}/></g>`;
    case 'flower': {
      const petals = [0, 72, 144, 216, 288]
        .map((a) => `<ellipse cx="62" cy="34" rx="7" ry="11" transform="rotate(${a} 62 46)" fill="#FFC2D1" ${s}/>`)
        .join('');
      return `<g class="acc">${petals}<circle cx="62" cy="46" r="5" fill="#FFD166" ${s}/></g>`;
    }
    case 'beanie':
      return `<g class="acc"><path d="M44,62 Q46,4 100,2 Q154,4 156,62 Q100,46 44,62 Z" fill="#6C9BD2" ${s}/>
        <path d="M70,14 L66,52 M86,6 L84,48 M100,4 L100,46 M114,6 L116,48 M130,14 L134,52" stroke="#5584BC" stroke-width="3" fill="none"/>
        <path d="M42,64 Q100,40 158,64 L156,52 Q100,30 44,52 Z" fill="#F4F1EA" ${s}/>
        <circle cx="100" cy="-4" r="11" fill="#F4F1EA" ${s}/></g>`;
    case 'party':
      return `<g class="acc" transform="rotate(-14 100 40)"><path d="M100,-26 L78,40 L122,40 Z" fill="#9B5DE5" ${s}/>
        <path d="M94,-8 L106,-8 M88,10 L112,10 M83,26 L117,26" stroke="#FEE440" stroke-width="5" stroke-linecap="round"/>
        <circle cx="100" cy="-28" r="7" fill="#F15BB5" ${s}/></g>`;
    case 'wizard':
      return `<g class="acc"><path d="M104,-30 Q110,12 140,44 L60,44 Q90,12 104,-30 Z" fill="#5B43B8" ${s}/>
        <ellipse cx="100" cy="44" rx="50" ry="9" fill="#4A34A0" ${s}/>
        <path d="${SPARK}" transform="translate(96 8) scale(.9)" fill="#FFD166"/>
        <path d="${SPARK}" transform="translate(114 28) scale(.6)" fill="#FFD166"/>
        <circle cx="88" cy="30" r="2.5" fill="#FFD166"/></g>`;
    case 'crown':
      return `<g class="acc"><path d="M70,42 L68,12 L85,28 L100,6 L115,28 L132,12 L130,42 Z" fill="#F6C343" ${s}/>
        <circle cx="100" cy="30" r="4.5" fill="#E63946"/><circle cx="82" cy="34" r="3.5" fill="#4CC9F0"/><circle cx="118" cy="34" r="3.5" fill="#4CC9F0"/>
        <path d="M74,38 L126,38" stroke="#E0A92A" stroke-width="2"/></g>`;
    case 'round':
      return `<g class="acc" fill="rgba(255,255,255,.18)" stroke="#2B2B33" stroke-width="3">
        <circle cx="${EYES.l}" cy="${EYES.y}" r="19"/><circle cx="${EYES.r}" cy="${EYES.y}" r="19"/>
        <path d="M95,84 Q100,79 105,84" fill="none"/></g>`;
    case 'glasses':
      return `<g class="acc"><path d="M52,74 L98,74 L96,94 Q76,104 58,94 Z M102,74 L148,74 L142,94 Q124,104 104,94 Z" fill="#1E1E28" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M98,77 L102,77" stroke="#111" stroke-width="4"/>
        <path d="M60,80 L72,80 M110,80 L122,80" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/></g>`;
    case 'monocle':
      return `<g class="acc"><circle cx="${EYES.r}" cy="${EYES.y}" r="19" fill="rgba(255,255,255,.2)" stroke="#D4A017" stroke-width="3.5"/>
        <path d="M140,100 Q150,124 140,146" fill="none" stroke="#D4A017" stroke-width="2" stroke-dasharray="3 3"/></g>`;
    case 'bell':
      return `<g class="acc"><path d="M64,124 Q100,142 136,124 L138,133 Q100,153 62,133 Z" fill="#E63946" ${s}/>
        <circle cx="100" cy="148" r="9" fill="#F6C343" ${s}/><path d="M95,150 L105,150 M100,150 L100,156" stroke="${line}" stroke-width="2"/></g>`;
    case 'bandana':
      return `<g class="acc"><path d="M62,124 Q100,142 138,124 L100,170 Z" fill="#E4572E" ${s}/>
        <circle cx="88" cy="138" r="2.4" fill="#fff"/><circle cx="110" cy="140" r="2.4" fill="#fff"/><circle cx="100" cy="154" r="2.4" fill="#fff"/></g>`;
    case 'bowtie':
      return `<g class="acc"><path d="M100,139 L80,128 L80,150 Z M100,139 L120,128 L120,150 Z" fill="#2B2D42" ${s}/>
        <circle cx="100" cy="139" r="5" fill="#EF233C" ${s}/></g>`;
    default:
      return '';
  }
}

function extras(face: Face, dirt: number): string {
  let out = '';
  if (dirt > 0) {
    out += `<g class="dirt" opacity="${Math.min(1, dirt).toFixed(2)}" fill="#8B6B4A">
      <ellipse cx="70" cy="176" rx="9" ry="6"/><ellipse cx="128" cy="160" rx="7" ry="5"/>
      <ellipse cx="62" cy="60" rx="6" ry="4"/><ellipse cx="136" cy="112" rx="5" ry="3.5"/><circle cx="84" cy="194" r="3.5"/></g>`;
    if (dirt > 0.6)
      out += `<g class="stink" fill="none" stroke="#8DB36B" stroke-width="3" stroke-linecap="round" opacity=".8">
        <path d="M160,40 q6,-8 0,-16 q-6,-8 0,-16"/><path d="M174,52 q6,-8 0,-16 q-6,-8 0,-16"/></g>`;
  }
  switch (face) {
    case 'sleeping':
      out += `<g class="zzz" fill="#7B8CDE" font-weight="800" font-family="ui-rounded, system-ui, sans-serif">
        <text x="150" y="30" font-size="16">z</text><text x="162" y="12" font-size="20">z</text><text x="176" y="-8" font-size="26">Z</text></g>`;
      break;
    case 'sad':
      out += `<path class="tear" d="M64,104 Q60,112 64,116 Q68,112 64,104 Z" fill="#7CC6FE"/>`;
      break;
    case 'hungry':
      out += `<path class="drool" d="M106,120 Q103,128 106,132 Q109,128 106,120 Z" fill="#BDE0FE"/>`;
      break;
    case 'grumpy':
    case 'hiss':
      out += `<g transform="translate(156 34)"><g class="anger" stroke="#E63946" stroke-width="3.5" stroke-linecap="round" fill="none">
        <path d="M-8,-3 Q-3,-3 -3,-8"/><path d="M3,-8 Q3,-3 8,-3"/><path d="M8,3 Q3,3 3,8"/><path d="M-3,8 Q-3,3 -8,3"/></g></g>`;
      break;
    case 'loving':
    case 'purr':
      out += `<g class="hearts" fill="#FF5C8A"><g transform="translate(160 40) scale(1.1)"><path d="${HEART}"/></g><g transform="translate(40 34) scale(.8)"><path d="${HEART}"/></g></g>`;
      break;
    case 'excited':
      out += `<g class="sparks" fill="#FFD166"><g transform="translate(30 40)"><path d="${SPARK}"/></g><g transform="translate(172 60) scale(.8)"><path d="${SPARK}"/></g><g transform="translate(160 14) scale(.6)"><path d="${SPARK}"/></g></g>`;
      break;
  }
  return out;
}

export interface CatSvgOptions {
  /** 0..1, how dirty the fur looks. */
  dirt?: number;
  className?: string;
}

export function catSvg(look: CatLook, face: Face, opts: CatSvgOptions = {}): string {
  const id = `cat${++uid}`;
  const p = PALETTES[look.fur];
  const [irisL, irisR] = eyePair(look.eyes);
  const shape = eyeShape(face);
  const points = p.pattern === 'points';
  const lid = points ? '#8A6E58' : p.base;
  const earL = p.pattern === 'calico' ? p.a! : points ? p.a! : p.base;
  const earR = p.pattern === 'calico' ? p.b! : points ? p.a! : p.base;
  const tailColor = points ? p.a! : p.pattern === 'calico' ? p.b! : p.base;
  const pawColor = points ? p.a! : p.pattern === 'tuxedo' ? p.a! : p.base;
  const line = p.line;
  const stroke = `stroke="${line}" stroke-width="3" stroke-linejoin="round"`;
  const stripesTail = p.pattern === 'stripes';
  const blush = face === 'loving' || face === 'purr' || face === 'happy' || face === 'excited' || face === 'eat' ? 0.55 : 0.22;

  return `<svg class="cat ${opts.className ?? ''}" data-face="${face}" viewBox="0 -30 200 250" xmlns="http://www.w3.org/2000/svg" role="img">
  <defs>
    <clipPath id="${id}-head"><ellipse cx="${HEAD.cx}" cy="${HEAD.cy}" rx="${HEAD.rx}" ry="${HEAD.ry}"/></clipPath>
    <clipPath id="${id}-body"><path d="${BODY}"/></clipPath>
    <radialGradient id="mask-${id}"><stop offset="0" stop-color="${p.a ?? p.dark}"/><stop offset=".55" stop-color="${p.a ?? p.dark}" stop-opacity=".85"/><stop offset="1" stop-color="${p.a ?? p.dark}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-shade" cx=".35" cy=".3" r=".9"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></radialGradient>
  </defs>
  <ellipse class="shadow" cx="100" cy="212" rx="62" ry="8" fill="#000" opacity=".13"/>
  <g class="tail">
    <path d="${TAIL}" fill="none" stroke="${line}" stroke-width="23" stroke-linecap="round"/>
    <path d="${TAIL}" fill="none" stroke="${tailColor}" stroke-width="17" stroke-linecap="round"/>
    ${stripesTail ? `<path d="${TAIL}" fill="none" stroke="${p.dark}" stroke-width="17" stroke-dasharray="5 11"/>` : ''}
  </g>
  <g class="body">
    <path d="${BODY}" fill="${p.base}" ${stroke}/>
    <g clip-path="url(#${id}-body)">
      ${patternBody(p)}
      <ellipse cx="100" cy="176" rx="${p.pattern === 'tuxedo' ? 34 : 27}" ry="34" fill="${p.belly}"/>
      <path d="${BODY}" fill="url(#${id}-shade)"/>
    </g>
    <path d="${BODY}" fill="none" ${stroke}/>
    <g class="paws">
      <ellipse cx="79" cy="206" rx="16" ry="10" fill="${pawColor}" ${stroke}/>
      <ellipse cx="121" cy="206" rx="16" ry="10" fill="${pawColor}" ${stroke}/>
      <path d="M74,204 L74,210 M84,204 L84,210 M116,204 L116,210 M126,204 L126,210" stroke="${line}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
    </g>
  </g>
  <g class="neck">${accessory(look.outfit.neck, line)}</g>
  <g class="head">
    <g class="ear ear-l"><path d="${EAR}" fill="${earL}" ${stroke}/><path d="${EAR_IN}" fill="${p.ear}"/></g>
    <g transform="${MIRROR}"><g class="ear ear-r"><path d="${EAR}" fill="${earR}" ${stroke}/><path d="${EAR_IN}" fill="${p.ear}"/></g></g>
    <ellipse cx="${HEAD.cx}" cy="${HEAD.cy}" rx="${HEAD.rx}" ry="${HEAD.ry}" fill="${p.base}"/>
    <g clip-path="url(#${id}-head)">
      ${patternHead(p).replace('$ID', id)}
      <ellipse cx="100" cy="108" rx="${p.pattern === 'tuxedo' ? 0 : 26}" ry="17" fill="${p.belly}" opacity="${points ? 0 : 0.85}"/>
      <ellipse cx="${HEAD.cx}" cy="${HEAD.cy}" rx="${HEAD.rx}" ry="${HEAD.ry}" fill="url(#${id}-shade)"/>
    </g>
    <ellipse cx="${HEAD.cx}" cy="${HEAD.cy}" rx="${HEAD.rx}" ry="${HEAD.ry}" fill="none" ${stroke}/>
    <g class="face">
      <ellipse class="blush" cx="60" cy="106" rx="10" ry="6" fill="#FF7A9C" opacity="${blush}"/>
      <ellipse class="blush" cx="140" cy="106" rx="10" ry="6" fill="#FF7A9C" opacity="${blush}"/>
      ${eye(`${id}-el`, EYES.l, irisL, shape, lid, line, 1)}
      ${eye(`${id}-er`, EYES.r, irisR, shape, lid, line, -1)}
      <path d="M94,101 L106,101 L100,107.5 Z" fill="#F28B9B" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>
      ${mouth(face, line)}
      <g class="whiskers" stroke="${line}" stroke-width="1.6" stroke-linecap="round" opacity=".55">
        <path d="M62,102 L28,96 M62,108 L26,110 M138,102 L172,96 M138,108 L174,110"/>
      </g>
    </g>
    ${accessory(look.outfit.face, line)}
    ${accessory(look.outfit.head, line)}
  </g>
  <g class="extras">${extras(face, opts.dirt ?? 0)}</g>
</svg>`;
}
