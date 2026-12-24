# Portfólio jogável de Guilherme Perondi

![Guilherme Perondi, Engenheiro de Software: cavaleiro em pixel art ao lado da fogueira, com as relíquias de React, Node.js e AWS, ruínas, castelo e lua cheia ao fundo](public/og-image.png)

Um portfólio em forma de jogo 2D em pixel art: conduza um cavaleiro por três zonas de fantasia sombria e conheça minhas tecnologias, projetos e contatos. Funciona no computador e no celular, em português e inglês.

**Jogue agora: https://perondi09.github.io/Portifolio/**

![O cavaleiro corre pelo santuário, um corvo levanta voo e ele atravessa a porta para as catacumbas](docs/previews/corrida.gif)

[![Deploy](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/perondi09/Portifolio/actions/workflows/deploy.yml)
[![Código: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue.svg)](LICENSE)
[![Pixel art: CC BY 4.0](https://img.shields.io/badge/pixel%20art-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

## Sumário

- [O mundo](#o-mundo)
- [Funcionalidades](#funcionalidades)
- [Como jogar](#como-jogar)
- [Por dentro do código](#por-dentro-do-código)
- [Desenvolvimento](#desenvolvimento)
- [Galeria de pixel art](#galeria-de-pixel-art)
- [Licença](#licença)
- [Autor](#autor)

## O mundo

**Santuário das relíquias.** A fogueira, a lápide que explica o portfólio e uma relíquia para cada stack: Node.js, TypeScript, React, C#, .NET e AWS.

![Santuário das relíquias: o cavaleiro diante da lápide, com a fogueira, as relíquias, o castelo e a lua](docs/previews/santuario.png)

**Catacumbas dos projetos.** Os túmulos de BeShuffle e Portifolio, com dados reais do GitHub, e o grimório "Mais projetos", que leva aos demais. Projetos com site publicado têm velas acesas.

![Catacumbas dos projetos: o cavaleiro diante do túmulo do BeShuffle, ao lado da porta de pedra](docs/previews/catacumbas.png)

**Torre do mensageiro.** Os contatos: Email, LinkedIn, GitHub e WhatsApp.

![Torre do mensageiro: chuva, corvos e o cavaleiro diante do estandarte do LinkedIn](docs/previews/torre.png)

## Funcionalidades

- **Corrida:** depois de 1 segundo na mesma direção, o cavaleiro corre e só para quando você solta o botão, mesmo ao atravessar as portas.
- **Mundo que reage:** corvos levantam voo, a grama dobra e as poças ondulam quando ele passa.
- **Descanso na fogueira:** ele se senta, e a caixa mostra uma apresentação curta com o link do LinkedIn.
- **Detalhes dos projetos:** cada túmulo tem uma página com uma captura em pixel art e um texto sobre o projeto. Cada relíquia lista até quatro projetos que usam aquela stack.
- **Português e inglês:** o site segue o idioma do navegador, e o botão PT/EN troca na hora e guarda a escolha.
- **Modo lista:** stacks, projetos e contatos em uma página comum, com filtro por linguagem.
- **Som e movimento:** o som começa desligado. O botão de pausa congela o mundo, menos o cavaleiro.
- **Sem internet:** depois da primeira visita, o site abre mesmo sem conexão.

| Detalhes do projeto                                                                                        | Versão em inglês                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| ![Caixa de pedra com a captura em pixel art e o texto do BeShuffle](docs/previews/detalhes-do-projeto.png) | ![Caixa da fogueira em inglês, com a apresentação e o botão Open LinkedIn](docs/previews/ingles.png) |

| Modo lista                                                                                                       | No celular                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ![Modo lista com as seis stacks, seus textos e o filtro de projetos por linguagem](docs/previews/modo-lista.png) | <img src="docs/previews/celular.png" width="200" alt="Celular em pé com a caixa da lápide no meio da tela e os botões de toque embaixo"> |

## Como jogar

| Ação                      | Teclado                   | Celular                       |
| ------------------------- | ------------------------- | ----------------------------- |
| Andar e correr            | Segure `←` `→` ou `A` `D` | Segure os botões de seta      |
| Interagir                 | `E`, `Enter` ou `Espaço`  | Botão da manopla              |
| Pular a animação do texto | `Espaço` ou clique        | Toque na caixa                |
| Fechar a caixa            | `Esc`                     | Botão de fechar ou toque fora |

Som, movimento, idioma e modo lista ficam nos botões do topo.

### Links diretos

Um nome no fim do endereço abre o jogo com o cavaleiro já diante do objeto, por exemplo <https://perondi09.github.io/Portifolio/#beshuffle>. Some `?lang=en` ou `?lang=pt` antes do `#` para escolher o idioma.

| Objeto                   | Links                                                          |
| ------------------------ | -------------------------------------------------------------- |
| Lápide                   | `#sobre`, `#about`                                             |
| Fogueira                 | `#fogueira`, `#bonfire`                                        |
| Relíquias                | `#node`, `#typescript`, `#react`, `#csharp`, `#dotnet`, `#aws` |
| Projetos                 | `#beshuffle`, `#portifolio`                                    |
| Grimório "Mais projetos" | `#projetos`, `#projects`                                       |
| Contatos                 | `#email`, `#linkedin`, `#github`, `#whatsapp`                  |

## Por dentro do código

- **JavaScript puro e Vite**, sem framework: o jogo roda em `<canvas>`; botões, caixas e modo lista são DOM. Os tipos são conferidos pelo TypeScript em modo `strict`, a partir de JSDoc.
- **Pixel art feita por código:** sprites são grades de caracteres sobre uma paleta fixa de 24 cores, e as cenas são pintadas em 320×180, em escala inteira para manter os pixels nítidos.
- **Movimento independente da taxa de quadros**, câmera com zona morta e parallax em camadas.
- **API do GitHub:** paginação, cache de 10 minutos, avisos de limite e uso da última lista salva quando a rede falha.
- **Som gerado com WebAudio**, sem arquivos de áudio.
- **Offline:** um service worker próprio, sem biblioteca, que busca primeiro na rede para ninguém ficar preso a uma versão antiga. Para desligar, mude `OFFLINE_ENABLED` para `false` em [`src/offline/config.js`](src/offline/config.js) e publique.
- **Acessibilidade:** foco preso na caixa e devolvido ao fechar, uso completo pelo teclado, modo lista em texto e respeito a `prefers-reduced-motion`. Sem JavaScript, a página ainda mostra perfil, stacks e contatos.
- **Segurança:** CSP que só permite conexão com o próprio site e a API do GitHub, links externos validados e ações do GitHub fixadas por SHA.
- **Compartilhamento:** Open Graph, sitemap, ícones e imagem social gerados da própria pixel art.

O conteúdo fica em [`src/data/profile.js`](src/data/profile.js), com a versão em inglês em [`src/data/profile.en.js`](src/data/profile.en.js). Para trocar os projetos em destaque, edite `featuredRepos`.

### Arquitetura

O `Game` orquestra o laço; cada responsabilidade tem seu módulo. Os objetos do mundo herdam de uma classe base `Interactable` (posição, alcance, rótulo, brilho), e cada tipo sobrescreve só o sprite, o desenho e a caixa que abre. Na caixa de mensagem, o conteúdo (`panelContent`, dados puros), o desenho (`panelView`) e o comportamento da janela (`panels`) ficam em módulos separados.

```text
src/
  game/       Game.js (orquestrador) e, por assunto:
    knight/     movimento, corrida, poeira e descanso na fogueira
    world/      objetos em cena, reações do mundo e links diretos
    entities/   Interactable e uma subclasse por tipo de objeto
    projects/   repositórios, destaques e projetos por stack
    rendering/  desenho das camadas, luz e textos do mundo
  ui/         DOM: panel/ (caixas), list/ (modo lista), hud/ e shared/
  engine/     loop, câmera, parallax, entrada, física, som e escolhas salvas
  art/        paleta, sprites, cenas, capturas dos projetos e peças da interface
  data/       conteúdo do portfólio e cliente da API do GitHub
  i18n/       textos da interface em português e inglês
  offline/    abertura sem internet (service worker e seu registro)
  styles/     CSS da página, das caixas e da paleta
tests/
  unit/       testes com Vitest, nas mesmas pastas de src/
  e2e/        testes no navegador com Playwright, contra o site de produção
  helpers/    DOM, jogo e armazenamento simulados
scripts/
  art/        exportação da pixel art, ícones e imagem social
  build/      geração do service worker no build
tools/gallery galeria interativa da arte (/tools/gallery/ no servidor local)
config/       TypeScript (um projeto por ambiente) e Playwright
docs/         prévias deste README e catálogo da pixel art
public/       ícones, manifest, imagem social, sitemap e robots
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

- **CI** (`ci.yml`): em cada PR, roda lint, tipos, testes, build e testes no navegador. Dependências vulneráveis geram um aviso, sem bloquear.
- **Deploy** (`deploy.yml`): a cada push em `main` (ou manualmente), repete a verificação e publica no GitHub Pages o mesmo site que passou nos testes.

### Fluxo de branches

`main` é produção e só recebe PRs com CI verde. As mudanças saem de branches curtas (`feat/*`, `fix/*`, `chore/*`, `docs/*`) e entram por PR; numa versão grande, elas se juntam antes numa branch `release/*`, mesclada em `main` no lançamento. Commits seguem Conventional Commits em português. Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

## Galeria de pixel art

Toda a arte é original, gerada por código e exportada em PNG. Veja tudo em [docs/pixel-art/README.md](docs/pixel-art/README.md).

| Correndo                                                           | Descansando                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| ![Quadros do cavaleiro correndo](docs/pixel-art/knight/run@4x.png) | ![Quadros do cavaleiro sentado](docs/pixel-art/knight/rest@4x.png) |

| Retrato                                                          | Corvo levantando voo                                                         | Túmulo com velas acesas                                                          |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![Retrato do cavaleiro](docs/pixel-art/portrait/portrait@4x.png) | ![Quadros do corvo levantando voo](docs/pixel-art/props/crow_takeoff@4x.png) | ![Quadros do túmulo com velas acesas](docs/pixel-art/props/hero_tomb-lit@4x.png) |

## Licença

- **Código:** [MIT](LICENSE), livre para usar e modificar, mantendo o aviso de autoria.
- **Pixel art:** por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Autor

**Guilherme Perondi**, Engenheiro de Software.

- LinkedIn: https://www.linkedin.com/in/guilherme-perondi/
- GitHub: https://github.com/perondi09
- Email: guilhermeperondi09@gmail.com
