import type { ItemId } from '../../game/content';
import { hasKey, t, tk } from '../../core/i18n';
import { h, reducedMotion } from '../lib/dom';
import { seasonOf, skyAt, type Season } from './sky';

const LINE = '#4B3A36';
const s = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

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
  disco: `<svg viewBox="0 0 100 200"><path d="M50,0 L50,110" stroke="${LINE}" stroke-width="3"/>
    <circle cx="50" cy="150" r="42" fill="#C9D3E6" ${s}/>
    <g stroke="#8A97B3" stroke-width="2" fill="none"><path d="M10,150 H90 M14,130 H86 M14,170 H86 M24,115 H76 M24,185 H76"/><path d="M50,108 V192 M30,112 Q22,150 30,188 M70,112 Q78,150 70,188"/></g>
    <g class="disco-shine" fill="#fff"><rect x="34" y="122" width="10" height="10" opacity=".9"/><rect x="58" y="140" width="10" height="10" opacity=".7"/><rect x="40" y="160" width="10" height="10" opacity=".6"/></g></svg>`,
  terrarium: `<svg viewBox="0 0 120 120"><path d="M14,46 L60,8 L106,46 L106,108 L14,108 Z" fill="#DFF5FF" fill-opacity=".55" ${s}/>
    <path d="M14,90 L106,90 L106,108 L14,108 Z" fill="#A9774F" ${s}/>
    <path d="M40,90 C36,70 44,58 40,44 C52,56 50,74 48,90 Z" fill="#5DB37A" ${s}/>
    <path d="M70,90 C70,76 80,70 84,60 C88,74 82,84 80,90 Z" fill="#4A9E68" ${s}/>
    <circle cx="62" cy="86" r="5" fill="#F28F6B" ${s}/><path d="M60,8 L60,108" stroke="${LINE}" stroke-width="2" opacity=".3"/></svg>`,
  toybasket: `<svg viewBox="0 0 140 100"><circle cx="40" cy="34" r="16" fill="#FF6B9A" ${s}/><path d="M28,26 Q40,34 52,26 M30,44 Q40,36 50,44" stroke="#C2185B" stroke-width="2" fill="none"/>
    <rect x="70" y="18" width="26" height="26" rx="5" fill="#4CC9F0" ${s} transform="rotate(14 83 31)"/>
    <path d="M100,40 L116,10" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/><circle cx="117" cy="9" r="5" fill="#FF9F1C" ${s}/>
    <path d="M10,46 L130,46 L118,96 L22,96 Z" fill="#D9A56A" ${s}/>
    <path d="M18,60 L124,60 M20,74 L122,74 M24,88 L118,88" stroke="#B5814A" stroke-width="3"/></svg>`,
  crystal: `<svg viewBox="0 0 100 150"><path d="M30,150 L38,110 L62,110 L70,150 Z" fill="#6D597A" ${s}/>
    <circle cx="50" cy="76" r="38" fill="#B9A6FF" fill-opacity=".85" ${s}/>
    <circle class="orb-glow" cx="50" cy="76" r="24" fill="#E6DCFF" opacity=".8"/>
    <path d="M34,60 Q40,50 50,48" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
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
  curtain: `<svg viewBox="0 0 60 220" preserveAspectRatio="none"><defs><linearGradient id="drape" x1="0" x2="1"><stop offset="0" stop-color="#E9898B"/><stop offset=".55" stop-color="#F6B3A9"/><stop offset="1" stop-color="#E58A8C"/></linearGradient></defs>
    <path d="M0,0 H60 V6 C58,58 46,102 44,128 C46,158 54,194 58,220 H0 Z" fill="url(#drape)" ${s}/>
    <path d="M14,8 V214 M28,8 C28,66 26,108 26,128 C26,160 32,196 34,214 M42,8 C42,58 38,100 37,126" stroke="#C96B6E" stroke-width="2" fill="none" opacity=".55"/>
    <rect x="26" y="122" width="26" height="10" rx="5" fill="#F4D58D" ${s}/></svg>`,
  cactus: `<svg viewBox="0 0 60 80"><path d="M22,56 L22,22 Q22,10 30,10 Q38,10 38,22 L38,56 Z" fill="#6CC28A" ${s}/>
    <path d="M22,36 L14,36 Q10,36 10,30 L10,24" fill="none" ${s}/><path d="M38,30 L46,30 Q50,30 50,24 L50,18" fill="none" ${s}/>
    <circle cx="30" cy="9" r="4" fill="#FF8FA3" ${s}/>
    <path d="M14,52 L46,52 L42,78 L18,78 Z" fill="#E07A5F" ${s}/></svg>`,
  outside: `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice">
    <g class="city" fill="#8FA7C8"><rect x="10" y="40" width="22" height="60"/><rect x="36" y="28" width="18" height="72"/><rect x="58" y="48" width="26" height="52"/><rect x="120" y="34" width="20" height="66"/><rect x="144" y="50" width="28" height="50"/><rect x="176" y="38" width="18" height="62"/></g>
    <g class="lit" fill="#FFE08A"><rect x="15" y="48" width="4" height="4"/><rect x="24" y="60" width="4" height="4"/><rect x="40" y="36" width="4" height="4"/><rect x="46" y="54" width="4" height="4"/><rect x="64" y="58" width="4" height="4"/><rect x="74" y="70" width="4" height="4"/><rect x="125" y="44" width="4" height="4"/><rect x="132" y="62" width="4" height="4"/><rect x="150" y="60" width="4" height="4"/><rect x="162" y="72" width="4" height="4"/><rect x="181" y="48" width="4" height="4"/></g>
    <g class="trees" fill="#5FAF6E"><circle cx="96" cy="78" r="18"/><circle cx="112" cy="84" r="14"/><circle cx="6" cy="88" r="14"/><circle cx="196" cy="86" r="14"/></g>
  </svg>`,
};

export type RoomObject =
  | 'window'
  | 'fishbowl'
  | 'tree'
  | 'rug'
  | 'plant'
  | 'shelf'
  | 'bed'
  | 'box'
  | 'bowl'
  | 'litter'
  | 'lamp'
  | 'portrait'
  | 'clock'
  | 'lights'
  | 'disco'
  | 'crystal'
  | 'toybasket'
  | 'terrarium';

export interface RoomUpdate {
  wallpaper: ItemId;
  furniture: ItemId[];
  asleep: boolean;
  litter: number;
  puddle: boolean;
  box: boolean;
}

export type Anchor = 'bed' | 'tree' | 'fishbowl' | 'window' | 'bowl' | 'litter' | 'box' | 'rug' | 'sunbeam' | 'shelf' | 'plant';

export interface RoomView {
  el: HTMLElement;
  actorLayer: HTMLElement;
  anchor(name: Anchor): { x: number; lift: number; scale: number } | null;
  update(opts: RoomUpdate): void;
  setPortrait(svg: string): void;
  laser(on: boolean): void;
  knockBook(): void;
  destroy(): void;
}

const clickable = (el: HTMLElement, act: RoomObject, label: string): HTMLElement => {
  el.classList.add('clickable');
  el.dataset.act = act;
  el.dataset.label = label;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  el.tabIndex = 0;
  return el;
};

export function createRoom(onObject: (act: RoomObject, e: MouseEvent) => void): RoomView {
  const sky = h('div', { class: 'sky' });
  const sun = h('div', { class: 'sun' });
  const moon = h('div', { class: 'moon' });
  const particles = h('canvas', { class: 'weather' });
  const glass = h(
    'div',
    { class: 'window' },
    sky,
    h('div', { class: 'stars' }),
    sun,
    moon,
    h('div', { class: 'clouds' }),
    h('div', { class: 'outside', html: PROPS.outside }),
    h('div', { class: 'bird' }, '🐦'),
    particles,
    h('div', { class: 'mullion' }),
  );
  const windowFrame = clickable(
    h(
      'div',
      { class: 'window-frame' },
      h('div', { class: 'rod' }),
      glass,
      h('div', { class: 'curtain left', html: PROPS.curtain }),
      h('div', { class: 'curtain right', html: PROPS.curtain }),
      h('div', { class: 'sill' }),
      h('div', { class: 'cactus', html: PROPS.cactus }),
    ),
    'window',
    t('obj.window'),
  );
  const handHour = h('i', { class: 'hand hour' });
  const handMin = h('i', { class: 'hand min' });
  const clock = clickable(h('div', { class: 'clock' }, handHour, handMin, h('b')), 'clock', '');
  const bulbs = Array.from({ length: 22 }, (_, i) => {
    const x = (i + 0.5) / 22;
    const sag = Math.sin(((x * 4) % 1) * Math.PI) * 2.6;
    return h('i', { class: `bulb b${i % 4}`, style: { left: `${x * 100}%`, top: `calc(${sag}cqh + 1cqh)`, '--d': `${(i * 0.37) % 2}s` } });
  });
  const lights = clickable(h('div', { class: 'lights', html: '<svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0,2 Q50,24 100,2 Q150,24 200,2 Q250,24 300,2 Q350,24 400,2" fill="none" stroke="#4B3A36" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>' }, ...bulbs), 'lights', t('obj.lights'));
  const portrait = clickable(h('div', { class: 'portrait' }), 'portrait', t('obj.portrait'));
  const shelfItems = clickable(h('div', { class: 'shelf-items' }, h('i', { class: 'book b1' }), h('i', { class: 'book b2' }), h('i', { class: 'book b3' })), 'shelf', t('obj.shelf'));
  const shelf = h(
    'div',
    { class: 'sideboard grounded' },
    h('div', { class: 'sb-top' }),
    h('div', { class: 'sb-body' }, h('i', { class: 'sb-door' }), h('i', { class: 'sb-door' })),
    h('div', { class: 'sb-legs' }),
    shelfItems,
  );
  const ART_LANDSCAPE = `<svg viewBox="0 0 100 70"><rect width="100" height="70" fill="#FCE6CC"/><circle cx="74" cy="20" r="9" fill="#FFB86B"/><path d="M0,70 L0,46 Q22,26 44,44 Q60,30 80,42 Q92,36 100,40 L100,70 Z" fill="#8FCB9B"/><path d="M0,70 L0,56 Q30,44 58,58 Q80,50 100,56 L100,70 Z" fill="#5FAF6E"/></svg>`;
  const ART_FISH = `<svg viewBox="0 0 70 90"><rect width="70" height="90" fill="#DCEFFE"/><path d="M14,46 Q34,24 54,46 Q34,66 14,46 Z" fill="#FF9F1C" stroke="#4B3A36" stroke-width="2.5"/><path d="M54,46 L66,36 L66,56 Z" fill="#FF9F1C" stroke="#4B3A36" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="43" r="2.6" fill="#4B3A36"/><circle cx="20" cy="22" r="3" fill="none" stroke="#7CC6FE" stroke-width="2"/><circle cx="28" cy="14" r="2" fill="none" stroke="#7CC6FE" stroke-width="2"/></svg>`;
  const gallery = [h('div', { class: 'art art-a', html: ART_LANDSCAPE }), h('div', { class: 'art art-b', html: ART_FISH })];
  const furniture = h('div', { class: 'furniture' });
  const actorLayer = h('div', { class: 'actors' });
  const bowl = clickable(h('div', { class: 'prop prop-bowl grounded', html: PROPS.bowl }), 'bowl', t('obj.bowl'));
  const litter = clickable(h('div', { class: 'prop prop-litter grounded', html: PROPS.litter }), 'litter', t('obj.litter'));
  const puddle = clickable(h('div', { class: 'prop prop-puddle', html: PROPS.puddle }), 'litter', t('obj.litter'));
  const boxBack = h('div', { class: 'prop prop-box', html: PROPS.boxBack });
  const boxFront = clickable(h('div', { class: 'prop prop-box', html: PROPS.boxFront }), 'box', t('obj.box'));
  const sunbeam = h('div', { class: 'sunbeam' }, ...Array.from({ length: 9 }, (_, i) => h('i', { class: 'mote', style: { left: `${10 + ((i * 37) % 80)}%`, top: `${8 + ((i * 53) % 80)}%`, '--d': `${i * 0.7}s` } })));
  const laserDot = h('div', { class: 'laser-dot' });

  const el = h(
    'div',
    { class: 'room' },
    h(
      'div',
      { class: 'layer layer-wall' },
      h('div', { class: 'wall' }),
      h('div', { class: 'molding' }),
      h('div', { class: 'wall-light' }),
      h('div', { class: 'wainscot' }, ...Array.from({ length: 12 }, () => h('i', { class: 'wpanel' }))),
      lights,
      windowFrame,
      portrait,
      clock,
      ...gallery,
      h('div', { class: 'baseboard' }),
    ),
    h('div', { class: 'layer layer-floor' }, h('div', { class: 'floor' }), sunbeam, h('div', { class: 'moonbeam' })),
    h('div', { class: 'layer layer-props' }, shelf, furniture, litter, puddle, boxBack, bowl),
    actorLayer,
    h('div', { class: 'layer layer-front' }, boxFront),
    laserDot,
    h('div', { class: 'dark' }),
    h('div', { class: 'lamp-glow' }),
    h('div', { class: 'party-lights' }),
    h('div', { class: 'vignette' }),
  );

  el.addEventListener('click', (e) => {
    if (el.classList.contains('laser-on')) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>('.clickable');
    if (target?.dataset.act) onObject(target.dataset.act as RoomObject, e);
  });
  el.addEventListener('keydown', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('.clickable');
    if (target?.dataset.act && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const r = target.getBoundingClientRect();
      onObject(target.dataset.act as RoomObject, new MouseEvent('click', { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    }
  });

  const onMove = (e: PointerEvent): void => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    if (!reducedMotion()) {
      el.style.setProperty('--px', ((px - 0.5) * 2).toFixed(3));
      el.style.setProperty('--py', ((py - 0.5) * 2).toFixed(3));
    }
    if (el.classList.contains('laser-on')) {
      laserDot.style.left = `${px * 100}%`;
      laserDot.style.top = `${py * 100}%`;
      el.dataset.laserX = String(px * 100);
    }
  };
  el.addEventListener('pointermove', onMove);

  let furnitureKey = '';
  const paint = (): void => {
    const now = new Date();
    const k = skyAt(now);
    el.style.setProperty('--sky-top', k.top);
    el.style.setProperty('--sky-bottom', k.bottom);
    el.style.setProperty('--night', k.night.toFixed(3));
    el.style.setProperty('--sun-x', k.sun.x.toFixed(3));
    el.style.setProperty('--moon-x', k.moon.x.toFixed(3));
    const place = (node: HTMLElement, p: { x: number; y: number; visible: boolean }): void => {
      node.style.left = `${8 + p.x * 84}%`;
      node.style.top = `${12 + p.y * 58}%`;
      node.style.opacity = p.visible ? '1' : '0';
    };
    place(sun, k.sun);
    place(moon, k.moon);
    const hrs = now.getHours() % 12;
    const mins = now.getMinutes();
    handHour.style.rotate = `${hrs * 30 + mins * 0.5}deg`;
    handMin.style.rotate = `${mins * 6}deg`;
    const time = now.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
    clock.dataset.label = t('obj.clock', { time });
    clock.setAttribute('aria-label', clock.dataset.label);
  };
  paint();
  const timer = setInterval(paint, 30_000);
  const stopWeather = weather(particles, seasonOf(new Date()));

  const rel = (node: Element | null, liftFrac: number, scale: number): { x: number; lift: number; scale: number } | null => {
    if (!node) return null;
    const r = el.getBoundingClientRect();
    const n = node.getBoundingClientRect();
    if (!n.width || !r.height) return null;
    const x = ((n.left + n.width / 2 - r.left) / r.width) * 100;
    const lift = ((r.bottom - (n.bottom - n.height * liftFrac)) / r.height) * 100;
    return { x, lift, scale };
  };
  const floorBack = (): number => {
    const floor = el.querySelector('.floor')!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return ((r.bottom - floor.top) / r.height) * 100 - 6;
  };

  return {
    el,
    actorLayer,
    anchor(name) {
      const q = (sel: string): Element | null => el.querySelector(sel);
      switch (name) {
        case 'bed':
          return rel(q('.furn-bed'), 0.28, 0.78);
        case 'tree':
          return rel(q('.furn-tree'), 0.84, 0.55);
        case 'plant': {
          const a = rel(q('.furn-plant'), 0, 0.8);
          return a && { ...a, x: a.x - 6, lift: floorBack() };
        }
        case 'fishbowl': {
          const a = rel(q('.sideboard .furn-fishbowl'), 0, 0.8);
          return a && { ...a, lift: floorBack() };
        }
        case 'shelf': {
          const a = rel(shelfItems, 0, 0.8);
          return a && { ...a, lift: floorBack() };
        }
        case 'window': {
          const a = rel(glass, 0, 0.8);
          return a && { ...a, lift: floorBack() };
        }
        case 'sunbeam': {
          if (Number(el.style.getPropertyValue('--night')) > 0.5) return null;
          const a = rel(sunbeam, 0, 0.95);
          return a && { ...a, lift: 6 };
        }
        case 'bowl': {
          const a = rel(bowl, 0, 1);
          return a && { ...a, x: a.x + 6, lift: 3 };
        }
        case 'litter':
          return rel(litter, 0.4, 0.78);
        case 'box':
          return el.classList.contains('has-box') ? rel(boxBack, 0.32, 0.86) : null;
        case 'rug': {
          const rug = q('.furn-rug');
          return rug ? { ...rel(rug, 0.3, 1)!, x: 50 } : { x: 50, lift: 4, scale: 1 };
        }
      }
    },
    update({ wallpaper, furniture: items, asleep, litter: uses, puddle: wet, box }) {
      el.dataset.wallpaper = wallpaper;
      el.dataset.litter = String(Math.min(uses, 5));
      el.classList.toggle('lights-off', asleep);
      el.classList.toggle('has-lamp', items.includes('lamp') && !el.classList.contains('lamp-off'));
      el.classList.toggle('has-puddle', wet);
      el.classList.toggle('has-box', box);
      const key = [...items].sort().join(',');
      if (key !== furnitureKey) {
        furnitureKey = key;
        const make = (id: ItemId): HTMLElement => {
          const node = h('div', { class: `furn furn-${id} ${id === 'disco' || id === 'fishbowl' || id === 'rug' ? '' : 'grounded'}`, html: FURNITURE_SVG[id] ?? '' });
          clickable(node, id as RoomObject, hasKey(`obj.${id}`) ? tk(`obj.${id}`) : tk(`item.${id}`));
          return node;
        };
        furniture.replaceChildren(...items.filter((id) => id !== 'fishbowl').map(make));
        shelf.querySelector('.furn-fishbowl')?.remove();
        if (items.includes('fishbowl')) shelf.append(make('fishbowl'));
        el.classList.toggle('has-disco', items.includes('disco'));
      }
    },
    setPortrait(svg) {
      portrait.innerHTML = svg;
    },
    laser(on) {
      el.classList.toggle('laser-on', on);
      if (!on) delete el.dataset.laserX;
    },
    knockBook() {
      const book = shelfItems.querySelector('.b3');
      book?.classList.remove('fall');
      void (book as HTMLElement | null)?.offsetWidth;
      book?.classList.add('fall');
    },
    destroy() {
      clearInterval(timer);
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
