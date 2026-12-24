/**
 * Idioma da interface. A visita abre no idioma de `detectLang`; `setLang` troca na hora e quem desenha texto chama `t()`
 * de novo. Sem DOM: testável em Node.
 */
import { en } from './en.ts';
import { pt } from './pt.ts';
import type { Lang, PluralKey, Store, TextKey, TextParams } from '../types.ts';

export type LangEntry = { dict: Record<TextKey, string>; locale: string };

const LANGS: Map<unknown, LangEntry> = new Map([
  ['pt', { dict: pt, locale: 'pt-BR' }],
  ['en', { dict: en, locale: 'en-US' }],
]);
const DEFAULT_LANG: Lang = 'pt';

/** Chave da escolha salva (`createStore`) e nome do parâmetro do endereço (`?lang=en`). */
export const LANG_KEY = 'lang';

let current: Lang = DEFAULT_LANG;

export const getLang = (): Lang => current;

/** Troca o idioma; valores desconhecidos são ignorados. */
export function setLang(lang: unknown) {
  if (LANGS.has(lang)) current = lang as Lang;
}

/** Idioma para o qual o botão muda. */
export const otherLang = (): Lang => (current === 'pt' ? 'en' : 'pt');

/** Código regional para `Intl`, ordenação e o `lang` da página ("pt-BR", "en-US"). */
export const locale = () => (LANGS.get(current) as LangEntry).locale;

/** Texto da chave em um idioma específico, com os `{campos}` preenchidos. */
export function tIn(lang: Lang, key: TextKey, params: TextParams = {}) {
  const text = (LANGS.get(lang) as LangEntry).dict[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (field, name) => String(params[name] ?? field));
}

/** Texto da chave no idioma atual. */
export const t = (key: TextKey, params?: TextParams): string => tIn(current, key, params);

/** Texto com plural: usa `key.one` para 1 e `key.other` para o resto; `{n}` já vem preenchido. */
export const tn = (key: PluralKey, n: number, params?: TextParams): string =>
  t(`${key}.${n === 1 ? 'one' : 'other'}` as TextKey, { n, ...params });

/** Buscadores executam a página com navegador em inglês, mas devem ver a versão original. */
const CRAWLER = /bot|crawler|spider/i;

/** Idioma preferido do navegador: português em qualquer variante; os demais leem em inglês. */
function browserLang({
  languages,
  language,
  userAgent = '',
}: { languages?: readonly string[]; language?: string; userAgent?: string } = {}): Lang {
  const preferred = languages?.[0] ?? language;
  if (!preferred || CRAWLER.test(userAgent)) return DEFAULT_LANG;
  return /^pt\b|^pt_/i.test(preferred) ? 'pt' : 'en';
}

/** Idioma da visita: `?lang=` do endereço, depois a escolha salva, depois o navegador. Não salva nada. */
export function detectLang(
  win: Pick<Window, 'location' | 'navigator'>,
  store: Pick<Store, 'read'>,
): Lang {
  const asked = new URLSearchParams(win.location.search).get(LANG_KEY);
  return (
    ([asked, store.read(LANG_KEY)].find((lang) => LANGS.has(lang)) as Lang | undefined) ??
    browserLang(win.navigator)
  );
}

/** Tira `?lang=` do endereço quando a pessoa escolhe no botão: recarregar mantém a escolha dela. */
export function forgetLangParam(win: Pick<Window, 'location' | 'history'>) {
  const url = new URL(win.location.href);
  if (!url.searchParams.has(LANG_KEY)) return;
  url.searchParams.delete(LANG_KEY);
  win.history.replaceState(win.history.state, '', url.pathname + url.search + url.hash);
}
