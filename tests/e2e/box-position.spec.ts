import { expect, test } from './support/site.ts';
import type { Locator } from '@playwright/test';

const SCREENS = [
  { width: 1280, height: 720 },
  { width: 1900, height: 950 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 740, height: 360 }, // celular deitado
];

/** Distância da caixa a cada borda da tela, e sua largura. */
const measure = (box: Locator) =>
  box.evaluate((node) => {
    const { left, top, right, bottom, width } = node.getBoundingClientRect();
    return { left, top, right: innerWidth - right, bottom: innerHeight - bottom, width };
  });

function expectInside({ left, top, right, bottom }: Awaited<ReturnType<typeof measure>>) {
  expect(Math.min(left, top, right, bottom), 'a caixa sai da tela').toBeGreaterThanOrEqual(0);
}
const expectMiddle = (before: number, after: number) =>
  expect(Math.abs(before - after)).toBeLessThanOrEqual(2);

for (const screen of SCREENS) {
  const size = `${screen.width}x${screen.height}`;
  const portrait = screen.height > screen.width;

  test.describe(size, () => {
    test.use({ viewport: screen });

    test(`a caixa abre no meio da tela e os detalhes têm a mesma largura (${size})`, async ({
      site,
    }) => {
      await test.step('caixa pequena', async () => {
        await site.openBox('#sobre');
        const at = await measure(site.box);
        expectInside(at);
        expectMiddle(at.left, at.right);
        // no computador, o objeto em pé sobre a laje entra na conta: o conjunto é que fica no meio
        if (portrait) expectMiddle(at.top, at.bottom);
      });

      const project = await test.step('caixa do projeto', async () => {
        await site.openBox('#beshuffle');
        const at = await measure(site.box);
        expectInside(at);
        expectMiddle(at.left, at.right);
        return at;
      });

      await test.step('página de detalhes', async () => {
        await site.box.getByRole('button', { name: 'Detalhes' }).click();
        await expect(site.box.getByRole('button', { name: 'Voltar' })).toBeVisible();
        const at = await measure(site.box);
        expectInside(at);
        expectMiddle(at.left, at.right);
        expect(at.width).toBeCloseTo(project.width, 0);
      });
    });
  });
}
