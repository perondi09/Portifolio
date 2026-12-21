import { defineConfig } from 'vite';
import { profile } from './src/data/profile.js';

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

/** Injeta o conteúdo de src/data/profile.js no <noscript> (visível sem JavaScript). */
function staticProfile() {
  const html = `
      <main style="position:fixed;inset:0;overflow:auto;padding:24px;font-family:sans-serif;color:#d8d0b8;background:#1b1826;z-index:50">
        <h1>${esc(profile.name)}</h1>
        <p>${esc(profile.title)}</p>
        <p>${esc(profile.summary)}</p>
        <h2>Stack</h2>
        <ul>${profile.stacks.map((s) => `<li><strong>${esc(s.name)}</strong> — ${esc(s.description)}</li>`).join('')}</ul>
        <h2>Contato</h2>
        <ul>${profile.contacts.map((c) => `<li><a href="${esc(c.url)}" rel="noopener noreferrer" style="color:#35c4d8">${esc(c.name)}</a> — ${esc(c.handle)}</li>`).join('')}</ul>
        <p>Os projetos aparecem com JavaScript ativado; veja todos em <a href="https://github.com/perondi09?tab=repositories" rel="noopener noreferrer" style="color:#35c4d8">github.com/perondi09</a>.</p>
      </main>`;
  return {
    name: 'static-profile',
    transformIndexHtml: (page) => page.replace('<!--STATIC_PROFILE-->', html),
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/Portifolio/' : '/',
  plugins: [staticProfile()],
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Procedural scene tests render many full frames; give slow CI runners headroom.
    testTimeout: 30000,
  },
}));
