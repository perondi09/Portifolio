import { profileFor } from '../../src/data/localize.ts';
import { tIn } from '../../src/i18n/index.ts';
import { BESHUFFLE_SITE, BESHUFFLE_TEXT } from './support/repos.ts';
import { expect, test } from './support/site.ts';
import type { Contact, Lang, TextKey, TextParams } from '../../src/types.ts';

const LINKEDIN = {
  pt: 'https://www.linkedin.com/in/guilherme-perondi/',
  en: 'https://www.linkedin.com/in/guilherme-perondi/?locale=en-US',
};
const REPOS_PAGE = 'https://github.com/perondi09?tab=repositories';

/** O que cada link direto deve abrir: título, um trecho do texto e os destinos dos botões, em ordem. */
function expectedBoxes(lang: Lang) {
  const t = (key: TextKey, params?: TextParams) => tIn(lang, key, params);
  const { stacks, contacts, summary } = profileFor(lang);
  const pt = lang === 'pt';
  const contact = (id: string) => contacts.find((c) => c.id === id) as Contact;
  const viaContact = (id: string, url: string) => ({
    title: contact(id).name,
    text: t('contact.text', { name: contact(id).name }),
    links: { [contact(id).cta]: url },
  });

  return {
    [pt ? 'sobre' : 'about']: { title: t('about.title'), text: t('about.text'), links: {} },
    [pt ? 'fogueira' : 'bonfire']: {
      title: t('rest.title'),
      text: `${summary}${t('rest.text')}`,
      links: { [contact('linkedin').cta]: LINKEDIN[lang] },
    },
    ...Object.fromEntries(
      stacks.map(({ id, name, description }) => [
        id,
        { title: name, text: description, links: {} },
      ]),
    ),
    beshuffle: {
      title: 'BeShuffle',
      text: pt ? BESHUFFLE_TEXT : 'Jukebox that shuffles Spotify albums',
      links: {
        [t('repo.code')]: 'https://github.com/perondi09/BeShuffle',
        [t('repo.visit')]: BESHUFFLE_SITE,
      },
    },
    portifolio: {
      title: 'Portifolio',
      text: pt ? 'Descrição de Portifolio' : 'Gamified pixel art portfolio',
      links: { [t('repo.code')]: 'https://github.com/perondi09/Portifolio' },
    },
    [pt ? 'projetos' : 'projects']: {
      title: t('more.title'),
      text: t('more.text'),
      links: { [t('more.button')]: REPOS_PAGE },
    },
    email: viaContact('email', contact('email').url),
    linkedin: viaContact('linkedin', LINKEDIN[lang]),
    github: viaContact('github', 'https://github.com/perondi09'),
    whatsapp: viaContact('whatsapp', contact('whatsapp').url),
  };
}

for (const lang of ['pt', 'en'] as const) {
  // metade em cada teste, para rodarem ao mesmo tempo
  const boxes = Object.entries(expectedBoxes(lang));
  const half = Math.ceil(boxes.length / 2);
  for (const [part, group] of [boxes.slice(0, half), boxes.slice(half)].entries()) {
    const names = group.map(([slug]) => `#${slug}`).join(' ');
    test(`links diretos em ${lang.toUpperCase()} (${part + 1}/2): ${names}`, async ({ site }) => {
      for (const [slug, { title, text, links }] of group) {
        await test.step(`#${slug}`, async () => {
          await site.openBox(`?lang=${lang}#${slug}`);
          await expect(site.box).toHaveAccessibleName(title);
          await expect(site.box.locator('.panel-body')).toContainText(text);
          const buttons = site.box.locator('.panel-actions a');
          const found = await buttons.evaluateAll((nodes) =>
            nodes.map((a) => [a.textContent, a.getAttribute('href')]),
          );
          expect(Object.fromEntries(found)).toEqual(links);
          // sites abrem em outra aba, sem acesso a esta; o e-mail abre na mesma
          for (const link of await buttons.all()) {
            if ((await link.getAttribute('href'))?.startsWith('mailto:')) continue;
            await expect(link).toHaveAttribute('target', '_blank');
            await expect(link).toHaveAttribute('rel', /noopener/);
          }
        });
      }
    });
  }
}
