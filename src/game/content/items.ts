import { type ModPatch } from './mods';
import { type SetId } from './progress';

export type Slot = 'head' | 'face' | 'neck';
export const SLOTS: readonly Slot[] = ['head', 'face', 'neck'];
export type ItemKind = Slot | 'wallpaper' | 'furniture';

export interface Item {
  kind: ItemKind;
  price: number;
  level: number;
  emoji: string;
  mods?: ModPatch;
  unlock?: SetId;
}

const ITEM_DATA = {
  bow: { kind: 'head', price: 30, level: 1, emoji: '🎀' },
  flower: { kind: 'head', price: 45, level: 1, emoji: '🌸' },
  beanie: { kind: 'head', price: 60, level: 2, emoji: '🧶' },
  party: { kind: 'head', price: 60, level: 2, emoji: '🥳' },
  wizard: { kind: 'head', price: 140, level: 5, emoji: '🧙' },
  crown: { kind: 'head', price: 220, level: 8, emoji: '👑' },
  round: { kind: 'face', price: 50, level: 1, emoji: '🤓' },
  glasses: { kind: 'face', price: 90, level: 3, emoji: '😎' },
  monocle: { kind: 'face', price: 120, level: 6, emoji: '🧐' },
  bell: { kind: 'neck', price: 25, level: 1, emoji: '🔔' },
  bandana: { kind: 'neck', price: 40, level: 1, emoji: '🧣' },
  bowtie: { kind: 'neck', price: 70, level: 3, emoji: '🎗️' },
  cozy: { kind: 'wallpaper', price: 0, level: 1, emoji: '🧡' },
  mint: { kind: 'wallpaper', price: 80, level: 2, emoji: '🌿' },
  dusk: { kind: 'wallpaper', price: 120, level: 4, emoji: '🌆' },
  sakura: { kind: 'wallpaper', price: 150, level: 6, emoji: '🌸' },
  space: { kind: 'wallpaper', price: 250, level: 9, emoji: '🪐' },
  rug: { kind: 'furniture', price: 60, level: 1, emoji: '🟠', mods: { bond: 1.1 } },
  plant: { kind: 'furniture', price: 40, level: 1, emoji: '🪴', mods: { decay: { hygiene: 0.9 } } },
  bed: { kind: 'furniture', price: 100, level: 2, emoji: '🛏️', mods: { sleepRate: 1.4 } },
  lamp: { kind: 'furniture', price: 80, level: 2, emoji: '💡', mods: { decay: { energy: 0.9 } } },
  tree: { kind: 'furniture', price: 160, level: 3, emoji: '🌳', mods: { decay: { fun: 0.85 } } },
  fishbowl: { kind: 'furniture', price: 120, level: 4, emoji: '🐠', mods: { boredom: 0.6, decay: { social: 0.85 } } },
  disco: { kind: 'furniture', price: 0, level: 1, emoji: '🪩', unlock: 'shiny', mods: { decay: { fun: 0.85 } } },
  terrarium: { kind: 'furniture', price: 0, level: 1, emoji: '🌵', unlock: 'nature', mods: { decay: { hygiene: 0.9 } } },
  toybasket: { kind: 'furniture', price: 0, level: 1, emoji: '🧺', unlock: 'toys', mods: { boredom: 0.7 } },
  crystal: { kind: 'furniture', price: 0, level: 1, emoji: '🔮', unlock: 'mystery', mods: { xp: 1.1 } },
} satisfies Record<string, Item>;

export type ItemId = keyof typeof ITEM_DATA;
export const ITEMS: Record<ItemId, Item> = ITEM_DATA;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const itemsOfKind = (kind: ItemKind): ItemId[] => ITEM_IDS.filter((id) => ITEMS[id].kind === kind);
export const isWearable = (id: ItemId): boolean => SLOTS.includes(ITEMS[id].kind as Slot);
