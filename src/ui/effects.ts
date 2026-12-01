import { h, reducedMotion } from './dom';

/** Floating emoji/text that rises and fades, e.g. hearts while petting or "+5" coins. */
export function floatUp(x: number, y: number, content: string, className = ''): void {
  const el = h('div', { class: `float-up ${className}`, style: { left: `${x}px`, top: `${y}px`, '--drift': `${(Math.random() - 0.5) * 60}px` } }, content);
  document.body.append(el);
  el.addEventListener('animationend', () => el.remove());
}

export function burst(x: number, y: number, emojis: string[], count = 6): void {
  for (let i = 0; i < count; i++) {
    setTimeout(() => floatUp(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 20, emojis[i % emojis.length]), i * 60);
  }
}

export function centerOf(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  shape: 0 | 1 | 2;
}

const CONFETTI = ['#FF6B9A', '#FFD166', '#06D6A0', '#4CC9F0', '#9B5DE5', '#F77F00'];

/** Canvas confetti with gravity, drag and spin. Cleans itself up when done. */
export function confetti(originX = innerWidth / 2, originY = innerHeight / 3, amount = 140): void {
  if (reducedMotion()) return;
  const canvas = h('canvas', { class: 'confetti' });
  document.body.append(canvas);
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();
  ctx.scale(dpr, dpr);
  const pieces: Piece[] = Array.from({ length: amount }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const speed = 6 + Math.random() * 10;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      shape: Math.floor(Math.random() * 3) as Piece['shape'],
    };
  });
  let last = performance.now();
  const start = last;
  const frame = (now: number): void => {
    const dt = Math.min(2, (now - last) / 16.67);
    last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pieces) {
      p.vy += 0.35 * dt;
      p.vx *= 0.99 ** dt;
      p.vy *= 0.99 ** dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.rot * 2)); // fake 3D flutter
      ctx.fillStyle = p.color;
      if (p.shape === 0) ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      else if (p.shape === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -p.h);
        ctx.lineTo(p.w / 2, p.h / 2);
        ctx.lineTo(-p.w / 2, p.h / 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (now - start < 3500) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
