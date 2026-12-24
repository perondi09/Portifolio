import { expect, test } from './support/site.ts';

type Point = { x: number; y: number };

declare global {
  interface Window {
    taps: number;
    opened: string[];
  }
}

test.use({
  viewport: { width: 360, height: 640 },
  hasTouch: true,
  isMobile: true,
  contextOptions: { reducedMotion: 'no-preference' }, // com o texto letra por letra, como no celular
});

test('toque duplo na mão não abre o link que aparece embaixo do dedo', async ({ site, page }) => {
  // conta os cliques e guarda os links que a página deixaria abrir, sem abri-los
  await page.addInitScript(() => {
    window.taps = 0;
    window.opened = [];
    window.addEventListener('click', () => window.taps++, true);
    window.addEventListener('click', (e) => {
      const link = (e.target as Element).closest?.('a');
      if (!link || e.defaultPrevented) return;
      e.preventDefault();
      window.opened.push(link.href);
    });
  });
  const opened = () => page.evaluate(() => window.opened);
  const tapAt = async ({ x, y }: Point) => {
    const before = await page.evaluate(() => window.taps);
    await page.touchscreen.tap(x, y);
    await expect.poll(() => page.evaluate(() => window.taps)).toBeGreaterThan(before);
  };
  const linkUnder = ({ x, y }: Point) =>
    page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('a')?.href, [x, y]);

  await site.open('#beshuffle');
  // parte de cima do botão da mão: nesta tela, é onde a caixa põe o botão "Ver código"
  const button = (await page.getByRole('button', { name: 'Interagir' }).boundingBox()) as DOMRect;
  const hand = { x: button.x + button.width / 2, y: button.y + 10 };
  const code = 'https://github.com/perondi09/BeShuffle';

  /** Toca na mão, espera a caixa e confere que há um link bem embaixo do dedo. */
  const openWithHand = async () => {
    await page.touchscreen.tap(hand.x, hand.y);
    await site.waitForBox();
    await expect.poll(() => linkUnder(hand)).toBe(code);
  };

  await test.step('segundo toque logo depois de a caixa abrir', async () => {
    await openWithHand();
    await tapAt(hand);
    expect(await opened()).toEqual([]);
    await expect(site.box).toBeVisible();
  });

  await test.step('segundo toque com o texto ainda sendo escrito', async () => {
    await page.keyboard.press('Escape');
    await openWithHand();
    await site.pass(600); // a caixa já assentou; o texto, não
    await expect(site.box.locator('.is-untyped').first()).toBeAttached();
    await tapAt(hand);
    expect(await opened()).toEqual([]);
    await expect(site.box.locator('.is-untyped')).toHaveCount(0); // só completou o texto
  });

  await test.step('com a caixa pronta, o mesmo toque abre o link', async () => {
    await tapAt(hand);
    expect(await opened()).toEqual([code]);
  });
});
