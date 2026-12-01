import type { ItemId } from '../game/content';
import { h, reducedMotion } from './dom';
import { seasonOf, skyAt, type Season } from './sky';

const LINE = '#4B3A36';
const s = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

/** Furniture and props. Each piece is an SVG positioned by CSS (.prop-<id>). */
export const FURNITURE_SVG: Partial<Record<ItemId, string>> = {
  rug: `<svg viewBox="0 0 300 70" preserveAspectRatio="none"><ellipse cx="150" cy="35" rx="146" ry="31" fill="#F28F6B" ${s}/>
    <ellipse cx="150" cy="35" rx="116" ry="22" fill="none" stroke="#FFD3B6" stroke-width="5" stroke-dasharray="2 10"/>
    <ellipse cx="150" cy="35" rx="70" ry="12" fill="#F6B191"/></svg>`,
  plant: `<svg viewBox="0 0 110 160"><path d="M55,96 C18,86 4,46 18,18 C38,36 50,62 55,96 Z" fill="#5DB37A" ${s}/>
    <path d="M38,44 L50,62 M26,40 L42,66" stroke="#3E8F5A" stroke-width="2.5"/>
    <path d="M55,96 C92,82 106,46 92,12 C72,34 60,62 55,96 Z" fill="#4A9E68" ${s}/>
    <path d="M55,96 C48,62 50,30 58,4 C68,34 64,66 55,96 Z" fill="#7BD196" ${s}/>
    <path d="M28,94 L82,94 L74,154 L36,154 Z" fill="#E9C46A" ${s}/><path d="M24,90 L86,90 L86,104 L24,104 Z" fill="#F4D58D" ${s}/></svg>`,
  bed: `<svg viewBox="0 0 180 90"><path d="M8,52 Q8,18 40,16 L140,16 Q172,18 172,52 L172,70 Q172,84 156,84 L24,84 Q8,84 8,70 Z" fill="#8E7DBE" ${s}/>
    <ellipse cx="90" cy="54" rx="68" ry="20" fill="#F1E3F3" ${s}/>
    <path d="M40,46 Q60,36 80,46" fill="none" stroke="#D7BFE0" stroke-width="3"/></svg>`,
  lamp: `<svg viewBox="0 0 90 260"><path d="M14,70 L30,8 L60,8 L76,70 Z" fill="#FFD27F" ${s}/>
    <path d="M45,70 L45,240" stroke="${LINE}" stroke-width="5"/><ellipse cx="45" cy="246" rx="28" ry="8" fill="#6D597A" ${s}/></svg>`,
  tree: `<svg viewBox="0 0 140 280"><rect x="56" y="40" width="22" height="226" rx="6" fill="#D9B48F" ${s}/>
    <path d="M60,80 L74,84 M60,120 L74,124 M60,160 L74,164 M60,200 L74,204" stroke="#B88B5E" stroke-width="3"/>
    <rect x="10" y="20" width="110" height="26" rx="12" fill="#B5838D" ${s}/>
    <rect x="70" y="140" width="64" height="20" rx="10" fill="#B5838D" ${s}/>
    <rect x="16" y="258" width="104" height="18" rx="8" fill="#B5838D" ${s}/>
    <path d="M100,46 Q104,70 98,84" fill="none" stroke="#FF6B9A" stroke-width="3"/><circle cx="98" cy="88" r="7" fill="#FF6B9A" ${s}/></svg>`,
  fishbowl: `<svg viewBox="0 0 120 120"><path d="M30,24 Q4,50 18,86 Q34,114 60,114 Q86,114 102,86 Q116,50 90,24 Z" fill="#BDE6FF" fill-opacity=".8" ${s}/>
    <path d="M18,70 Q60,62 102,70 Q96,108 60,110 Q24,108 18,70 Z" fill="#7CC6FE" opacity=".6"/>
    <g class="fish"><path d="M50,80 Q62,70 74,80 Q62,90 50,80 Z M74,80 L84,72 L84,88 Z" fill="#FF9F1C" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/></g>
    <circle cx="40" cy="60" r="3" fill="#fff" opacity=".9"/><circle cx="46" cy="48" r="2" fill="#fff" opacity=".9"/>
    <path d="M26,24 L94,24" ${s}/></svg>`,
};

