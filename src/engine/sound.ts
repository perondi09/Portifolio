import { clamp } from './math.ts';
import type { Store, ZoneId } from '../types.ts';

/** volume de 0 a 1 */
export type SoundMix = { fire: number; rain: number };
export type Burst = {
  type: BiquadFilterType;
  from: number;
  to?: number;
  level: number;
  time: number;
  q?: number;
};

const KEY = 'sound';
const FIRE_RANGE = 180; // px em que a fogueira ainda se ouve
const RAIN_LEAK = 140; // px antes da torre em que a chuva já chega pela porta
const RAIN_LEAK_LEVEL = 0.35;
const VOLUME = 0.5;
const FADE = 0.25; // s

/** Quanto se ouve de cada som contínuo, de 0 a 1 (função pura, em px do mundo). */
export function soundMix({
  zoneId,
  x,
  fireX,
  torreX,
}: {
  zoneId: ZoneId | '';
  x: number;
  fireX: number;
  torreX: number;
}): SoundMix {
  const near = clamp(1 - Math.abs(x - fireX) / FIRE_RANGE, 0, 1);
  const leak = clamp(1 - (torreX - x) / RAIN_LEAK, 0, 1) * RAIN_LEAK_LEVEL;
  return { fire: near * near, rain: zoneId === 'torre' ? 1 : leak };
}

/**
 * Som ambiente gerado com WebAudio, sem arquivos: tudo é um mesmo ruído filtrado de jeitos diferentes.
 * Desligado por padrão; a escolha fica salva. O navegador só deixa tocar depois de um gesto, então o
 * áudio nasce em `toggle()` ou no primeiro `unlock()`.
 */
export function createSound(
  store: Store,
  { AudioContext }: { AudioContext?: (typeof globalThis)['AudioContext'] } = window,
) {
  const available = typeof AudioContext === 'function';
  const muted: Set<string> = new Set();
  let on = available && store.read(KEY) === true;
  let ctx: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let master: GainNode | null = null;
  let fire: AudioParam | null = null;
  let rain: AudioParam | null = null;
  let nextCrackle = 0;

  /** Ruído branco filtrado; devolve a fonte e o ganho que a controla. */
  function voice(type: BiquadFilterType, frequency: number, q = 0.7) {
    const source = (ctx as AudioContext).createBufferSource();
    source.buffer = noise;
    const filter = (ctx as AudioContext).createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = (ctx as AudioContext).createGain();
    gain.gain.value = 0;
    source
      .connect(filter)
      .connect(gain)
      .connect(master as GainNode);
    return { source, filter, gain };
  }

  function loop(type: BiquadFilterType, frequency: number) {
    const v = voice(type, frequency);
    v.source.loop = true;
    v.source.start();
    return v.gain.gain;
  }

  /** Som curto: sobe na hora e some em `time` segundos; `to` desliza o filtro. */
  function burst({ type, from, to = from, level, time, q }: Burst) {
    if (!on || !ctx || muted.size) return;
    const { source, filter, gain } = voice(type, from, q);
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.linearRampToValueAtTime(to, now + time);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time);
    source.start(now, Math.random());
    source.stop(now + time);
  }

  function build() {
    ctx = new (AudioContext as (typeof globalThis)['AudioContext'])();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);
    fire = loop('lowpass', 260);
    rain = loop('bandpass', 1900);
  }

  function sync() {
    if (on && !ctx) build();
    if (!ctx) return;
    // `catch`: o navegador pode recusar enquanto não houver gesto; o próximo `unlock` tenta de novo
    if (on && muted.size === 0) ctx.resume().catch(() => {});
    else ctx.suspend().catch(() => {});
  }

  return {
    available,
    get on() {
      return on;
    },
    toggle() {
      if (!available) return;
      on = !on;
      store.write(KEY, on);
      sync();
    },
    /** Chame num gesto da pessoa: libera o áudio quando a escolha salva é "ligado". */
    unlock() {
      if (on && (!ctx || (ctx.state !== 'running' && muted.size === 0))) sync();
    },
    /** Silêncio por motivo ("list", "hidden"): só volta quando nenhum restar. */
    mute(reason: string, value: boolean) {
      if (value) muted.add(reason);
      else muted.delete(reason);
      if (ctx) sync();
    },
    /** Ajusta o volume dos sons contínuos e solta os estalos da fogueira. */
    update(dt: number, mix: SoundMix) {
      if (!on || !ctx) return;
      (fire as AudioParam).setTargetAtTime(mix.fire * 0.5, ctx.currentTime, FADE);
      (rain as AudioParam).setTargetAtTime(mix.rain * 0.16, ctx.currentTime, FADE);
      nextCrackle -= dt;
      if (nextCrackle > 0) return;
      nextCrackle = 0.05 + Math.random() * 0.4;
      if (mix.fire > 0.02)
        burst({
          type: 'bandpass',
          from: 1200 + Math.random() * 2600,
          level: mix.fire * (0.15 + Math.random() * 0.5),
          time: 0.03 + Math.random() * 0.04,
          q: 3,
        });
    },
    /** Passo do cavaleiro; na chuva, com respingo. */
    step(wet: boolean) {
      burst({ type: 'lowpass', from: 420, to: 160, level: 0.35, time: 0.09 });
      if (wet) burst({ type: 'highpass', from: 2400, level: 0.08, time: 0.14 });
    },
    /** Pedra arrastando enquanto a laje da caixa sobe. */
    stone() {
      burst({ type: 'lowpass', from: 180, to: 420, level: 0.7, time: 0.4, q: 2 });
    },
  };
}
