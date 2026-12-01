import { sfx } from '../../audio';
import { h, vibrate } from '../dom';
import { loop, type MiniGameFactory } from './types';

const DURATION = 40;
const LIVES = 3;
type Kind = 'fish' | 'golden' | 'cucumber';
const EMOJI: Record<Kind, string> = { fish: '🐟', golden: '🐠', cucumber: '🥒' };

interface Drop {
  kind: Kind;
  x: number;
  y: number;
  vy: number;
  spin: number;
  rot: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

/** Canvas game: catch fish in a bowl, dodge cucumbers. Mouse, touch or arrow keys. */
export const fishRain: MiniGameFactory = (arena, hud, done) => {
  const canvas = h('canvas', { class: 'fish-canvas', tabindex: '0' });
  arena.append(canvas);
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let hgt = 0;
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
  resize();

  let px = 0.5;
  let target = 0.5;
  let keys = 0;
  let score = 0;
  let caught = 0;
  let lives = LIVES;
  let elapsed = 0;
  let spawn = 0.5;
  let shake = 0;
  let squash = 0;
  let finished = false;
  let stop: (() => void) | null = null;
  const drops: Drop[] = [];
  const popups: Popup[] = [];

  hud.set('score', 0);
  hud.set('lives', '❤️'.repeat(lives));

  const onMove = (e: PointerEvent): void => {
    const r = canvas.getBoundingClientRect();
    target = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  const onKey = (e: KeyboardEvent): void => {
    const dir = e.key === 'ArrowLeft' || e.key === 'a' ? -1 : e.key === 'ArrowRight' || e.key === 'd' ? 1 : 0;
    if (!dir) return;
    e.preventDefault();
    keys = e.type === 'keydown' ? dir : keys === dir ? 0 : keys;
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);

  const bowlW = (): number => Math.max(70, w * 0.18);

  const tick = (dt: number): void => {
    elapsed += dt;
    const t = Math.min(1, elapsed / DURATION);
    hud.progress(1 - t);

    if (keys) target = Math.min(1, Math.max(0, target + keys * dt * 1.2));
    px += (target - px) * Math.min(1, dt * 14);

    spawn -= dt;
    if (spawn <= 0) {
      spawn = 0.75 - 0.4 * t;
      const r = Math.random();
      drops.push({
        kind: r < 0.07 ? 'golden' : r < 0.32 + 0.1 * t ? 'cucumber' : 'fish',
        x: 0.06 + Math.random() * 0.88,
        y: -0.05,
        vy: 0.25 + 0.3 * t + Math.random() * 0.12,
        spin: (Math.random() - 0.5) * 4,
        rot: 0,
      });
    }

    const bowlY = hgt - 46;
    const half = bowlW() / 2 / w;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += d.vy * dt;
      d.rot += d.spin * dt;
      const yPx = d.y * hgt;
      if (yPx > bowlY - 18 && yPx < bowlY + 12 && Math.abs(d.x - px) < half) {
        drops.splice(i, 1);
        if (d.kind === 'cucumber') {
          lives -= 1;
          shake = 0.35;
          sfx.hiss();
          vibrate([40, 30, 40]);
          popups.push({ x: d.x * w, y: bowlY - 30, text: '😾', life: 1, color: '#E63946' });
          hud.set('lives', '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(LIVES - Math.max(0, lives)));
          if (lives <= 0) return finish();
        } else {
          const pts = d.kind === 'golden' ? 3 : 1;
          score += pts;
          caught += 1;
          squash = 1;
          if (d.kind === 'golden') sfx.coin();
          else sfx.pop();
          popups.push({ x: d.x * w, y: bowlY - 30, text: `+${pts}`, life: 1, color: pts > 1 ? '#F4B63F' : '#2A9D8F' });
          hud.set('score', score);
        }
      } else if (d.y > 1.1) drops.splice(i, 1);
    }
    if (elapsed >= DURATION) return finish();
    draw(dt);
  };

  function draw(dt: number): void {
    ctx.save();
    ctx.clearRect(0, 0, w, hgt);
    if (shake > 0) {
      shake -= dt;
      ctx.translate((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    }
    // drops
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const size = Math.max(28, Math.min(44, w * 0.08));
    for (const d of drops) {
      ctx.save();
      ctx.translate(d.x * w, d.y * hgt);
      ctx.rotate(d.rot);
      if (d.kind === 'golden') {
        ctx.shadowColor = '#FFD166';
        ctx.shadowBlur = 18;
      }
      ctx.font = `${size}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.fillText(EMOJI[d.kind], 0, 0);
      ctx.restore();
    }
    // bowl with cat ears peeking out
    squash = Math.max(0, squash - dt * 5);
    const bw = bowlW() * (1 + squash * 0.12);
    const bh = 34 * (1 - squash * 0.15);
    const bx = px * w;
    const by = hgt - 46;
    ctx.fillStyle = '#F4A259';
    ctx.strokeStyle = '#5A3622';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx + side * bw * 0.32, by - 4);
      ctx.lineTo(bx + side * bw * 0.22, by - 30);
      ctx.lineTo(bx + side * bw * 0.08, by - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(bx, by - 2, bw * 0.34, 16, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4CC9F0';
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2, by);
    ctx.lineTo(bx + bw / 2, by);
    ctx.quadraticCurveTo(bx + bw * 0.42, by + bh, bx, by + bh);
    ctx.quadraticCurveTo(bx - bw * 0.42, by + bh, bx - bw / 2, by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(bx - bw * 0.3, by + 6, bw * 0.15, 4);
    // popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt * 1.4;
      p.y -= dt * 60;
      if (p.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.font = '800 24px ui-rounded, system-ui, sans-serif';
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function finish(): void {
    if (finished) return;
    finished = true;
    stop?.();
    done({ score, caught });
  }

  const cleanup = (): void => {
    stop?.();
    ro.disconnect();
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKey);
  };

  draw(0);
  return {
    start() {
      canvas.focus({ preventScroll: true });
      stop = loop(tick);
    },
    destroy() {
      finished = true;
      cleanup();
    },
  };
};