const PROPS = {
  bowl: `<svg viewBox="0 0 120 50"><path d="M8,18 L112,18 L100,44 Q60,50 20,44 Z" fill="#FF8FA3" ${s}/>
    <ellipse cx="60" cy="18" rx="52" ry="9" fill="#FFC2CD" ${s}/><ellipse cx="60" cy="18" rx="38" ry="5" fill="#C9874B" class="kibble"/>
    <text x="60" y="38" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Fredoka Variable, sans-serif">MEOW</text></svg>`,
  litter: `<svg viewBox="0 0 160 70"><path d="M6,22 L154,22 L144,64 L16,64 Z" fill="#7FB7BE" ${s}/>
    <path d="M14,22 Q80,8 146,22" fill="#EADBC8" ${s}/>
    <g class="litter-dirt" fill="#9C7B5B"><circle cx="58" cy="18" r="4"/><circle cx="96" cy="16" r="3.5"/><circle cx="76" cy="14" r="3"/></g>
    <g class="litter-stink" fill="none" stroke="#9BBF73" stroke-width="3" stroke-linecap="round"><path d="M60,6 q5,-6 0,-12"/><path d="M90,6 q5,-6 0,-12"/></g></svg>`,
  puddle: `<svg viewBox="0 0 120 30"><path d="M10,16 Q14,4 40,6 Q60,0 82,6 Q112,4 110,16 Q114,28 80,26 Q60,30 36,26 Q6,28 10,16 Z" fill="#F7E07A" opacity=".85" stroke="#D9B83A" stroke-width="2"/>
    <ellipse cx="40" cy="12" rx="10" ry="3" fill="#fff" opacity=".6"/></svg>`,
  boxBack: `<svg viewBox="0 0 140 110"><path d="M10,30 L130,30 L130,104 L10,104 Z" fill="#C8955B" ${s}/>
    <path d="M10,30 L-4,6 L48,12 L60,30 Z M130,30 L144,6 L92,12 L80,30 Z" fill="#DDB07A" ${s}/></svg>`,
  boxFront: `<svg viewBox="0 0 140 110"><path d="M10,58 L130,58 L130,104 L10,104 Z" fill="#D9A56A" ${s}/>
    <path d="M40,74 L100,74" stroke="#B5814A" stroke-width="4" stroke-linecap="round"/>
    <text x="70" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#8B5E34" font-family="Fredoka Variable, sans-serif">FRAGILE ♥</text></svg>`,
};

export interface RoomUpdate {
  wallpaper: ItemId;
  furniture: ItemId[];
  asleep: boolean;
  litter: number;
  puddle: boolean;
  box: boolean;
}

export interface RoomView {
  el: HTMLElement;
  actorLayer: HTMLElement;
  /** Where things are, in % of the room width (x) and container-height units (lift). */
  anchor(name: 'bed' | 'tree' | 'fishbowl' | 'window' | 'bowl' | 'litter' | 'box' | 'rug'): { x: number; lift: number; scale: number } | null;
  update(opts: RoomUpdate): void;
  setPortrait(svg: string): void;
  destroy(): void;
}

