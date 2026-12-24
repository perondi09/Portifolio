# Contribuindo

Obrigado por querer ajudar! Este guia descreve como trabalhar no portfólio.

## Modelo de branches (GitHub Flow)

- `main`: produção. Protegida; só recebe mudanças via Pull Request com CI verde. Cada push em `main` publica o site no GitHub Pages.
- Branches curtas a partir de `main` (ou de `release/v2` durante a reescrita v2):
  - `feat/*` para funcionalidades
  - `fix/*` para correções
  - `chore/*` para tooling, dependências e manutenção
  - `docs/*` para documentação
- `release/v2`: branch de integração da reescrita v2. Os PRs de feature entram nela e ela é mesclada em `main` no lançamento.

Exemplos: `feat/zona-catacumbas`, `fix/colisao-torre`, `chore/atualiza-vite`, `docs/readme-pixel-art`.

## Commits (Conventional Commits, em português)

Formato: `tipo(escopo opcional): descrição no imperativo`.

```text
feat(engine): adiciona câmera que segue o cavaleiro
fix(ui): corrige foco do modo lista no teclado
chore(deps): atualiza vite para 8.4.5
docs: explica como regenerar a pixel art
test(game): cobre colisão com relíquias
```

Tipos usados: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `ci`, `perf`.

## Fluxo de PR

1. Crie a branch a partir de `main` (ou `release/v2`).
2. Faça commits pequenos e focados.
3. Rode `npm run check` localmente.
4. Abra o PR preenchendo o template; anexe screenshots se a mudança for visual.
5. Aguarde o CI (lint, testes, build e testes no navegador) ficar verde.
6. Depois do merge, apague a branch.

## Rodando localmente

Requer Node.js 24 (veja `.nvmrc`).

```bash
npm ci
npm run dev        # servidor de desenvolvimento
npm run check      # lint + tipos + testes + build
npm run test:e2e   # build + testes no navegador (usa o Edge; E2E_CHANNEL=chrome troca)
```

Outros scripts: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run preview`, `npm run format`.

## Regenerando a pixel art

Os sprites e cenas são gerados por código (`src/art`). Depois de alterar sprites, paleta ou cenas:

```bash
npm run export:art
```

Isso atualiza os PNGs e o `README.md` em `docs/pixel-art/`. Inclua os arquivos gerados no mesmo PR.

## Segurança

Nunca comite segredos, tokens ou arquivos `.env`.
