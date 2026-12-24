import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { transformWithOxc } from 'vite';
import type { Plugin } from 'vite';
import { OFFLINE_ENABLED } from '../../src/offline/config.ts';

export type SiteFile = { path: string; bytes: Uint8Array };

/** O endereço perondi09.github.io é dividido com outros projetos: só os caches com este nome são nossos. */
const CACHE_PREFIX = 'perondi-portifolio:';
/** Só robôs e redes sociais usam estes; a fonte .woff é reserva da .woff2. */
const NOT_OFFLINE = /^(sw\.js|og-image\.png|robots\.txt|sitemap\.xml)$|\.(map|woff)$/;

/** O service worker é publicado como JavaScript puro, fora do pacote do jogo: aqui só os tipos saem. */
async function compile(name: string) {
  const code = readFileSync(new URL(`../../src/offline/${name}`, import.meta.url), 'utf8');
  return (await transformWithOxc(code, name)).code;
}
const WORKER = await compile('sw.ts');
const KILL_WORKER = await compile('sw-off.ts');

const constant = (name: string, value: unknown): string => `const ${name} = ${JSON.stringify(value)};\n`;
const sha256 = (data: Uint8Array): string => createHash('sha256').update(data).digest('base64');

export const listFiles = (paths: string[]): string[] => paths.filter((path) => !NOT_OFFLINE.test(path));

/** Código do service worker para estes arquivos; a versão muda só quando o conteúdo de algum muda. */
export function offlineWorker(files: SiteFile[]) {
  const entries = files
    .map(({ path, bytes }) => ({
      path: path === 'index.html' ? './' : path,
      integrity: `sha256-${sha256(bytes)}`,
    }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  const version = createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0, 12);
  return (
    constant('CACHE_PREFIX', CACHE_PREFIX) +
    constant('VERSION', version) +
    constant('FILES', entries) +
    WORKER
  );
}

export const killWorker = () => constant('CACHE_PREFIX', CACHE_PREFIX) + KILL_WORKER;

/** Escreve sw.js no fim do build, a partir dos arquivos já prontos no disco. */
export function offlineSupport({ enabled = OFFLINE_ENABLED } = {}): Plugin {
  let outDir: string;
  const read = () => {
    const paths = readdirSync(outDir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        join(entry.parentPath, entry.name)
          .slice(outDir.length + 1)
          .replaceAll('\\', '/'),
      );
    return listFiles(paths).map((path) => ({ path, bytes: readFileSync(join(outDir, path)) }));
  };
  return {
    name: 'offline-support',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      writeFileSync(join(outDir, 'sw.js'), enabled ? offlineWorker(read()) : killWorker());
    },
  };
}
