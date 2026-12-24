# Portfólio jogável de Guilherme Perondi

![Guilherme Perondi, Engenheiro de Software: cavaleiro em pixel art ao lado da fogueira, com as relíquias de React, Node.js e AWS, ruínas, castelo e lua cheia ao fundo](public/og-image.png)

Um portfólio em forma de jogo 2D 8-bit de fantasia sombria: conduza um cavaleiro por três zonas e descubra tecnologias, projetos e contatos.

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
| Interagir     | `E`, `Enter` ou `Espaço` | Botão da manopla        |
| Pular o texto | `Espaço` ou clique       | Toque no painel         |
| Fechar painel | `Esc`                    | Botão de fechar         |
| Movimento     | Botão de pausa           | Botão de pausa          |
| Som           | Botão do alto-falante    | Botão do alto-falante   |
| Modo lista    | Botão "Modo lista"       | Botão "Modo lista"      |

Aproxime-se de um objeto e interaja: abre-se uma caixa de pedra com o texto e, quando houver, os links.

**Fogueira:** o cavaleiro senta, e a caixa abre com uma apresentação curta e o botão do LinkedIn. Ele continua sentado até você andar.

**Lápide:** explica o que é este portfólio.

**Projetos em destaque:** a caixa de cada túmulo tem uma página de detalhes, com uma captura em pixel art e um texto sobre o projeto. A caixa de cada relíquia lista até quatro projetos que usam aquela stack, com link para o GitHub.

**Idioma:** segue o navegador: português para quem usa português, inglês para os demais. O botão PT/EN troca os textos no jogo e no modo lista, e a escolha fica salva. O endereço com `?lang=en` ou `?lang=pt` abre direto naquele idioma.

**Movimento:** o botão de pausa congela o mundo inteiro; só o cavaleiro continua animado.

**Som:** desligado por padrão; ligado, toca fogueira, chuva, passos e pedra.

**Modo lista (acessibilidade):** o botão "Modo lista" mostra stacks, projetos e contatos como uma página comum, em texto. Os projetos começam pelos destaques e por mais seis; "Ver mais" mostra o restante, os forks ficam num grupo fechado e há um filtro por linguagem. Sem JavaScript, um `<noscript>` gerado no build apresenta o perfil, as stacks e os contatos.

### Links diretos

Um nome no fim do endereço abre o jogo com o cavaleiro já diante do objeto, por exemplo <https://perondi09.github.io/Portifolio/#beshuffle>. A caixa só abre quando a pessoa interage.

| Objeto                   | Links                                                          |
| ------------------------ | -------------------------------------------------------------- |
| Lápide                   | `#sobre`                                                       |
| Fogueira                 | `#fogueira`                                                    |
| Relíquias                | `#node`, `#typescript`, `#react`, `#csharp`, `#dotnet`, `#aws` |
| Projetos                 | `#beshuffle`, `#portifolio`                                    |
| Grimório "Mais projetos" | `#projetos`                                                    |
| Contatos                 | `#email`, `#linkedin`, `#github`, `#whatsapp`                  |

## O mundo

O cavaleiro atravessa três zonas, com câmera que o acompanha e fundo em parallax.

| Zona                        | O que tem                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Santuário das relíquias** | A lápide, a fogueira e uma relíquia sobre pedestal para cada stack: Node.js, TypeScript, React, C#, .NET e AWS.                                                    |
| **Catacumbas dos projetos** | Túmulos de herói gerados a partir dos repositórios reais do GitHub (via API). Os destaques são BeShuffle e Portifolio; o grimório "Mais projetos" leva aos demais. |
| **Torre do mensageiro**     | Os contatos: Email, LinkedIn, GitHub e WhatsApp.                                                                                                                   |

![Santuário das relíquias](docs/pixel-art/scenes/ruinas@4x.png)

![Catacumbas dos projetos](docs/pixel-art/scenes/catacumbas@4x.png)

![Torre do mensageiro](docs/pixel-art/scenes/torre@4x.png)

