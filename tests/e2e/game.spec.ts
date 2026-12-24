import { tIn } from '../../src/i18n/index.ts';
import { expect, test } from './support/site.ts';

test('abre com a CSP ativa, sem erros, com o jogo em foco', async ({ site, page }) => {
  await site.open();
  await expect(page).toHaveTitle('Guilherme Perondi — Portfólio');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
  await expect(site.canvas).toBeFocused();
  await site.pass(1000);
  await expect(page.locator('.zone-banner')).toHaveText('Santuário das relíquias');
  // o jogo desenha: uma tela vazia teria uma cor só
  const colors = await site.canvas.evaluate((canvas: HTMLCanvasElement) => {
    const copy = document.createElement('canvas');
    [copy.width, copy.height] = [canvas.width, canvas.height];
    const ctx = copy.getContext('2d') as CanvasRenderingContext2D;
    ctx.drawImage(canvas, 0, 0);
    const { data } = ctx.getImageData(0, 0, copy.width, copy.height);
    return new Set(new Uint32Array(data.buffer)).size;
  });
  expect(colors).toBeGreaterThan(8);
});

test('anda até um objeto, abre a caixa e fecha com Esc e com o X', async ({ site, page }) => {
  await site.open();
  // anda para a direita, tentando interagir a cada passo, até achar o primeiro objeto
  await expect(async () => {
    await page.keyboard.down('ArrowRight');
    await site.pass(200);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('e');
    await site.pass(600);
    expect(await site.box.count()).toBe(1);
  }).toPass({ intervals: [0], timeout: 20_000 });
  await expect(site.box).toHaveAccessibleName(tIn('pt', 'about.title'));

  await page.keyboard.press('Escape');
  await expect(site.box).toHaveCount(0);
  await expect(site.canvas).toBeFocused();

  await site.interact();
  await site.box.locator('.panel-close').click();
  await expect(site.box).toHaveCount(0);
  await expect(site.canvas).toBeFocused();
});

test('E continua funcionando depois de usar o botão de parar animações', async ({ site, page }) => {
  await site.open('#sobre');
  const pause = page.getByRole('button', { name: tIn('pt', 'hud.motion') });
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(pause).toBeFocused();
  await site.interact();
  await expect(site.box).toHaveAccessibleName(tIn('pt', 'about.title'));
  await page.keyboard.press('Escape');
  await expect(pause).toBeFocused();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
});
