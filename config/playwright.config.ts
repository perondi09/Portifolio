import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** Porta só destes testes: não disputa com o `npm run dev` (5173) nem com o `npm run preview` (4173). */
const PORT = 4319;
const BASE = '/Portifolio/';
const url = `http://127.0.0.1:${PORT}${BASE}`;
const isCI = Boolean(process.env.CI);

/**
 * Testes no navegador, contra o site de produção que está em `dist/`.
 * No computador usa o Edge já instalado, sem baixar nada (`E2E_CHANNEL=chrome` troca); o CI instala só o Chromium.
 */
export default defineConfig({
  testDir: '../tests/e2e',
  outputDir: '../test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  use: {
    baseURL: url,
    channel: isCI ? undefined : (process.env.E2E_CHANNEL ?? 'msedge'),
    viewport: { width: 1280, height: 720 },
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // sem animação de abertura nem texto letra por letra; o teste do toque duplo liga o movimento
    contextOptions: { reducedMotion: 'reduce' },
    serviceWorkers: 'block', // só o teste sem internet usa
    trace: 'on-first-retry', // no computador: `npm run test:e2e -- --trace on`
    // nenhum nome de site é resolvido: mesmo o que escapar das rotas não sai do computador
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] },
  },
  webServer: {
    // o preview do Vite não usa o `base` do build sozinho
    command: `npx vite preview --base ${BASE} --host 127.0.0.1 --port ${PORT} --strictPort`,
    cwd: ROOT,
    url,
    reuseExistingServer: false,
  },
});
