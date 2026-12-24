import { expect, test } from './support/site.js';

const LANGUAGES = [
  { locale: 'pt-PT', html: 'pt-BR', list: 'Modo lista' },
  { locale: 'de-DE', html: 'en-US', list: 'List mode' },
];

for (const { locale, html, list } of LANGUAGES) {
  test.describe(locale, () => {
    test.use({ locale });

    test(`navegador em ${locale} abre em ${html}; o botão troca e guarda a escolha`, async ({
      site,
      page,
    }) => {
      const other = LANGUAGES.find((l) => l.html !== html);
      const expectLanguage = async (expected) => {
        await expect(page.locator('html')).toHaveAttribute('lang', expected.html);
        await expect(page.getByRole('button', { name: expected.list })).toBeVisible();
      };

      await site.open();
      await expectLanguage({ html, list });
      await page.locator('.btn-lang').click();
      await expectLanguage(other);
      await site.open();
      await expectLanguage(other);
    });
  });
}