**Portas entre zonas.** Entre uma zona e outra há uma única porta aberta num muro de pedra: o cavaleiro entra no vão, some atrás da viga e reaparece do outro lado.

**Túmulos.** Projetos com demo publicada ganham velas acesas e um fogo-fátuo; os demais têm as velas apagadas.

| Túmulo sem demo                                                                 | Túmulo com demo                                                             | Fogo-fátuo                                                       | Grimório                                                     | Porta                                                             |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| ![Túmulo com velas apagadas](docs/pixel-art/props/hero_tomb/unlit/sheet@4x.png) | ![Túmulo com velas acesas](docs/pixel-art/props/hero_tomb/lit/sheet@4x.png) | ![Fogo-fátuo](docs/pixel-art/props/soul_wisp/drift/sheet@4x.png) | ![Grimório](docs/pixel-art/props/grimoire/glow/sheet@4x.png) | ![Porta aberta](docs/pixel-art/props/door_wall/open/sheet@4x.png) |

Para mudar os projetos em destaque, edite `featuredRepos` em [`src/data/profile.js`](src/data/profile.js), que guarda o conteúdo do jogo, do modo lista e do HTML estático (a versão em inglês fica em [`src/data/profile.en.js`](src/data/profile.en.js)):

```js
featuredRepos: Object.freeze(['BeShuffle', 'Portifolio']),
```

## Destaques técnicos

- **JavaScript puro + Vite**, sem framework de UI: o jogo roda em `<canvas>` e o restante (HUD, painéis, modo lista) é DOM.
- **Pixel art procedural em Canvas 2D:** sprites são grades de caracteres mapeadas para uma paleta fixa de 24 cores; as cenas são pintadas por código em 320×180.
- **Escala inteira** do mundo para a janela, mantendo os pixels nítidos.
- **Física com delta-time** (dt limitado, independente da taxa de quadros), **câmera com zona morta** e suavização, e **parallax** em camadas.
- **Cliente da API do GitHub** sem dependências: paginação, cache em `localStorage` por 10 minutos, uso da última lista salva quando a rede falha ("Mostrando dados salvos — GitHub indisponível") e **erros tipados** (`GitHubError`: limite de requisições, HTTP, rede, timeout, resposta inválida).
- **Diálogos acessíveis:** foco preso na caixa, `Esc` fecha e o foco volta ao elemento de origem.
- **Links verificados:** os endereços vindos do perfil e da API passam por `safeUrl` antes de virar link.
- **Dois idiomas sem biblioteca:** dicionários em `src/i18n`, com troca na hora, sem recarregar a página.
- **Movimento em três níveis:** completo; reduzido, que segue `prefers-reduced-motion` (sem parallax, relâmpago nem transições e com a chuva parada, mas com corvos e chamas vivos); e parado, pelo botão do jogo. A escolha no botão vale mais que a do sistema.
- **O cenário reage ao cavaleiro:** os corvos de enfeite levantam voo e voltam depois, a grama dobra e as poças ondulam. No movimento reduzido ficam só a grama e uma onda pequena.
- **Som gerado com WebAudio**, sem nenhum arquivo de áudio.
- **Funciona sem internet** depois da primeira visita, com um service worker próprio e sem biblioteca. Com internet, a página vem sempre da rede, então ninguém fica preso a uma versão antiga. Para desligar, mude `OFFLINE_ENABLED` em [`src/offline/config.js`](src/offline/config.js) e publique.
- **SEO e compartilhamento:** metadados Open Graph, sitemap, favicons, ícones do manifest e imagem social; as imagens saem da própria pixel art (`npm run build:meta`).

### Arquitetura

O `Game` orquestra o laço; cada responsabilidade tem seu módulo. Os objetos do mundo herdam de uma classe base `Interactable` (posição, alcance, rótulo, brilho), e cada tipo sobrescreve só o sprite, o desenho e a caixa que abre. Na caixa de mensagem, o conteúdo (`panelContent`, dados puros), o desenho (`panelView`) e o comportamento da janela (`panels`) ficam em módulos separados.

