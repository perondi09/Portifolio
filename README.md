# Portfólio jogável de Guilherme Perondi

![Portfólio jogável: cavaleiro em pixel art 8-bit de fantasia sombria](public/og-image.png)

Um portfólio em forma de jogo 2D 8-bit de fantasia sombria: conduza um cavaleiro por três zonas e descubra tecnologias, projetos e contatos.

[![CI](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml)
[![Deploy](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml)
[![Pixel art: CC BY 4.0](https://img.shields.io/badge/pixel%20art-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

**Jogue agora: https://perondi09.github.io/Portifolio/**

## Sumário

- [Como jogar](#como-jogar)
- [O mundo](#o-mundo)
- [Destaques técnicos](#destaques-técnicos)
- [Desenvolvimento](#desenvolvimento)
- [Galeria de pixel art](#galeria-de-pixel-art)
- [Autor](#autor)

## Como jogar

| Ação          | Teclado                  | Celular                 |
| ------------- | ------------------------ | ----------------------- |
| Andar         | `←` `→` ou `A` `D`       | Botões de toque na tela |
| Interagir     | `E`, `Enter` ou `Espaço` | Botão de interação      |
| Fechar painel | `Esc`                    | Botão de fechar         |
| Modo lista    | Botão "Modo lista"       | Botão "Modo lista"      |

Aproxime-se de um objeto e interaja: abre-se um painel temático (moldura de pedra e ferro) com os detalhes e o link de saída.

**Modo lista (acessibilidade):** o botão "Modo lista" mostra o mesmo conteúdo como uma página comum, em texto: stacks, contatos e todos os repositórios, com os destaques primeiro. Sem JavaScript, um `<noscript>` gerado no build apresenta o perfil estático.

## O mundo

O cavaleiro atravessa três zonas, com câmera que o acompanha e fundo em parallax.

| Zona                        | O que tem                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Santuário das relíquias** | Uma relíquia sobre pedestal para cada stack: Node.js, TypeScript, React, C#, .NET e AWS.                                                                           |
| **Catacumbas dos projetos** | Túmulos de herói gerados a partir dos repositórios reais do GitHub (via API). Os destaques são BeShuffle e Portifolio; o grimório "Mais projetos" leva aos demais. |
| **Torre do mensageiro**     | Os contatos: Email, LinkedIn, GitHub e WhatsApp.                                                                                                                   |

![Santuário das relíquias](docs/pixel-art/scenes/ruinas@4x.png)

![Catacumbas dos projetos](docs/pixel-art/scenes/catacumbas@4x.png)

![Torre do mensageiro](docs/pixel-art/scenes/torre@4x.png)

**Portas entre zonas.** Entre uma zona e outra há uma única porta aberta num muro de pedra: o cavaleiro entra na sala, a tela escurece e ele sai pela mesma porta do outro lado.

**Túmulos.** Projetos com demo publicada ganham velas acesas e um fogo-fátuo; os demais têm as velas apagadas.

| Túmulo sem demo                                                                 | Túmulo com demo                                                             | Fogo-fátuo                                                       | Grimório                                                     | Porta                                                             |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| ![Túmulo com velas apagadas](docs/pixel-art/props/hero_tomb/unlit/sheet@4x.png) | ![Túmulo com velas acesas](docs/pixel-art/props/hero_tomb/lit/sheet@4x.png) | ![Fogo-fátuo](docs/pixel-art/props/soul_wisp/drift/sheet@4x.png) | ![Grimório](docs/pixel-art/props/grimoire/glow/sheet@4x.png) | ![Porta aberta](docs/pixel-art/props/door_wall/open/sheet@4x.png) |

Para mudar os projetos em destaque, edite `featuredRepos` em [`src/data/profile.js`](src/data/profile.js), que é a fonte única do conteúdo (jogo, modo lista e HTML estático):

```js
featuredRepos: Object.freeze(['BeShuffle', 'Portifolio']),
```

## Destaques técnicos

- **JavaScript puro + Vite**, sem framework de UI: o jogo roda em `<canvas>` e o restante (HUD, painéis, modo lista) é DOM.
- **Pixel art procedural em Canvas 2D:** sprites são grades de caracteres mapeadas para uma paleta fixa de 25 cores; as cenas são pintadas por código em 320×180.
- **Escala inteira** do mundo para a janela, mantendo os pixels nítidos.
- **Física com delta-time** (dt limitado, independente da taxa de quadros), **câmera com zona morta** e suavização, e **parallax** em camadas.
- **Cliente da API do GitHub** sem dependências: paginação, cache em `sessionStorage` por 10 minutos, uso de dados salvos quando a rede falha ("Mostrando dados salvos — GitHub indisponível") e **erros tipados** (`GitHubError`: limite de requisições, HTTP, rede, timeout, resposta inválida).
- **Diálogos acessíveis:** foco preso no painel, `Esc` fecha, o foco volta ao elemento de origem, e links externos passam por `safeUrl`.
- **`prefers-reduced-motion`:** sem parallax, câmera sem suavização e cena da torre estática.
- **SEO e compartilhamento:** metadados Open Graph, favicons, ícones do manifest e imagem social gerados a partir da própria pixel art (`npm run build:meta`).

### Arquitetura

O `Game` orquestra o laço; cada responsabilidade tem seu módulo. Os objetos do mundo herdam de uma classe base `Interactable` (posição, alcance, rótulo, brilho), e cada tipo sobrescreve só o sprite, o desenho e o painel que abre.

```text
src/engine    loop, câmera, parallax, entrada, física, colisão e viewport
src/game      Game (orquestrador), Knight, RepoCatalog, InteractionTimer,
              entities/ (Interactable e subclasses por tipo), renderer, portas
src/ui        DOM: HUD, painéis temáticos e modo lista
src/art       paleta, sprites e cenas pintadas por código
src/data      conteúdo (profile.js) e cliente da API do GitHub
scripts       exportação da pixel art e ativos de SEO
tests         testes (Vitest) de engine, jogo, arte, dados e UI
preview       galeria de desenvolvimento (/preview/pixel-art.html)
docs          PNGs exportados e catálogo da pixel art
```

## Desenvolvimento

Requer Node.js 24 (`.nvmrc`).

```bash
npm ci
npm run dev
```

| Script               | O que faz                                                            |
| -------------------- | -------------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento                                          |
| `npm run build`      | Build de produção em `dist/`                                         |
| `npm run preview`    | Serve o build localmente                                             |
| `npm test`           | Testes com Vitest                                                    |
| `npm run lint`       | ESLint e Stylelint                                                   |
| `npm run format`     | Formata com Prettier                                                 |
| `npm run check`      | Lint, testes e build                                                 |
| `npm run export:art` | Regenera os PNGs e o catálogo em `docs/pixel-art/`                   |
| `npm run build:meta` | Regenera favicons, ícones do manifest e a imagem social em `public/` |

### CI/CD

- **CI** (`ci.yml`, job "Lint, testes e build"): roda lint, testes e build em cada PR e em pushes para `main` e `release/**`.
- **Deploy** (`deploy.yml`): publica no GitHub Pages via GitHub Actions a cada push em `main`, manualmente e toda segunda-feira (a reconstrução semanal atualiza os dados estáticos).

### Fluxo de branches

`main` é produção e só recebe PRs com CI verde. O fluxo é `main` ← `release/*` ← `feat/*` e `fix/*`: as mudanças entram na branch de release por PRs com squash, e a release é mesclada em `main` no lançamento. Commits seguem Conventional Commits em português. Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

## Galeria de pixel art

Toda a arte é original, gerada por código e exportada em PNG (1x e @4x): frames, spritesheets, relíquias, props, cenas e paleta. Veja a galeria completa em [docs/pixel-art/README.md](docs/pixel-art/README.md).

| Retrato                                                                         | Cavaleiro andando                                             | Relíquia Node.js                                                  | Portal rúnico                                                              |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Retrato do cavaleiro](docs/pixel-art/portrait/portrait/estatico/sheet@4x.png) | ![Cavaleiro andando](docs/pixel-art/knight/walk/sheet@4x.png) | ![Relíquia Node.js](docs/pixel-art/relics/node/glow/sheet@4x.png) | ![Portal rúnico ativo](docs/pixel-art/props/rune_gate/active/sheet@4x.png) |

Pixel art por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Autor

**Guilherme Perondi**, Engenheiro de Software.

- LinkedIn: https://www.linkedin.com/in/guilherme-perondi/
- GitHub: https://github.com/perondi09
- Email: guilhermeperondi09@gmail.com
