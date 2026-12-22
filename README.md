# Portfólio jogável de Guilherme Perondi

![Portfólio jogável: cavaleiro em pixel art 8-bit de fantasia sombria](public/og-image.png)

Um portfólio jogável em pixel art 8-bit de fantasia sombria: conduza um cavaleiro por ruínas, catacumbas e uma torre para conhecer minhas tecnologias, projetos e contatos.

[![CI](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/ci.yml)
[![Deploy](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml)
[![Pixel art: CC BY 4.0](https://img.shields.io/badge/pixel%20art-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

## Jogue agora

**https://perondi09.github.io/Portifolio/**

## O jogo

O cavaleiro atravessa três zonas, com câmera que o acompanha e fundo em parallax:

| Zona | O que tem |
| --- | --- |
| **Santuário das relíquias** | Uma relíquia sobre pedestal para cada stack: Node.js, TypeScript, React, C#, .NET e AWS. |
| **Catacumbas dos projetos** | Os projetos em destaque, cada um em um túmulo de herói; o grimório "Mais projetos" leva a todos os repositórios. |
| **Torre do mensageiro** | Os contatos: Email, LinkedIn, GitHub e WhatsApp. |

![Santuário das relíquias](docs/pixel-art/scenes/ruinas@4x.png)

![Catacumbas dos projetos](docs/pixel-art/scenes/catacumbas@4x.png)

![Torre do mensageiro](docs/pixel-art/scenes/torre@4x.png)

### Portas entre zonas

Entre uma zona e outra há uma única porta aberta num muro de pedra. O cavaleiro entra na sala, a tela escurece e ele sai pela mesma porta do outro lado.

### Projetos nas catacumbas

Os repositórios vêm da API pública do GitHub. Os destaques viram túmulos de herói; quando o projeto tem demo publicada, o túmulo ganha velas acesas e um fogo-fátuo. Os demais ficam atrás do grimório "Mais projetos".

| Túmulo sem demo | Túmulo com demo | Fogo-fátuo | Grimório | Porta |
| --- | --- | --- | --- | --- |
| ![Túmulo com velas apagadas](docs/pixel-art/props/hero_tomb/unlit/sheet@4x.png) | ![Túmulo com velas acesas](docs/pixel-art/props/hero_tomb/lit/sheet@4x.png) | ![Fogo-fátuo](docs/pixel-art/props/soul_wisp/drift/sheet@4x.png) | ![Grimório](docs/pixel-art/props/grimoire/glow/sheet@4x.png) | ![Porta aberta](docs/pixel-art/props/door_wall/open/sheet@4x.png) |

Ao interagir com uma relíquia, um túmulo, o grimório ou um contato, abre-se um painel temático (moldura de pedra e ferro) com os detalhes e o link de saída.

## Controles

| Ação | Teclado | Celular |
| --- | --- | --- |
| Andar | `←` `→` ou `A` `D` | Botões de toque na tela |
| Interagir | `E`, `Enter` ou `Espaço` | Botão de interação |
| Fechar painel | `Esc` | Botão de fechar |
| Modo lista | Botão "Modo lista" | Botão "Modo lista" |

## Modo lista e sem JavaScript

O **Modo lista** mostra o mesmo conteúdo como uma página comum, para quem prefere ler sem jogar: stacks, contatos e todos os repositórios, com os destaques primeiro (na ordem configurada). Sem JavaScript, um `<noscript>` gerado no build apresenta o perfil estático.

## Acessibilidade

- Jogo inteiro jogável pelo teclado; no celular, controles de toque com rótulos acessíveis.
- Painéis são diálogos com foco preso, fecham com `Esc` e devolvem o foco ao elemento de origem.
- `prefers-reduced-motion`: sem parallax, câmera sem suavização e cena da torre estática.
- O Modo lista é a alternativa completa em texto.

## Como alterar os projetos em destaque

Edite `featuredRepos` em [`src/data/profile.js`](src/data/profile.js): é a lista de nomes de repositórios do GitHub (sem diferenciar maiúsculas), na ordem em que aparecem como túmulos.

```js
featuredRepos: Object.freeze(['BeShuffle', 'Portifolio']),
```

Stacks e contatos ficam no mesmo arquivo, que é a fonte única do conteúdo (jogo, modo lista e HTML estático).

## API do GitHub: cache e limite de requisições

- A lista é buscada em tempo de execução e guardada em `sessionStorage` por 10 minutos, evitando requisições repetidas.
- Se a rede falhar mas houver cache antigo, o jogo usa os dados salvos e avisa: "Mostrando dados salvos — GitHub indisponível".
- Se não houver cache e a API falhar, as catacumbas mostram a mensagem de erro com o link "Ver repositórios no GitHub". Ao atingir o limite da API, a mensagem informa o horário em que ele é liberado.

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
| `npm run format` | Formata com Prettier |
| `npm test` | Testes com Vitest |
| `npm run check` | Lint, testes e build |
| `npm run export:art` | Regenera os PNGs e o catálogo em `docs/pixel-art/` |
| `npm run build:meta` | Regenera favicons, ícones do manifest e a imagem social em `public/` |

### Arquitetura

```text
src/engine    loop, câmera, parallax, entrada, física e colisão
src/game      jogo, zonas, interações, túmulos em destaque e transição de portas
src/ui        DOM: HUD, painéis temáticos e modo lista
src/art       paleta, sprites e cenas pintadas por código
src/data      conteúdo (profile.js) e cliente da API do GitHub
scripts       exportação da pixel art e ativos de SEO
preview       galeria de desenvolvimento (/preview/pixel-art.html)
docs/pixel-art  PNGs exportados e catálogo
```

## Fluxo de branches e CI/CD

`main` é produção e só recebe PRs com CI verde. Durante a v2 o fluxo é `main` ← `release/v2` ← `feat/*`: as features entram em `release/v2` por PRs com squash, e `release/v2` é mesclada em `main` no lançamento. Commits seguem Conventional Commits em português. Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

- **CI** (`ci.yml`): lint, testes e build em cada PR e push em `main` e `release/**`.
- **Deploy** (`deploy.yml`): publica no GitHub Pages via GitHub Actions a cada push em `main`, manualmente e toda segunda-feira (a rebuild semanal atualiza os dados estáticos).

## Pixel art

Toda a arte é original, gerada por código e exportada em PNG (1x e @4x) para reuso: frames, spritesheets, relíquias, props, cenas e paleta. Veja a galeria completa em [docs/pixel-art/README.md](docs/pixel-art/README.md). Em desenvolvimento, a prévia animada fica em `/preview/pixel-art.html`.

| Retrato | Cavaleiro andando | Relíquia Node.js | Portal rúnico |
| --- | --- | --- | --- |
| ![Retrato do cavaleiro](docs/pixel-art/portrait/portrait/estatico/sheet@4x.png) | ![Cavaleiro andando](docs/pixel-art/knight/walk/sheet@4x.png) | ![Relíquia Node.js](docs/pixel-art/relics/node/glow/sheet@4x.png) | ![Portal rúnico ativo](docs/pixel-art/props/rune_gate/active/sheet@4x.png) |

Pixel art por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Autor

Guilherme Perondi

- LinkedIn: https://www.linkedin.com/in/guilherme-perondi/
- GitHub: https://github.com/perondi09
