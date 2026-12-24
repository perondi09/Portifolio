/**
 * Limita dt (segundos) para evitar saltos após abas em segundo plano ou travadas.
 * @param {number} dtMs
 * @param {number} [maxSeconds]
 */
export function clampDt(dtMs, maxSeconds = 0.05) {
  return Math.min(Math.max(dtMs, 0) / 1000, maxSeconds);
}

/**
 * Loop de jogo com requestAnimationFrame. Pausa com a aba oculta.
 * `update(dt)` e `render(dt)` recebem segundos.
 * @param {{ update: (dt: number) => void, render: (dt: number) => void, maxDt?: number }} options
 */
export function createLoop({ update, render, maxDt = 0.05 }) {
  let raf = 0;
  /** @type {number | null} */
  let last = null;
  let running = false;
  let paused = false;

  /** @param {number} now */
  function frame(now) {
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
    /**
     * Pausa/retoma (ex.: modo lista aberto).
     * @param {boolean} value
     */
    setPaused(value) {
      paused = value;
      if (paused) cancel();
      else schedule();
    },
  };
}
