import { expect, test } from './support/site.ts';

test.use({ viewport: { width: 360, height: 640 } });

test('modo lista: filtro, Ver mais, forks e nada passando da largura em 360 px', async ({
  site,
  page,
}) => {
  const { list } = site;
  const cards = list.locator('.repo-card:visible');
  const expectNoSideScroll = async () => {
    const extra = await list.evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(extra, 'rolagem para o lado').toBeLessThanOrEqual(0);
  };

  await site.open();
  await page.getByRole('button', { name: 'Modo lista' }).click();
  await expect(list.locator('.list-featured h3')).toHaveText([/^BeShuffle/, /^Portifolio/]);
  await expect(cards).toHaveCount(6);
  await expectNoSideScroll();

  await test.step('Ver mais', async () => {
    await list.getByRole('button', { name: 'Ver mais 7' }).click();
    await expect(cards).toHaveCount(13);
    await expect(cards.nth(6).locator('h3')).toBeFocused();
    await expect(list.getByRole('button', { name: /Ver mais/ })).toHaveCount(0);
  });

  await test.step('forks', async () => {
    await list.getByText('Estudos e forks (4)').click();
    await expect(cards).toHaveCount(17);
    await expectNoSideScroll();
  });

  await test.step('filtro por linguagem', async () => {
    const java = list.getByRole('button', { name: 'Java (6)', exact: true });
    await java.click();
    await expect(java).toHaveAttribute('aria-pressed', 'true');
    await expect(list.locator('.list-count')).toHaveText('6 repositórios');
    await expect(cards.locator('h3')).toHaveText([1, 2, 3, 4, 5].map((n) => `api-java-${n}`));
    await expectNoSideScroll();
  });

  await page.keyboard.press('Escape');
  await expect(list).not.toHaveClass(/is-open/);
  await expect(page.getByRole('button', { name: 'Modo lista' })).toBeFocused();
});
