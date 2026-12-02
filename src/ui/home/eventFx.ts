import { sfx } from '../../core/audio';
import { t, tk } from '../../core/i18n';
import type { Origin } from '../../core/store';
import { ACHIEVEMENTS, ADVENTURES, ASPIRATIONS, INTERACTIONS, NEIGHBORS, POTIONS, REWARD_TRAITS, TREASURES, TREASURE_SETS, TRICKS, type InteractionId } from '../../game/content';
import type { GameEvent } from '../../game';
import { h, vibrate } from '../lib/dom';
import { coinSvg } from '../lib/icons';
import { burst, confetti, floatUp } from '../lib/effects';
import { banner, scratchMarks, toast, treasureCard } from '../lib/feedback';
import type { AppCtx, HomeScene } from './context';
import { wishText } from './panels';

const INTERACTION_SOUND: Record<InteractionId, () => void> = {
  talk: () => sfx.meow(),
  boop: () => sfx.squeak(),
  yarn: () => sfx.pop(),
  brush: () => sfx.purr(),
  treat: () => sfx.coin(),
  bellyRub: () => sfx.purr(),
  laser: () => {},
};

function adventureCard(e: Extract<GameEvent, { type: 'adventureBack' }>): void {
  const a = ADVENTURES[e.id];
  const el = h(
    'div',
    { class: 'adv-result' },
    h(
      'div',
      { class: `adv-result-card outcome-${e.outcome}` },
      h('span', { class: 'adv-result-emoji' }, a.emoji),
      h('small', { class: 'kicker' }, tk(`adv.${e.id}`)),
      h('h3', null, tk(`adv.result.${e.outcome}`)),
      h('p', { class: 'adv-story' }, tk(`story.${e.outcome}.${e.story}`)),
      h(
        'div',
        { class: 'adv-loot' },
        h('span', { class: 'loot', html: `${coinSvg()} +${e.coins}` }),
        ...e.treasures.map((id) => h('span', { class: 'loot', title: tk(`tr.${id}`) }, TREASURES[id].emoji)),
      ),
      h('button', { class: 'btn primary', onclick: () => el.remove() }, t('adv.collect')),
    ),
  );
  document.body.append(el);
}

