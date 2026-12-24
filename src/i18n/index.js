/**
 * Idioma da interface. A visita abre no idioma de `detectLang`; `setLang` troca na hora e quem desenha texto chama `t()`
 * de novo. Sem DOM: testável em Node.
 */
import { en } from './en.js';
import { pt } from './pt.js';

/** @import { Lang, PluralKey, Store, TextKey, TextParams } from '../types.js' */

/** @typedef {{ dict: Record<TextKey, string>, locale: string }} LangEntry */

/** @type {Map<unknown, LangEntry>} */
const LANGS = new Map([
  ['pt', { dict: pt, locale: 'pt-BR' }],
  ['en', { dict: en, locale: 'en-US' }],
]);
/** @type {Lang} */
const DEFAULT_LANG = 'pt';

/** Chave da escolha salva (`createStore`) e nome do parâmetro do endereço (`?lang=en`). */
export const LANG_KEY = 'lang';

/** @type {Lang} */
let current = DEFAULT_LANG;

/** @returns {Lang} */
export const getLang = () => current;

/**
 * Troca o idioma; valores desconhecidos são ignorados.
 * @param {unknown} lang
 */
export function setLang(lang) {
  if (LANGS.has(lang)) current = /** @type {Lang} */ (lang);
}

/**
 * Idioma para o qual o botão muda.
 * @returns {Lang}
 */
export const otherLang = () => (current === 'pt' ? 'en' : 'pt');

/** Código regional para `Intl`, ordenação e o `lang` da página ("pt-BR", "en-US"). */
export const locale = () => /** @type {LangEntry} */ (LANGS.get(current)).locale;

/**
 * Texto da chave em um idioma específico, com os `{campos}` preenchidos.
 * @param {Lang} lang
 * @param {TextKey} key
 * @param {TextParams} [params]
 */
export function tIn(lang, key, params = {}) {
  const text = /** @type {LangEntry} */ (LANGS.get(lang)).dict[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (field, name) => String(params[name] ?? field));
}

/**
 * Texto da chave no idioma atual.
 * @type {(key: TextKey, params?: TextParams) => string}
 */
export const t = (key, params) => tIn(current, key, params);

/**
 * Texto com plural: usa `key.one` para 1 e `key.other` para o resto; `{n}` já vem preenchido.
 * @type {(key: PluralKey, n: number, params?: TextParams) => string}
 */
export const tn = (key, n, params) =>
  t(/** @type {TextKey} */ (`${key}.${n === 1 ? 'one' : 'other'}`), { n, ...params });

/** Buscadores executam a página com navegador em inglês, mas devem ver a versão original. */
const CRAWLER = /bot|crawler|spider/i;

/**
 * Idioma preferido do navegador: português em qualquer variante; os demais leem em inglês.
 * @param {{ languages?: readonly string[], language?: string, userAgent?: string }} [navigator]
 * @returns {Lang}
 */
function browserLang({ languages, language, userAgent = '' } = {}) {
  const preferred = languages?.[0] ?? language;
  if (!preferred || CRAWLER.test(userAgent)) return DEFAULT_LANG;
  return /^pt\b|^pt_/i.test(preferred) ? 'pt' : 'en';
}

/**
 * Idioma da visita: `?lang=` do endereço, depois a escolha salva, depois o navegador. Não salva nada.
 * @param {Pick<Window, 'location' | 'navigator'>} win
 * @param {Pick<Store, 'read'>} store
 * @returns {Lang}
 */
export function detectLang(win, store) {
  const asked = new URLSearchParams(win.location.search).get(LANG_KEY);
  return (
    /** @type {Lang | undefined} */ (
      [asked, store.read(LANG_KEY)].find((lang) => LANGS.has(lang))
    ) ?? browserLang(win.navigator)
  );
}

/**
 * Tira `?lang=` do endereço quando a pessoa escolhe no botão: recarregar mantém a escolha dela.
 * @param {Pick<Window, 'location' | 'history'>} win
 */
export function forgetLangParam(win) {
  const url = new URL(win.location.href);
  if (!url.searchParams.has(LANG_KEY)) return;
  url.searchParams.delete(LANG_KEY);
  win.history.replaceState(win.history.state, '', url.pathname + url.search + url.hash);
}
