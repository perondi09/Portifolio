import { describe, expect, it } from 'vitest';
import { profile } from '../../../src/data/profile.js';
import { InteractionTimer } from '../../../src/game/world/InteractionTimer.js';
import { Knight } from '../../../src/game/knight/Knight.js';
import { RepoCatalog } from '../../../src/game/projects/RepoCatalog.js';
import { REPOS_URL } from '../../../src/game/projects/repoStatus.js';

describe('Knight', () => {
  it('anda, vira o rosto e para por inércia', () => {
    const k = new Knight(100);
    k.move(-1, 0.1, 0, 500);
    expect(k.x).toBeLessThan(100);
    expect(k.facing).toBe(-1);
    k.move(0, 0.01, 0, 500);
    expect(k.facing).toBe(-1);
  });

  it('muda de animação só quando muda e zera o relógio', () => {
    const k = new Knight(0);
    k.tick(1);
    k.setAnim('idle');
    expect(k.animTime).toBe(1);
    k.setAnim('walk');
    expect(k.animTime).toBe(0);
    k.vx = 0;
    k.setLocomotionAnim();
    expect(k.anim).toBe('idle');
  });

  it('avisa cada passo só enquanto anda: dois por ciclo de caminhada', () => {
    const steps = (anim) => {
      const k = new Knight(0);
      k.setAnim(anim);
      let n = 0;
      for (let i = 0; i < 130; i++) if (k.tick(1 / 90)) n++;
      return n;
    };
    expect(steps('walk')).toBe(4); // 13 quadros a 9 fps: 2 ciclos e um pouco
    expect(steps('idle')).toBe(0);
  });

  it('clampX prende ao mundo', () => {
    const k = new Knight(900);
    k.clampX(24, 500);
    expect(k.x).toBe(500);
  });
});

describe('InteractionTimer', () => {
  it('entrega o objeto só ao fim do intervalo', () => {
    const timer = new InteractionTimer(0.35);
    expect(timer.tick(1)).toBeNull();
    timer.start('obj');
    expect(timer.active).toBe(true);
    expect(timer.tick(0.2)).toBeNull();
    expect(timer.tick(0.2)).toBe('obj');
    expect(timer.active).toBe(false);
  });
});

describe('RepoCatalog', () => {
  const list = [
    { name: 'BeShuffle', url: 'u' },
    { name: 'other', url: 'u' },
    { name: 'x', url: 'u' },
  ];

  it('deriva destaques e a contagem restante', () => {
    const c = new RepoCatalog(profile);
    expect(c.moreInfo()).toMatchObject({ status: 'loading', remaining: 0, url: REPOS_URL });
    c.setRepos(list);
    expect(c.featured.map((r) => r.name)).toEqual(['BeShuffle']);
    expect(c.moreInfo()).toMatchObject({ status: 'ready', total: 3, remaining: 2 });
    expect(c.ordered()[0]).toMatchObject({ name: 'BeShuffle', featured: true });
  });

  it('guarda o erro e o link de saída', () => {
    const c = new RepoCatalog(profile);
    c.setStatus('error', { message: 'falhou', url: 'https://gh' });
    expect(c.moreInfo()).toMatchObject({ status: 'error', message: 'falhou', url: 'https://gh' });
  });
});
