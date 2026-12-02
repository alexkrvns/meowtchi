export function attachLook(host: HTMLElement): () => void {
  let lastMove = 0;
  let raf = 0;
  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let wx = 1;
  let wy = 1;

  const onMove = (e: PointerEvent): void => {
    const r = host.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.38;
    tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width * 0.9)));
    ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height * 0.9)));
    lastMove = performance.now();
  };

  let nextGlance = 0;
  const frame = (now: number): void => {
    if (now - lastMove > 3000 && now > nextGlance) {
      const glance = Math.random();
      tx = glance < 0.3 ? 0 : (Math.random() - 0.5) * 1.6;
      ty = glance < 0.3 ? 0 : (Math.random() - 0.5) * 0.8;
      nextGlance = now + 1500 + Math.random() * 3000;
    }
    x += (tx - x) * 0.15;
    y += (ty - y) * 0.15;
    if (Math.abs(x - wx) > 0.004 || Math.abs(y - wy) > 0.004) {
      wx = x;
      wy = y;
      host.style.setProperty('--look-x', x.toFixed(3));
      host.style.setProperty('--look-y', y.toFixed(3));
    }
    raf = requestAnimationFrame(frame);
  };

  addEventListener('pointermove', onMove, { passive: true });
  raf = requestAnimationFrame(frame);
  return () => {
    removeEventListener('pointermove', onMove);
    cancelAnimationFrame(raf);
  };
}