export function createRoom(): RoomView {
  const sky = h('div', { class: 'sky' });
  const sun = h('div', { class: 'sun' });
  const moon = h('div', { class: 'moon' });
  const particles = h('canvas', { class: 'weather' });
  const windowEl = h(
    'div',
    { class: 'window', 'aria-hidden': 'true' },
    sky,
    h('div', { class: 'stars' }),
    sun,
    moon,
    h('div', { class: 'clouds' }),
    h('div', { class: 'hills' }),
    h('div', { class: 'bird' }, '🐦'),
    particles,
    h('div', { class: 'mullion' }),
  );
  const portrait = h('div', { class: 'portrait', 'aria-hidden': 'true' });
  const shelf = h('div', { class: 'shelf' }, h('div', { class: 'shelf-items' }));
  const furniture = h('div', { class: 'furniture', 'aria-hidden': 'true' });
  const actorLayer = h('div', { class: 'actors' });
  const bowl = h('div', { class: 'prop prop-bowl', html: PROPS.bowl });
  const litter = h('div', { class: 'prop prop-litter', html: PROPS.litter });
  const puddle = h('div', { class: 'prop prop-puddle', html: PROPS.puddle });
  const boxBack = h('div', { class: 'prop prop-box', html: PROPS.boxBack });
  const boxFront = h('div', { class: 'prop prop-box', html: PROPS.boxFront });

  const el = h(
    'div',
    { class: 'room' },
    h(
      'div',
      { class: 'layer layer-wall' },
      h('div', { class: 'wall' }),
      windowEl,
      h('div', { class: 'window-sill' }),
      portrait,
      shelf,
      h('div', { class: 'baseboard' }),
    ),
    h('div', { class: 'layer layer-floor' }, h('div', { class: 'floor' }), h('div', { class: 'sunbeam' })),
    h('div', { class: 'layer layer-props' }, furniture, litter, puddle, boxBack, bowl),
    actorLayer,
    h('div', { class: 'layer layer-front' }, boxFront),
    h('div', { class: 'dark' }),
    h('div', { class: 'lamp-glow' }),
    h('div', { class: 'vignette' }),
  );

  // Parallax: layers drift a little with the pointer for a sense of depth.
  const onMove = (e: PointerEvent): void => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  };
  if (!reducedMotion()) el.addEventListener('pointermove', onMove);

  let furnitureKey = '';

  const paintSky = (): void => {
    const k = skyAt(new Date());
    el.style.setProperty('--sky-top', k.top);
    el.style.setProperty('--sky-bottom', k.bottom);
    el.style.setProperty('--night', k.night.toFixed(3));
    el.style.setProperty('--sun-x', k.sun.x.toFixed(3));
    const place = (node: HTMLElement, p: { x: number; y: number; visible: boolean }): void => {
      node.style.left = `${8 + p.x * 84}%`;
      node.style.top = `${12 + p.y * 58}%`;
      node.style.opacity = p.visible ? '1' : '0';
    };
    place(sun, k.sun);
    place(moon, k.moon);
  };
  paintSky();
  const skyTimer = setInterval(paintSky, 60_000);
  const stopWeather = weather(particles, seasonOf(new Date()));

  const rel = (node: Element, liftFrac: number, scale: number): { x: number; lift: number; scale: number } | null => {
    const r = el.getBoundingClientRect();
    const n = node.getBoundingClientRect();
    if (!n.width || !r.height) return null;
    const x = ((n.left + n.width / 2 - r.left) / r.width) * 100;
    const lift = ((r.bottom - (n.bottom - n.height * liftFrac)) / r.height) * 100;
    return { x, lift, scale };
  };

  return {
    el,
    actorLayer,
    anchor(name) {
      const find = (sel: string): Element | null => el.querySelector(sel);
      switch (name) {
        case 'bed': {
          const n = find('.furn-bed');
          return n ? rel(n, 0.28, 0.78) : null;
        }
        case 'tree': {
          const n = find('.furn-tree');
          return n ? rel(n, 0.84, 0.55) : null;
        }
        case 'fishbowl': {
          const n = find('.shelf .furn-fishbowl');
          if (!n) return null;
          const a = rel(n, 0, 0.8);
          return a && { ...a, lift: 27 };
        }
        case 'window': {
          const a = rel(windowEl, 0, 0.8);
          return a && { ...a, lift: 27 };
        }
        case 'bowl': {
          const a = rel(bowl, 0, 1);
          return a && { ...a, x: a.x + 6, lift: 3 };
        }
        case 'litter': {
          const a = rel(litter, 0.4, 0.78);
          return a;
        }
        case 'box': {
          return el.classList.contains('has-box') ? rel(boxBack, 0.32, 0.86) : null;
        }
        case 'rug':
          return { x: 50, lift: 4, scale: 1 };
      }
    },
    update({ wallpaper, furniture: items, asleep, litter: uses, puddle: wet, box }) {
      el.dataset.wallpaper = wallpaper;
      el.dataset.litter = String(Math.min(uses, 5));
      el.classList.toggle('lights-off', asleep);
      el.classList.toggle('has-lamp', items.includes('lamp'));
      el.classList.toggle('has-puddle', wet);
      el.classList.toggle('has-box', box);
      const key = [...items].sort().join(',');
      if (key !== furnitureKey) {
        furnitureKey = key;
        const make = (id: ItemId): HTMLElement => h('div', { class: `furn furn-${id}`, html: FURNITURE_SVG[id] ?? '' });
        furniture.replaceChildren(...items.filter((id) => id !== 'fishbowl').map(make));
        shelf.querySelector('.furn-fishbowl')?.remove();
        if (items.includes('fishbowl')) shelf.append(make('fishbowl'));
      }
    },
    setPortrait(svg) {
      portrait.innerHTML = svg;
    },
    destroy() {
      clearInterval(skyTimer);
      stopWeather();
      el.removeEventListener('pointermove', onMove);
    },
  };
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
}

/** Seasonal particles in the window: snow, sakura petals, fireflies or falling leaves. */
function weather(canvas: HTMLCanvasElement, season: Season): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx || reducedMotion()) return () => {};
  let raf = 0;
  let w = 0;
  let hgt = 0;
  let night = 0;
  const resize = (): void => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth;
    hgt = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = hgt * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const readNight = (): void => {
    night = Number(getComputedStyle(canvas).getPropertyValue('--night') || 0);
  };
  readNight();
  const nightTimer = setInterval(readNight, 5000);
  const count = season === 'summer' ? 14 : 40;
  const flakes: Flake[] = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.5,
    vy: 0.02 + Math.random() * 0.05,
    phase: Math.random() * Math.PI * 2,
  }));
  const colors: Record<Season, string[]> = {
    winter: ['#ffffff'],
    spring: ['#FFC2D1', '#FFB3C6', '#FFE5EC'],
    summer: ['#FFF3A3'],
    autumn: ['#E76F51', '#F4A261', '#E9C46A'],
  };
  let last = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, hgt);
    for (const [i, f] of flakes.entries()) {
      f.phase += dt * 1.5;
      if (season === 'summer') {
        f.x += Math.cos(f.phase + i) * 0.0008;
        f.y += Math.sin(f.phase * 0.7 + i) * 0.0008;
        ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(f.phase * 3 + i));
      } else {
        f.y += f.vy * dt * (season === 'winter' ? 1 : 1.4);
        f.x += Math.sin(f.phase) * 0.0006;
        ctx.globalAlpha = 0.9;
        if (f.y > 1.05) {
          f.y = -0.05;
          f.x = Math.random();
        }
      }
      ctx.fillStyle = colors[season][i % colors[season].length];
      ctx.beginPath();
      if (season === 'winter' || season === 'summer') ctx.arc(f.x * w, f.y * hgt, f.r, 0, Math.PI * 2);
      else ctx.ellipse(f.x * w, f.y * hgt, f.r * 1.8, f.r, f.phase, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    clearInterval(nightTimer);
    ro.disconnect();
  };
}
