# Portfólio jogável de Guilherme Perondi

Um portfólio jogável em pixel art 8-bit de fantasia sombria: conduza um cavaleiro por ruínas, catacumbas e uma torre para conhecer minhas tecnologias, projetos e contatos.

[![CI](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml)
[![Deploy](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml)
[![Pixel art: CC BY 4.0](https://img.shields.io/badge/pixel%20art-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

![Ruínas do Início](docs/pixel-art/scenes/ruinas@4x.png)

## Jogue agora

**https://perondi09.github.io/Portifolio/**

## Controles

| Ação | Teclado | Celular |
| --- | --- | --- |
| Andar | `←` `→` ou `A` `D` | Controles de toque na tela |
| Interagir | `E`, `Enter` ou `Espaço` | Botão de interação |
| Fechar painel | `Esc` | Botão de fechar |
| Modo lista | Alternância na interface | Alternância na interface |

O Modo lista apresenta o mesmo conteúdo em formato de página comum, para quem prefere ler sem jogar.

## Funcionalidades (v2)

Reescrita completa em andamento, com motor próprio em Canvas 2D e câmera que acompanha o cavaleiro por três zonas:

- **Ruínas do Início**: relíquias das stacks Node.js, TypeScript, React, C#, .NET e AWS.
- **Catacumbas dos Projetos**: um portal rúnico por repositório, carregado pela API do GitHub.
- **Torre do Mensageiro**: contatos e links.
- Controles de toque para celular e Modo lista.
- Pixel art original, gerada por código e exportada em PNG para reuso.

## Stack

- [Vite](https://vite.dev/) e JavaScript (ES modules)
- Canvas 2D (motor próprio, sem frameworks)
- Vitest, ESLint, Stylelint e Prettier
- GitHub Actions (CI e deploy) e GitHub Pages

## Arquitetura

```text
src/engine    motor do jogo (loop, câmera, entrada, colisão)
src/game      regras e zonas do jogo (cavaleiro, relíquias, portais)
src/ui        interface em DOM (painéis, modo lista, controles de toque)
src/art       sprites, paleta e cenas pintadas por código
src/data      conteúdo (stacks, contatos) e acesso à API do GitHub
scripts       utilitários, como a exportação da pixel art
docs/pixel-art  PNGs exportados e catálogo de frames e props
```

## Desenvolvimento

Requer Node.js 24 (`.nvmrc`).

```bash
npm ci
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` | ESLint e Stylelint |
| `npm test` | Testes com Vitest |
| `npm run format` | Formata com Prettier |
| `npm run check` | Lint, testes e build |
| `npm run export:art` | Regenera os PNGs em `docs/pixel-art/` |

## Pixel art

Todos os frames, props, relíquias e cenas estão separados, em 1x e @4x, para você ver e reutilizar. Veja o catálogo completo em [docs/pixel-art/README.md](docs/pixel-art/README.md).

| Cavaleiro andando | Relíquia Node.js | Portal rúnico |
| --- | --- | --- |
| ![Cavaleiro andando](docs/pixel-art/knight/walk/sheet@4x.png) | ![Relíquia Node.js](docs/pixel-art/relics/node/glow/sheet@4x.png) | ![Portal rúnico ativo](docs/pixel-art/props/rune_gate/active/sheet@4x.png) |

![Catacumbas dos Projetos](docs/pixel-art/scenes/catacumbas@4x.png)

Pixel art por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Fluxo de branches e CI/CD

GitHub Flow: `main` é produção e só recebe PRs com CI verde; o trabalho acontece em branches curtas (`feat/*`, `fix/*`, `chore/*`, `docs/*`). Durante a v2, `release/v2` integra as features antes de entrar em `main`. Commits seguem Conventional Commits em português.

- **CI** (`ci.yml`): lint, testes e build em cada PR e push em `main` e `release/**`.
- **Deploy** (`deploy.yml`): a cada push em `main`, manualmente e toda segunda-feira, publicando no GitHub Pages (a rebuild semanal atualiza os dados dos repositórios).

Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

## Autor

Guilherme Perondi

- LinkedIn: https://www.linkedin.com/in/guilherme-perondi/
- GitHub: https://github.com/perondi09
