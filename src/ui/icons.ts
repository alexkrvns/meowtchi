/** A small hand-made icon set: 24×24, round 2px strokes, currentColor. */
const PATHS = {
  bowl: '<path d="M3 11h18"/><path d="M4.5 11c.6 4.6 3.6 7.5 7.5 7.5s6.9-2.9 7.5-7.5"/><path d="M9 7.5c0-1.2 1.2-1.2 1.2-2.4S9 3.9 9 2.7"/><path d="M14 7.5c0-1.2 1.2-1.2 1.2-2.4S14 3.9 14 2.7"/>',
  yarn: '<circle cx="12" cy="12" r="8.5"/><path d="M4.3 8.8c4.6-.4 9.6 1.8 12.6 7.6"/><path d="M8 4.6c2.4 3.6 3.2 9 1.6 15"/><path d="M15.4 4.2c-1 3.2.2 7.4 4.6 10.4"/>',
  sparkles: '<path d="M11 3l1.7 4.6L17.3 9.3l-4.6 1.7L11 15.6 9.3 11 4.7 9.3l4.6-1.7z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  bag: '<path d="M5 8.5h14l-1.2 11.5H6.2z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  moon: '<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  drop: '<path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
  litter: '<path d="M3.5 10.5h17l-1.6 8.5H5.1z"/><path d="M7 10.5c.8-2 2.6-3 5-3s4.2 1 5 3"/><path d="M9 14.5h.01M12.5 15.5h.01M15 13.8h.01"/>',
  trophy: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6H5.2a3 3 0 0 0 3.2 4.2"/><path d="M16 6h2.8a3 3 0 0 1-3.2 4.2"/><path d="M12 13.5V17"/><path d="M8.5 20.5h7"/><path d="M9.5 17h5"/>',
  book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19v3H7.5"/><path d="M9 7.5h6"/>',
  paw: '<ellipse cx="12" cy="15.6" rx="4.6" ry="3.9"/><ellipse cx="6" cy="10.4" rx="1.9" ry="2.4"/><ellipse cx="9.5" cy="6.6" rx="1.9" ry="2.5"/><ellipse cx="14.5" cy="6.6" rx="1.9" ry="2.5"/><ellipse cx="18" cy="10.4" rx="1.9" ry="2.4"/>',
  soundOn: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18.2 6.5a8 8 0 0 1 0 11"/>',
  soundOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5V9H9"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  heart: '<path d="M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.5 12 20 12 20z"/>',
  bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h-1A.5.5 0 0 1 4 15.5z"/><path d="M8.5 10h.01M12 10h.01M15.5 10h.01"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8"/><path d="M12 8.5v12"/><path d="M12 8.5C10 4.5 6.5 5 7 7.2c.3 1.2 2.6 1.3 5 1.3zM12 8.5c2-4 5.5-3.5 5-1.3-.3 1.2-2.6 1.3-5 1.3z"/>',
  wish: '<path d="M3.5 20.5l9-9"/><path d="M15.5 3l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6L10.5 8l3.6-1.4z"/>',
  chevron: '<path d="M9 5.5l6.5 6.5L9 18.5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-4.5-4.5L7 19.5"/>',
  share: '<path d="M12 15V3.5"/><path d="M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
} as const;

export type IconName = keyof typeof PATHS;

export const icon = (name: IconName, cls = ''): string =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

/** The in-game currency: a little gold coin with a paw. */
export const coinSvg = (cls = ''): string =>
  `<svg class="coin ${cls}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#F5B70A"/><circle cx="12" cy="12" r="7.6" fill="#FFD43B" stroke="#E09B00" stroke-width="1.2"/><g fill="#E09B00"><ellipse cx="12" cy="14" rx="2.7" ry="2.2"/><circle cx="8.6" cy="11" r="1.1"/><circle cx="10.6" cy="8.9" r="1.1"/><circle cx="13.4" cy="8.9" r="1.1"/><circle cx="15.4" cy="11" r="1.1"/></g><path d="M6.5 7.5a7 7 0 0 1 4-2.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".7"/></svg>`;