export function createEventFx(ctx: AppCtx, scene: () => HomeScene | null): (event: GameEvent, origin?: Origin) => void {
  let lastPurr = 0;

  const celebrate = (kicker: string, title: string, emoji: string): void => {
    sfx.levelUp();
    confetti();
    banner(kicker, title, emoji);
  };

  return (e, origin) => {
    const name = ctx.state.cat?.name ?? '';
    const s = scene();
    const c = ctx.catCenter();
    switch (e.type) {
      case 'levelUp':
        celebrate(t('level'), String(e.level), '⭐');
        return toast(t('toast.levelUp', { level: e.level, coins: e.coins }), '⭐');
      case 'achievement':
        sfx.coin();
        toast(t('toast.achievement', { title: tk(`ach.${e.id}`), reward: e.reward }), ACHIEVEMENTS[e.id].emoji);
        if (origin) floatUp(origin.x, origin.y, `+${e.reward}`, 'gold');
        return;
      case 'warn':
        ctx.react('grumpy', 1200);
        return toast(t('toast.warn', { name }), '😼');
      case 'fellAsleep':
        s?.actor.request('bed', 60_000);
        return toast(t('toast.fellAsleep', { name }), '😴');
      case 'wokeUp':
        sfx.meow();
        return toast(t('toast.wokeUp', { name }), '☀️');
      case 'hiss':
        sfx.hiss();
        vibrate([50, 30, 50]);
        ctx.react('hiss', 1400);
        setTimeout(() => scene()?.actor.request('corner', 9000), 900);
        return toast(t('toast.hiss', { name }), '😾');
      case 'scratch':
        sfx.hiss();
        vibrate([80, 40, 80]);
        ctx.react('hiss', 1600);
        scratchMarks();
        return toast(t('toast.scratch'), '😼');
      case 'purr':
        if (performance.now() - lastPurr > 1600) {
          sfx.purr();
          lastPurr = performance.now();
        }
        return ctx.react('purr', 900);
      case 'interact':
        INTERACTION_SOUND[e.id]();
        if (e.id !== 'laser') {
          burst(c.x, c.y - 50, [INTERACTIONS[e.id].emoji, '💗'], 4);
          ctx.react(e.id === 'treat' ? 'eat' : 'purr', 1200);
        }
        return;
      case 'treasure': {
        const tr = TREASURES[e.id];
        sfx.coin();
        burst(c.x, c.y - 60, [tr.emoji, '✨'], e.isNew ? 6 : 2);
        return e.isNew ? treasureCard(e.id) : toast(t('toast.treasureDupe', { item: tk(`tr.${e.id}`) }), tr.emoji);
      }
      case 'setComplete':
        celebrate(t('collection.title'), t(`set.${e.set}`), TREASURE_SETS[e.set].emoji);
        return toast(t('toast.setComplete', { set: t(`set.${e.set}`), reward: e.reward }), '🗃️');
      case 'photo':
        if (e.isNew) sfx.levelUp();
        return toast(t(e.isNew ? 'toast.photo' : 'toast.photoDupe', { mood: t(`mood.${e.mood}`) }), '📸');
      case 'trickPractice':
        if (e.success) {
          s?.actor.perform(e.trick);
          sfx.pop();
        } else sfx.nope();
        if (e.progress < 100)
          toast(t(e.success ? 'toast.trickProgress' : 'toast.trickFail', { trick: tk(`trick.${e.trick}`), progress: e.progress }), TRICKS[e.trick].emoji);
        return;
      case 'trickLearned':
        celebrate(t('tricks.learned'), tk(`trick.${e.trick}`), TRICKS[e.trick].emoji);
        return toast(t('toast.trickLearned', { name, trick: tk(`trick.${e.trick}`) }), '🎪');
      case 'trick':
        sfx.coin();
        burst(c.x, c.y - 70, ['👏', '🌟', '✨'], 6);
        return toast(t('toast.trick', { coins: e.coins }), TRICKS[e.trick].emoji);
      case 'activity':
        if (e.id === 'shelf') {
          s?.room.knockBook();
          sfx.nope();
          toast(t('toast.chaos'), '😈');
        }
        return;
      case 'favorite':
        burst(c.x, c.y - 60, ['💖', '✨', '💕'], 7);
        if (e.first) sfx.levelUp();
        return toast(t(e.first ? 'toast.favoriteFirst' : 'toast.favorite', { name }), '💖');
      case 'gift':
        sfx.coin();
        sfx.meow();
        burst(c.x, c.y, ['🎁', '✨'], 4);
        return toast(t('toast.gift', { name, coins: e.coins }), '🎁');
      case 'bond':
        sfx.levelUp();
        burst(c.x, c.y - 60, ['💞', '💗', '💓'], 8);
        return toast(t('toast.bond', { name, tier: t(`bond.${e.tier}`) }), '💞');
      case 'newBest':
        return toast(t('toast.newBest', { score: e.score }), '🏆');
      case 'daily':
        sfx.coin();
        return toast(t('toast.daily', { streak: e.streak, coins: e.coins }), '📅');
      case 'wish':
        sfx.pop();
        return toast(t('toast.wish', { text: wishText(e.wish) }), '🌠');
      case 'wishGranted':
        sfx.levelUp();
        burst(c.x, c.y - 70, ['🌠', '✨', '⭐'], 8);
        return toast(t('toast.wishGranted', { coins: e.wish.reward }), '🌠');
      case 'skill':
        sfx.coin();
        return toast(t('toast.skill', { skill: t(`skill.${e.skill}`), level: e.level }), '🎓');
      case 'grewUp':
        celebrate(t(`stage.${e.stage}`), name, '🐈');
        return toast(t('toast.grewUp', { name, stage: t(`stage.${e.stage}`).toLowerCase() }), '🐈');
      case 'litter':
        return s?.actor.request('litter', 3000);
      case 'accident':
        sfx.nope();
        return toast(t('toast.accident'), '😳');
      case 'bird':
        s?.room.el.classList.add('bird-visit');
        setTimeout(() => s?.room.el.classList.remove('bird-visit'), 9000);
        s?.actor.request('window', 7000);
        return toast(t('toast.bird'), '🐦');
      case 'box':
        sfx.pop();
        s?.actor.request('box', 15000);
        return toast(t('toast.box', { name }), '📦');
      case 'points':
        return floatUp(c.x, c.y - 120, `🌟 +${e.amount}`, 'stat-up');
      case 'aspirationTier':
        celebrate(tk(`asp.${e.id}`), t('goals.tier', { tier: e.tier }), ASPIRATIONS[e.id].emoji);
        return toast(t('toast.aspirationTier', { tier: e.tier, points: e.points }), '🌟');
      case 'aspirationDone':
        celebrate(t('goals.reward'), tk(`rt.${e.trait}`), REWARD_TRAITS[e.trait].emoji);
        return toast(t('toast.aspirationDone', { trait: tk(`rt.${e.trait}`) }), '🏆');
      case 'adventureStart':
        sfx.meow();
        return toast(t('toast.adventureStart', { name, place: tk(`adv.${e.id}`).toLowerCase() }), ADVENTURES[e.id].emoji);
      case 'adventureBack':
        if (e.outcome === 'great') confetti();
        sfx.meow();
        return adventureCard(e);
      case 'visitor':
        sfx.meow();
        return toast(t(e.first ? 'toast.visitorNew' : 'toast.visitor', { friend: NEIGHBORS[e.id].name }), '🐱');
      case 'visitorLeft':
        return toast(t('toast.visitorLeft', { friend: NEIGHBORS[e.id].name }), '👋');
      case 'social': {
        const friend = NEIGHBORS[e.id].name;
        s?.visitor?.react(e.action === 'hiss' ? 'grumpy' : e.accepted ? 'loving' : 'grumpy');
        if (e.action === 'hiss') sfx.hiss();
        else if (e.accepted) sfx.purr();
        else sfx.nope();
        const v = s?.visitor?.center();
        if (v) floatUp(v.x, v.y - 60, `${e.delta > 0 ? '💗 +' : '💔 '}${e.delta}`, e.delta > 0 ? 'stat-up' : 'stat-down');
        return toast(t(e.action === 'hiss' ? 'toast.socialHiss' : e.accepted ? 'toast.socialYes' : 'toast.socialNo', { friend }), e.accepted && e.action !== 'hiss' ? '💗' : '😾');
      }
      case 'friendTier':
        sfx.levelUp();
        burst(c.x, c.y - 60, ['💛', '🐱', '✨'], 6);
        return toast(t('toast.friendTier', { friend: NEIGHBORS[e.id].name, tier: t(`friend.${e.tier}`) }), '🤝');
      case 'dailyGoal':
        sfx.coin();
        return toast(t('toast.dailyGoal'), ctx.state.dailyGoals[e.index]?.emoji ?? '✅');
      case 'dailyAll':
        celebrate(t('goals.tab.today'), '3/3', '🎁');
        return toast(t('toast.dailyAll'), '🎁');
      case 'reward':
        celebrate(t('goals.traits'), tk(`rt.${e.id}`), REWARD_TRAITS[e.id].emoji);
        return toast(t('toast.reward', { trait: tk(`rt.${e.id}`) }), REWARD_TRAITS[e.id].emoji);
      case 'potion':
        sfx.levelUp();
        burst(c.x, c.y - 60, [POTIONS[e.id].emoji, '✨'], 6);
        return toast(t('toast.potion', { potion: tk(`potion.${e.id}`) }), POTIONS[e.id].emoji);
      case 'guests': {
        const names = e.names.slice(0, 3).join(', ');
        sfx.levelUp();
        burst(c.x, c.y - 60, ['🏠', '💗', '🎁'], 6);
        return toast(e.gifts ? t('toast.guests', { names, coins: e.gifts * 10 }) : t('toast.guestsNoGift', { names }), '🏠');
      }
      case 'moodlet':
      case 'denied':
        return;
    }
  };
}
