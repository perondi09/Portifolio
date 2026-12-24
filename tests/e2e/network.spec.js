import { expect, test } from './support/site.js';

test.describe('GitHub fora do ar', () => {
  test.use({
    expectedErrors: /Failed to load resource/,
    github: {
      status: 403,
      headers: {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': String(Date.parse('2026-01-10T15:30:00Z') / 1000),
      },
      json: { message: 'API rate limit exceeded' },
    },
  });

  test('mostra a mensagem do limite no grimório e no modo lista, com a saída para o GitHub', async ({
    site,
  }) => {
    const message = 'Limite da API do GitHub atingido. Tente novamente às 12:30';
    const exit = 'https://github.com/perondi09?tab=repositories';

    await site.open('#projetos');
    const projects = site.list.locator('.list-projects');
    await expect(projects).toContainText(message);
    await expect(projects.locator('a')).toHaveAttribute('href', exit);

    await site.interact();
    await expect(site.box.locator('.panel-desc')).toContainText(message);
    await expect(site.box.getByRole('link')).toHaveAttribute('href', exit);
  });
});

test.describe('sem internet', () => {
  test.use({
    serviceWorkers: 'allow',
    expectedErrors: /ERR_INTERNET_DISCONNECTED|Failed to load resource/,
  });

  test('a segunda visita abre com a rede desligada e o jogo funciona', async ({
    site,
    page,
    context,
  }) => {
    // a imagem de compartilhamento não é guardada: só chega pela rede
    const networkWorks = () =>
      page.evaluate(async () => {
        const image = new Image();
        image.src = `og-image.png?${Math.random()}`;
        return image.decode().then(
          () => true,
          () => false,
        );
      });

    await site.open();
    expect(await networkWorks()).toBe(true);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

    await context.setOffline(true);
    await site.open('#sobre');
    expect(await networkWorks()).toBe(false);
    await site.interact();
    await expect(site.box).toHaveAccessibleName('Sobre este portfólio');
    const font = await page.evaluate(() => document.fonts.load('16px "Press Start 2P"'));
    expect(font.length, 'a fonte também vem da cópia guardada').toBeGreaterThan(0);
  });
});
