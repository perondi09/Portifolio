import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { profile } from '../../../../src/data/profile.ts';
import { installDialogDom } from '../../../helpers/dialogDom.ts';

let dom;
let createPanels;
let renderPanel;
let aboutContent;
let restContent;
beforeAll(async () => {
  dom = installDialogDom();
  ({ createPanels } = await import('../../../../src/ui/panel/panels.ts'));
  ({ renderPanel } = await import('../../../../src/ui/panel/panelView.ts'));
  ({ aboutContent, restContent } = await import('../../../../src/ui/panel/panelContent.ts'));
});

const paragraphs = (dialog) => dialog.querySelectorAll('.panel-desc');
const render = (content) => renderPanel(content).dialog;

describe('parágrafos da caixa', () => {
  it('uma lista vira um parágrafo por item, no mesmo estilo', () => {
    const content = restContent(profile);
    expect(paragraphs(render(content)).map((p) => p.text)).toEqual(content.description);
  });

  it('texto simples continua em um parágrafo só, e vazio em nenhum', () => {
    expect(paragraphs(render(aboutContent()))).toHaveLength(1);
    expect(paragraphs(render({ title: 'X', description: '' }))).toHaveLength(0);
  });
});

describe('texto escrito letra por letra', () => {
  const content = { title: 'X', description: ['abcd', 'efgh'], prompt: '', buttons: [] };
  const DELAY = 350;
  let box;
  let queue;
  const frame = (now) => queue.splice(0).forEach((fn) => fn(now));
  let raf;
  const dialog = () => dom.root.children.at(-1).firstElementChild;
  const untyped = () => paragraphs(dialog()).map((p) => p.querySelector('.is-untyped')?.text ?? '');

  beforeEach(() => {
    vi.useFakeTimers();
    raf = globalThis.requestAnimationFrame;
    queue = [];
    globalThis.requestAnimationFrame = (fn) => queue.push(fn);
    box = createPanels(dom.root, { animate: () => true });
    box.open(content);
  });
  afterEach(() => {
    box.close(false);
    globalThis.requestAnimationFrame = raf;
    vi.useRealTimers();
  });

  it('escreve um parágrafo depois do outro, com o texto inteiro sempre na página', () => {
    expect(untyped()).toEqual(['abcd', 'efgh']);
    frame(0);
    frame(DELAY + 22 * 2.5);
    expect(untyped()).toEqual(['cd', 'efgh']);
    frame(DELAY + 22 * 6.5);
    expect(untyped()).toEqual(['', 'gh']);
    expect(paragraphs(dialog()).map((p) => p.children.length)).toEqual([2, 2]);
  });

  it('Espaço completa os dois parágrafos sem fechar a caixa', () => {
    dom.press(' ');
    expect(untyped()).toEqual(['', '']);
    expect(paragraphs(dialog()).map((p) => p.text)).toEqual(['abcd', 'efgh']);
    expect(dialog().classList.contains('is-opening')).toBe(false);
    expect(box.isOpen()).toBe(true);
  });
});
