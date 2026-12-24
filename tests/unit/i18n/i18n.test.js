import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { createStore } from '../../../src/engine/storage.ts';
import { en } from '../../../src/i18n/en.ts';
import {
  LANG_KEY,
  detectLang,
  forgetLangParam,
  getLang,
  locale,
  otherLang,
  setLang,
  t,
  tIn,
  tn,
} from '../../../src/i18n/index.ts';
import { pt } from '../../../src/i18n/pt.ts';
import { fakeStorage } from '../../helpers/fakeStorage.js';

afterEach(() => setLang('pt'));

const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('dicionários', () => {
  it('português e inglês têm as mesmas chaves e os mesmos {campos}', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort());
    for (const key of Object.keys(pt))
      expect(placeholders(en[key]), key).toEqual(placeholders(pt[key]));
  });

  it('nenhum texto vazio, e todo plural tem as duas formas', () => {
    for (const dict of [pt, en]) {
      for (const [key, text] of Object.entries(dict)) expect(text.trim(), key).not.toBe('');
      for (const key of Object.keys(dict).filter((k) => k.endsWith('.one')))
        expect(dict).toHaveProperty([key.replace(/one$/, 'other')]);
    }
  });

  it('os rótulos da página em português são os do index.html', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
    expect(html).toContain(`aria-label="${pt['page.canvas']}"`);
    expect(html).toContain(`aria-label="${pt['page.list']}"`);
  });
});

describe('t / tn / locale', () => {
  it('português é o padrão', () => {
    expect(getLang()).toBe('pt');
    expect(locale()).toBe('pt-BR');
    expect(t('hud.list')).toBe('Modo lista');
  });

  it('troca de idioma na hora e ignora idioma desconhecido', () => {
    setLang('en');
    expect(t('hud.list')).toBe('List mode');
    expect(locale()).toBe('en-US');
    setLang('fr');
    expect(getLang()).toBe('en');
    setLang('toString');
    expect(getLang()).toBe('en');
  });

  it('preenche os {campos} e escolhe singular ou plural', () => {
    expect(t('contact.text', { name: 'Email' })).toBe('Fale comigo por Email.');
    expect(tn('repo.stars', 1)).toBe('1 estrela');
    expect(tn('repo.stars', 0)).toBe('0 estrelas');
    setLang('en');
    expect(tn('repo.stars', 1)).toBe('1 star');
    expect(tn('repo.stars', 2)).toBe('2 stars');
  });

  it('chave inexistente devolve a própria chave', () => {
    expect(t('nao.existe')).toBe('nao.existe');
  });

  it('o botão fala o idioma para o qual muda', () => {
    expect(otherLang()).toBe('en');
    expect(tIn(otherLang(), 'lang.code')).toBe('EN');
    expect(tIn(otherLang(), 'lang.switchTo')).toBe('Switch to English (EN)');
    setLang('en');
    expect(tIn(otherLang(), 'lang.code')).toBe('PT');
  });
});

describe('detectLang', () => {
  /** Janela de um visitante; `languages` são as preferências do navegador, em ordem. */
  const win = (search, languages = [], extra = {}) => ({
    location: { search },
    navigator: { languages, language: languages[0], userAgent: 'Mozilla/5.0', ...extra },
  });
  const storage = (lang) => fakeStorage(lang ? { 'perondi:lang': JSON.stringify(lang) } : {});
  const store = (lang) => createStore({ localStorage: storage(lang) });

  it('endereço, depois a escolha salva, depois o navegador', () => {
    expect(detectLang(win('?lang=en', ['pt-BR']), store('pt'))).toBe('en');
    expect(detectLang(win('?lang=pt', ['en-US']), store('en'))).toBe('pt');
    expect(detectLang(win('', ['pt-BR']), store('en'))).toBe('en');
    expect(detectLang(win('', ['en-US']), store('pt'))).toBe('pt');
    expect(detectLang(win('', ['en-US']), store())).toBe('en');
  });

  it.each(['pt', 'pt-BR', 'pt-PT', 'PT-br', 'pt_BR'])(
    'navegador em %s abre em português',
    (tag) => {
      expect(detectLang(win('', [tag, 'en-US']), store())).toBe('pt');
    },
  );

  it.each(['en-US', 'es-AR', 'fr', 'de-DE', 'ptx'])('navegador em %s abre em inglês', (tag) => {
    expect(detectLang(win('', [tag, 'pt-BR']), store())).toBe('en');
  });

  it('sem lista de idiomas usa navigator.language; sem nada, português', () => {
    expect(detectLang(win('', undefined, { languages: undefined, language: 'es' }), store())).toBe(
      'en',
    );
    expect(detectLang(win('', []), store())).toBe('pt');
    expect(detectLang({ location: { search: '' } }, store())).toBe('pt');
  });

  it('buscadores veem a página em português, a não ser que o endereço peça outro idioma', () => {
    const userAgent = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
    expect(detectLang(win('', ['en-US'], { userAgent }), store())).toBe('pt');
    expect(detectLang(win('?lang=en', ['en-US'], { userAgent }), store())).toBe('en');
  });

  it('detectar não salva nada', () => {
    const local = storage();
    detectLang(win('', ['en-US']), createStore({ localStorage: local }));
    expect(local.getItem('perondi:lang')).toBeNull();
  });

  it('valores desconhecidos não contam', () => {
    expect(detectLang(win('?lang=fr', ['pt-BR']), store('en'))).toBe('en');
    expect(detectLang(win('?lang=', ['pt-BR']), store('xx'))).toBe('pt');
    expect(LANG_KEY).toBe('lang');
  });
});

describe('forgetLangParam', () => {
  const visit = (href) => {
    const calls = [];
    forgetLangParam({
      location: { href },
      history: { state: null, replaceState: (s, _, url) => calls.push(url) },
    });
    return calls;
  };
  it('tira ?lang do endereço (a escolha salva passa a valer) e mantém o resto', () => {
    expect(visit('https://x.dev/p/?a=1&lang=en#beshuffle')).toEqual(['/p/?a=1#beshuffle']);
    expect(visit('https://x.dev/p/?a=1#beshuffle')).toEqual([]);
  });
});
