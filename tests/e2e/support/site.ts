import { test as base, expect } from '@playwright/test';
import { REPOS } from './repos.ts';
import type { Locator, Page } from '@playwright/test';

export { expect };

const API = 'https://api.github.com/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers': 'x-ratelimit-remaining, x-ratelimit-reset, link',
};
const FRAME_STEP_MS = 250;
const SETTLE_MS = 400; // a caixa ignora cliques nos primeiros instantes (src/ui/panel/pressGuard.ts)
const LONGEST_REACH_MS = 10_000; // a fogueira é a mais demorada: ele anda até ela e senta

/** O site visto por um visitante: teclas, cliques, toques e links; nada do código do jogo. */
class Site {
  readonly page: Page;
  readonly canvas: Locator;
  readonly box: Locator;
  readonly list: Locator;

  constructor(page: Page) {
    this.page = page;
    this.canvas = page.locator('#stage');
    this.box = page.getByRole('dialog');
    this.list = page.locator('#list-mode');
  }

  /**
   * Abre uma página nova no endereço e espera a resposta do GitHub, boa ou ruim: as duas põem links na seção de
   * projetos do modo lista, que está sempre no DOM. Depois disso, o tempo só anda com `pass`.
   */
  async open(address = '') {
    await this.page.goto('about:blank'); // mudar só o #link não recarregaria a página
    await this.page.goto(address);
    await expect(this.list.locator('.list-projects a').first()).toBeAttached();
    await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 1000));
  }

  /** Passa o tempo da página, quadro a quadro e sem esperar o relógio de verdade. */
  pass(ms: number) {
    return this.page.clock.runFor(ms);
  }

  /** Passa o tempo até a caixa abrir. */
  async waitForBox() {
    for (let t = 0; t < LONGEST_REACH_MS; t += FRAME_STEP_MS) {
      if (await this.box.count()) return;
      await this.pass(FRAME_STEP_MS);
    }
    await expect(this.box, 'a caixa deveria ter aberto').toBeVisible();
  }

  /** Interage com o objeto à frente do cavaleiro e espera a caixa abrir e assentar. */
  async interact() {
    await this.page.keyboard.press('e');
    await this.waitForBox();
    await this.pass(SETTLE_MS);
  }

  /** Link direto + interação. */
  async openBox(address: string) {
    await this.open(address);
    await this.interact();
  }
}

type Reply = { status: number; json?: unknown; headers?: Record<string, string> };
type Fixtures = { github: Reply; expectedErrors: RegExp | null; site: Site };

export const test = base.extend<Fixtures>({
  /** Resposta da API do GitHub (opções de `route.fulfill`); um grupo de testes troca com `test.use`. */
  github: [{ status: 200, json: REPOS }, { option: true }],

  /** Erros que o próprio teste provoca (expressão regular), para o resto continuar reprovando. */
  expectedErrors: [null, { option: true }],

  /** Todo teste também reprova por erro no console, bloqueio da CSP ou pedido a outro site. */
  site: async ({ context, page, baseURL, github, expectedErrors }, use) => {
    const problems: string[] = [];
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(API)) {
        const { headers, ...reply } = github;
        return route.fulfill({ ...reply, headers: { ...CORS, ...headers } });
      }
      if (new URL(url).origin === new URL(baseURL ?? '').origin) return route.continue();
      problems.push(`pedido a outro site: ${url}`);
      return route.abort();
    });
    page.on('pageerror', (error) => problems.push(`erro na página: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() !== 'error' || expectedErrors?.test(message.text())) return;
      problems.push(`console: ${message.text()}`);
    });
    await page.clock.install(); // o tempo da página passa a ser controlado pelo teste
    await use(new Site(page));
    expect(problems).toEqual([]);
  },
});
