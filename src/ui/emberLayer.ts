interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export function attachEmberOverlay(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let rafId = 0;

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const embers: Ember[] = Array.from({ length: 42 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.35) * 18,
    vy: -(14 + Math.random() * 28),
    size: 2 + Math.floor(Math.random() * 3),
    alpha: 0.25 + Math.random() * 0.65,
    color: Math.random() < 0.72 ? '#f59e0b' : '#46e0d6',
  }));

  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    ctx.clearRect(0, 0, w, h);
    for (const e of embers) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.y < -10) {
        e.y = h + 10;
        e.x = Math.random() * w;
      }
      if (e.x < -10) e.x = w + 10;
      if (e.x > w + 10) e.x = -10;

      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = e.color;
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size, e.size);
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}
