/** Limita dt (segundos) para evitar saltos após abas em segundo plano ou travadas. */
export function clampDt(dtMs: number, maxSeconds = 0.05) {
  return Math.min(Math.max(dtMs, 0) / 1000, maxSeconds);
}

/**
 * Loop de jogo com requestAnimationFrame. Pausa com a aba oculta.
 * `update(dt)` e `render(dt)` recebem segundos.
 */
export function createLoop({
  update,
  render,
  maxDt = 0.05,
}: {
  update: (dt: number) => void;
  render: (dt: number) => void;
  maxDt?: number;
}) {
  let raf = 0;
  let last: number | null = null;
  let running = false;
  let paused = false;

  function frame(now: number) {
    raf = 0;
    if (!running) return;
    const dt = last === null ? 0 : clampDt(now - last, maxDt);
    last = now;
    update(dt);
    render(dt);
    raf = requestAnimationFrame(frame);
  }

  function schedule() {
    if (running && !raf && !paused && !document.hidden) {
      last = null;
      raf = requestAnimationFrame(frame);
    }
  }

  function cancel() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = null;
  }

  const onVisibility = () => (document.hidden ? cancel() : schedule());

  return {
    start() {
      if (running) return;
      running = true;
      document.addEventListener('visibilitychange', onVisibility);
      schedule();
    },
    stop() {
      running = false;
      cancel();
      document.removeEventListener('visibilitychange', onVisibility);
    },
    /** Pausa/retoma (ex.: modo lista aberto). */
    setPaused(value: boolean) {
      paused = value;
      if (paused) cancel();
      else schedule();
    },
  };
}
