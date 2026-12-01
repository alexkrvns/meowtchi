import { sfx } from '../audio';
import { MAX_TRAITS, TRAITS, TRAIT_IDS, type TraitId } from '../game/content';
import { EYE_COLORS, FURS, type EyeColor, type Fur, type Sex } from '../game/state';
import { randomName, setSex, t, tk } from '../i18n';
import { catSvg, eyeSwatch, furSwatch, type Face } from './catSvg';
import { h } from './dom';
import { icon } from './icons';
import { attachLook } from './look';

export interface AdoptChoice {
  name: string;
  sex: Sex;
  fur: Fur;
  eyes: EyeColor;
  traits: TraitId[];
}

type Step = 'basics' | 'look' | 'soul';
const STEPS: Step[] = ['basics', 'look', 'soul'];

/** Each trait gets a little reaction when you pick it. */
const TRAIT_FACE: Record<TraitId, Face> = {
  playful: 'excited',
  lazy: 'tired',
  foodie: 'hungry',
  cuddly: 'loving',
  sassy: 'grumpy',
  neat: 'happy',
  curious: 'excited',
  shy: 'sad',
};

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function adoptScreen(onAdopt: (choice: AdoptChoice) => void): { el: HTMLElement; destroy(): void } {
  const sex0: Sex = Math.random() < 0.5 ? 'boy' : 'girl';
  const c: AdoptChoice = { name: randomName(sex0), sex: sex0, fur: pick(FURS), eyes: pick(EYE_COLORS), traits: [] };
  let step: Step = 'basics';
  let face: Face = 'happy';
  let faceTimer = 0;

  const preview = h('div', { class: 'cac-cat' });
  const nameTag = h('div', { class: 'cac-name' });
  const traitTags = h('div', { class: 'cac-traits' });
  const tabs = h('div', { class: 'steps', role: 'tablist' });
  const body = h('div', { class: 'cac-body' });
  const cta = h('button', { class: 'btn primary big cta', type: 'submit' });

  const nameInput = h('input', {
    id: 'cat-name',
    class: 'input',
    maxlength: '16',
    autocomplete: 'off',
    spellcheck: 'false',
    value: c.name,
    oninput: () => {
      c.name = nameInput.value;
      paintStage();
    },
  });

  function flash(next: Face): void {
    face = next;
    paintCat();
    clearTimeout(faceTimer);
    faceTimer = window.setTimeout(() => {
      face = 'happy';
      paintCat();
    }, 1400);
  }

  function paintCat(): void {
    preview.innerHTML = catSvg({ fur: c.fur, eyes: c.eyes, outfit: { head: null, face: null, neck: null } }, face);
  }

  function paintStage(): void {
    setSex(c.sex);
    nameTag.textContent = c.name.trim() || 'Kitty';
    traitTags.replaceChildren(...c.traits.map((id) => h('span', { class: 'chip glass' }, `${TRAITS[id].icon} ${tk(`trait.${id}`)}`)));
    cta.innerHTML = `${icon('paw')}<span>${t('adopt.button', { name: c.name.trim() || 'Kitty' })}</span>`;
  }

  function radio<T extends string>(options: readonly T[], get: () => T, set: (v: T) => void, render: (v: T, on: boolean) => HTMLElement, label: string): HTMLElement {
    return h(
      'div',
      { class: 'options', role: 'radiogroup', 'aria-label': label },
      ...options.map((v) => {
        const on = get() === v;
        const b = render(v, on);
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(on));
        b.classList.toggle('active', on);
        b.addEventListener('click', () => {
          set(v);
          sfx.pop();
          paintCat();
          paintStage();
          paintBody();
        });
        return b;
      }),
    );
  }

  const field = (label: string, ...children: HTMLElement[]): HTMLElement =>
    h('div', { class: 'field' }, h('span', { class: 'field-label' }, label), ...children);

  function paintBody(): void {
    tabs.replaceChildren(
      ...STEPS.map((s, i) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            class: `step ${s === step ? 'active' : ''}`,
            'aria-selected': String(s === step),
            onclick: () => {
              step = s;
              paintBody();
            },
          },
          h('span', { class: 'step-n' }, String(i + 1)),
          t(`adopt.step.${s}`),
        ),
      ),
    );
    if (step === 'basics') {
      body.replaceChildren(
        field(
          t('adopt.name'),
          h(
            'div',
            { class: 'name-row' },
            nameInput,
            h('button', {
              type: 'button',
              class: 'icon-btn',
              title: t('adopt.random'),
              'aria-label': t('adopt.random'),
              html: icon('dice'),
              onclick: () => {
                c.name = randomName(c.sex);
                nameInput.value = c.name;
                sfx.pop();
                paintStage();
              },
            }),
          ),
        ),
        field(
          t('adopt.sex'),
          radio(['boy', 'girl'] as const, () => c.sex, (v) => (c.sex = v), (v) => h('button', { type: 'button', class: 'seg' }, t(`sex.${v}`)), t('adopt.sex')),
        ),
      );
    } else if (step === 'look') {
      body.replaceChildren(
        field(
          t('adopt.fur'),
          radio(FURS, () => c.fur, (v) => (c.fur = v), (v) =>
            h('button', { type: 'button', class: 'swatch-card' }, h('span', { class: 'swatch', style: { '--swatch': furSwatch(v) } }), h('small', null, tk(`fur.${v}`))),
          t('adopt.fur')),
        ),
        field(
          t('adopt.eyes'),
          radio(EYE_COLORS, () => c.eyes, (v) => (c.eyes = v), (v) =>
            h('button', { type: 'button', class: 'swatch-card' }, h('span', { class: 'swatch eye', style: { '--swatch': eyeSwatch(v) } }), h('small', null, tk(`eyes.${v}`))),
          t('adopt.eyes')),
        ),
      );
    } else {
      body.replaceChildren(
        field(
          `${t('adopt.traits')} · ${c.traits.length}/${MAX_TRAITS}`,
          h(
            'div',
            { class: 'traits' },
            ...TRAIT_IDS.map((id) => {
              const on = c.traits.includes(id);
              const full = !on && c.traits.length >= MAX_TRAITS;
              return h(
                'button',
                {
                  type: 'button',
                  class: `trait ${on ? 'active' : ''}`,
                  'aria-pressed': String(on),
                  disabled: full,
                  onclick: () => {
                    c.traits = on ? c.traits.filter((x) => x !== id) : [...c.traits, id];
                    sfx.pop();
                    if (!on) flash(TRAIT_FACE[id]);
                    paintStage();
                    paintBody();
                  },
                },
                h('span', { class: 'trait-emoji' }, TRAITS[id].icon),
                h('strong', null, tk(`trait.${id}`)),
                h('small', null, tk(`trait.${id}.desc`)),
                h('span', { class: 'trait-check', html: icon('check') }),
              );
            }),
          ),
        ),
      );
    }
  }

  const surprise = (): void => {
    c.sex = pick(['boy', 'girl'] as const);
    c.name = randomName(c.sex);
    c.fur = pick(FURS);
    c.eyes = pick(EYE_COLORS);
    c.traits = [...TRAIT_IDS].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * MAX_TRAITS));
    nameInput.value = c.name;
    sfx.meow();
    flash('excited');
    paintStage();
    paintBody();
  };

  const form = h(
    'form',
    {
      class: 'cac-panel glass',
      onsubmit: (e: Event) => {
        e.preventDefault();
        onAdopt({ ...c, name: c.name.trim() || 'Kitty' });
      },
    },
    tabs,
    body,
    h(
      'div',
      { class: 'cac-foot' },
      h('button', { type: 'button', class: 'btn soft', html: `${icon('dice')}<span>${t('adopt.randomAll')}</span>`, onclick: surprise }),
      cta,
    ),
  );

  const el = h(
    'section',
    { class: 'cac' },
    h('div', { class: 'cac-glow', 'aria-hidden': 'true' }),
    h(
      'header',
      { class: 'cac-head' },
      h('div', { class: 'brand' }, h('span', { class: 'logo', html: icon('paw') }), h('span', null, 'Meowtchi')),
      h('span', { class: 'kicker' }, t('adopt.kicker')),
    ),
    h(
      'div',
      { class: 'cac-intro' },
      h('h1', null, t('adopt.title')),
      h('p', null, t('adopt.subtitle')),
    ),
    h(
      'div',
      { class: 'cac-stage', onclick: () => { sfx.meow(); flash('excited'); } },
      h('div', { class: 'spotlight', 'aria-hidden': 'true' }),
      h('div', { class: 'cac-figure' }, h('div', { class: 'pedestal', 'aria-hidden': 'true' }), preview),
      h('div', { class: 'cac-caption' }, nameTag, traitTags),
    ),
    form,
  );
  paintCat();
  paintStage();
  paintBody();
  const detach = attachLook(preview);
  return {
    el,
    destroy: () => {
      detach();
      clearTimeout(faceTimer);
    },
  };
}