```text
src/engine    loop, câmera, parallax, entrada, física, viewport, movimento, som
              e escolhas salvas
src/game      Game (orquestrador), Knight, Rest (descanso na fogueira), RepoCatalog,
              entities/ (Interactable e subclasses por tipo), renderer, luz,
              links diretos e projetos por stack
src/ui        DOM: HUD, caixas de mensagem, modo lista e botão de idioma
src/art       paleta, sprites, cenas, capturas dos projetos e peças da interface
src/i18n      textos da interface em português e inglês
src/data      conteúdo (profile.js e profile.en.js), cliente da API do GitHub e
              limpeza dos dados que ela devolve
src/offline   abertura sem internet (service worker e seu registro)
src/styles    CSS da página, das caixas e da paleta
scripts       exportação da pixel art, ativos de SEO e geração do service worker
tests         testes (Vitest) de engine, jogo, arte, dados, idiomas e UI
e2e           testes no navegador (Playwright) contra o site de produção
preview       galeria de desenvolvimento (/preview/pixel-art.html)
docs          PNGs exportados e catálogo da pixel art
```

## Desenvolvimento

Requer Node.js 24 (`.nvmrc`).

```bash
npm ci
npm run dev
```

| Script               | O que faz                                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento                                               |
| `npm run build`      | Build de produção em `dist/`                                              |
| `npm run preview`    | Serve o build localmente                                                  |
| `npm test`           | Testes com Vitest                                                         |
| `npm run test:e2e`   | Gera o site e o testa no navegador, com Playwright                        |
| `npm run lint`       | ESLint e Stylelint                                                        |
| `npm run typecheck`  | Confere os tipos do JavaScript (JSDoc) com o TypeScript                   |
| `npm run format`     | Formata com Prettier                                                      |
| `npm run check`      | Lint, tipos, testes e build                                               |
| `npm run export:art` | Regenera os PNGs e o catálogo em `docs/pixel-art/`                        |
| `npm run build:meta` | Regenera favicons, manifest, imagem social, sitemap e robots em `public/` |

Os testes no navegador abrem o site de produção como um visitante, no computador e no celular, com os dados do GitHub trocados por dados fixos e sem acesso à internet. Usam o Edge já instalado; para usar o Chrome, defina `E2E_CHANNEL=chrome`.

### CI/CD

- **CI** (`ci.yml`, job "Lint, testes e build"): roda lint, tipos, testes, build e testes no navegador em cada PR e avisa, sem bloquear, sobre dependências vulneráveis. O Deploy usa o mesmo arquivo.
- **Deploy** (`deploy.yml`): a cada push em `main` (ou manualmente), roda a verificação e publica no GitHub Pages o mesmo site que passou nos testes.

### Fluxo de branches

`main` é produção e só recebe PRs com CI verde. As mudanças saem de branches curtas (`feat/*`, `fix/*`, `chore/*`, `docs/*`) e entram por PR; numa versão grande, elas se juntam antes numa branch `release/*`, mesclada em `main` no lançamento. Commits seguem Conventional Commits em português. Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

## Galeria de pixel art

Toda a arte é original, gerada por código e exportada em PNG (1x e @4x): frames, spritesheets, relíquias, props, cenas, capturas, peças da interface e paleta. Veja a galeria completa em [docs/pixel-art/README.md](docs/pixel-art/README.md).

| Retrato                                                                         | Cavaleiro andando                                             | Relíquia Node.js                                                  | Portal rúnico                                                              |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Retrato do cavaleiro](docs/pixel-art/portrait/portrait/estatico/sheet@4x.png) | ![Cavaleiro andando](docs/pixel-art/knight/walk/sheet@4x.png) | ![Relíquia Node.js](docs/pixel-art/relics/node/glow/sheet@4x.png) | ![Portal rúnico ativo](docs/pixel-art/props/rune_gate/active/sheet@4x.png) |

Pixel art por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Autor

**Guilherme Perondi**, Engenheiro de Software.

- LinkedIn: https://www.linkedin.com/in/guilherme-perondi/
- GitHub: https://github.com/perondi09
- Email: guilhermeperondi09@gmail.com
