import { defineConfig } from 'vitest/config';
import { offlineSupport } from './scripts/build/offline-plugin.js';
import { profile } from './src/data/profile.js';

/** @import { Plugin } from 'vite' */

/** @type {Record<string, string>} */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** @param {unknown} s */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * Injeta o conteúdo de src/data/profile.js no <noscript> (visível sem JavaScript).
 * @returns {Plugin}
 */
function staticProfile() {
  const html = `
      <main class="noscript-profile">
        <h1>${esc(profile.name)}</h1>
        <p>${esc(profile.summary)}</p>
        <h2>Stack</h2>
        <ul>${profile.stacks.map((s) => `<li><strong>${esc(s.name)}</strong> — ${esc(s.description)}</li>`).join('')}</ul>
        <h2>Contato</h2>
        <ul>${profile.contacts.map((c) => `<li><a href="${esc(c.url)}" rel="noopener noreferrer">${esc(c.name)}</a> — ${esc(c.handle)}</li>`).join('')}</ul>
        <p>Os projetos aparecem com JavaScript ativado; veja todos em <a href="https://github.com/perondi09?tab=repositories" rel="noopener noreferrer">github.com/perondi09</a>.</p>
      </main>`;
  return {
    name: 'static-profile',
    transformIndexHtml: (page) => page.replace('<!--STATIC_PROFILE-->', html),
  };
}

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  'connect-src https://api.github.com',
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'self'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

/**
 * CSP só no build: o dev server do Vite injeta estilos inline e usa websocket (HMR), que ela bloquearia.
 * @returns {Plugin}
 */
function contentSecurityPolicy() {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: (page) =>
      page.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
  };
}

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/Portifolio/' : '/',
  plugins: [staticProfile(), contentSecurityPolicy(), offlineSupport()],
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
    // Procedural scene tests render many full frames; give slow CI runners headroom.
    testTimeout: 30000,
  },
}));
