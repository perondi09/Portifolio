import { describe, expect, it } from 'vitest';
import { createSound, soundMix } from '../../../src/engine/sound.ts';
import { createStore } from '../../../src/engine/storage.ts';
import { fakeStorage } from '../../helpers/fakeStorage.ts';

const param = () => ({
  value: 0,
  setTargetAtTime(v) {
    this.value = v;
  },
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
});

/** AudioContext mínimo: conta as fontes tocadas e guarda se está suspenso. */
function fakeAudio() {
  const made = [];
  class Ctx {
    state: string;

    constructor() {
      Object.assign(this, {
        sampleRate: 100,
        currentTime: 0,
        state: 'running',
        destination: {},
        started: 0,
      });
      made.push(this);
    }
    node() {
      return {
        gain: param(),
        frequency: param(),
        Q: param(),
        playbackRate: param(),
        connect: (n) => n,
      };
    }
    createGain() {
      return this.node();
    }
    createBiquadFilter() {
      return this.node();
    }
    createBuffer(_, length) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return { ...this.node(), start: () => this.started++, stop() {} };
    }
    async resume() {
      this.state = 'running';
    }
    async suspend() {
      this.state = 'suspended';
    }
  }
  return { Ctx, made };
}

function setup({ storage = fakeStorage(), Audio } = {}) {
  const audio = fakeAudio();
  const sound = createSound(createStore({ localStorage: storage }), {
    AudioContext: Audio === null ? undefined : audio.Ctx,
  });
  return { sound, made: audio.made, storage };
}

describe('mistura do ambiente', () => {
  const at = (zoneId, x) => soundMix({ zoneId, x, fireX: 160, torreX: 960 });

  it('a fogueira é mais alta de perto e some longe', () => {
    expect(at('ruinas', 170).fire).toBeGreaterThan(at('ruinas', 260).fire);
    expect(at('ruinas', 600).fire).toBe(0);
  });

  it('a chuva enche a torre, chega abafada pela porta e não entra no santuário', () => {
    expect(at('torre', 1000).rain).toBe(1);
    const door = at('catacumbas', 940).rain;
    expect(door).toBeGreaterThan(0);
    expect(door).toBeLessThan(1);
    expect(at('ruinas', 200).rain).toBe(0);
  });
});

describe('som ambiente', () => {
  it('começa desligado e não cria áudio nenhum', () => {
    const { sound, made } = setup();
    sound.unlock();
    sound.step(true);
    sound.stone();
    expect(sound.on).toBe(false);
    expect(made).toHaveLength(0);
  });

  it('ligar cria o áudio, salva a escolha e toca os efeitos', () => {
    const { sound, made, storage } = setup();
    sound.toggle();
    expect(sound.on).toBe(true);
    expect(made).toHaveLength(1);
    const before = made[0].started;
    sound.step(false);
    sound.stone();
    expect(made[0].started).toBeGreaterThan(before);
    expect(storage.data.get('perondi:sound')).toBe('true');
  });

  it('com a escolha salva, espera o primeiro toque ou tecla para tocar', () => {
    const { sound, made } = setup({ storage: fakeStorage({ 'perondi:sound': 'true' }) });
    expect(sound.on).toBe(true);
    expect(made).toHaveLength(0);
    sound.unlock();
    expect(made).toHaveLength(1);
  });

  it('silencia no modo lista ou com a aba escondida e volta só quando os dois terminam', () => {
    const { sound, made } = setup();
    sound.toggle();
    sound.mute('list', true);
    sound.mute('hidden', true);
    expect(made[0].state).toBe('suspended');
    sound.mute('hidden', false);
    expect(made[0].state).toBe('suspended');
    sound.mute('list', false);
    expect(made[0].state).toBe('running');
    sound.toggle();
    expect(made[0].state).toBe('suspended');
    sound.mute('list', false);
    expect(made[0].state).toBe('suspended');
  });

  it('sem WebAudio, informa que não há som e nada quebra', () => {
    const { sound } = setup({ Audio: null });
    expect(sound.available).toBe(false);
    expect(() => {
      sound.toggle();
      sound.unlock();
      sound.update(0.016, { fire: 1, rain: 1 });
      sound.step();
    }).not.toThrow();
    expect(sound.on).toBe(false);
  });
});
