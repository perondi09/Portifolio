/** @import { TextKey } from '../types.js' */

/**
 * Textos da interface em inglês: mesmas chaves e mesmos {campos} de pt.js (um teste confere).
 * O conteúdo em inglês (resumo, stacks, projetos) fica em src/data/profile.en.js.
 * @type {Record<TextKey, string>}
 */
export const en = {
  // idioma: o botão usa o texto do idioma para o qual muda
  'lang.code': 'EN',
  'lang.switchTo': 'Switch to English (EN)',

  // página (leitores de tela)
  'page.canvas':
    'Interactive pixel art world: walk with the arrow keys or A and D and interact with E. Use the List mode button for the text version.',
  'page.list': 'Portfolio content as text',

  // barra e dicas do jogo
  'hud.list': 'List mode',
  'hud.back': 'Back to game',
  'hud.motion': 'Stop animations',
  'hud.sound': 'Ambient sound',
  'hud.arrowLeft': 'left arrow',
  'hud.arrowRight': 'right arrow',
  'hud.hintKeys': '{left} {right} / A D to walk · E to interact',
  'hud.hintTouch': '{left} {right} to walk · {hand} to interact',
  'hud.hand': 'gauntlet button',

  // controles de toque (leitores de tela)
  'touch.group': 'Touch controls',
  'touch.left': 'Walk left',
  'touch.right': 'Walk right',
  'touch.act': 'Interact',

  // mundo: rótulos e avisos sobre os objetos ("E: open")
  'world.bonfire': 'Bonfire',
  'world.more': 'More projects',
  'verb.open': 'open',
  'verb.rest': 'rest',

  // carregamento dos projetos
  'status.loading': 'Loading projects...',
  'status.empty': 'No projects found',
  'status.stale': 'Showing saved data — GitHub unavailable',
  'status.error': 'Could not load the projects.',
  'status.limitAt': 'GitHub API limit reached. Try again at {time}',
  'status.limit': 'GitHub API limit reached. Try again later.',
  'status.link': 'See repositories on GitHub',

  // caixas: botões e dicas comuns
  'panel.close': 'Close',
  'panel.keysConfirm': 'Enter : Confirm',
  'panel.keysClose': 'Esc : Close',
  'panel.keysSkip': 'Space : Skip',
  'panel.touchConfirm': 'Tap to confirm',
  'panel.touchClose': 'Tap outside to close',
  'panel.touchSkip': 'Tap to skip',

  // caixa da lápide
  'about.header': 'Project',
  'about.title': 'About this portfolio',
  'about.label': 'About the portfolio',
  'about.text':
    'This is my portfolio in the form of a game. Walk around the world and open the objects to discover my stacks, my projects and my contacts.',

  // caixa da fogueira
  'rest.header': 'Bonfire',
  'rest.title': 'Rest at the bonfire',
  'rest.text': "Want to know me better? I'm on LinkedIn.",
  'rest.ask': 'See the profile?',

  // caixa das relíquias
  'relic.header': 'Stack',
  'relic.value': 'Relic',
  'relic.aria': 'Stack relic',
  'relic.repos.one': '{n} project with this stack',
  'relic.repos.other': '{n} projects with this stack',
  'relic.reposCapped': '{shown} of {n} projects with this stack',

  // caixa dos contatos
  'contact.header': 'Contact',
  'contact.text': 'Talk to me via {name}.',
  'contact.ask': 'Open contact?',

  // caixa dos projetos
  'repo.header': 'Stars',
  'repo.stars.one': '{n} star',
  'repo.stars.other': '{n} stars',
  'repo.fork': 'Fork',
  'repo.updated': 'Updated {date}',
  'repo.noDescription': 'No description',
  'repo.code': 'View code',
  'repo.visit': 'Visit',
  'repo.askVisit': 'Visit project?',
  'repo.askCode': 'See the code?',

  // página de detalhes dos projetos em destaque
  'project.details': 'Details',
  'project.back': 'Back',
  'project.capture': 'Pixel art screenshot of {name}',

  // caixa do grimório "More projects"
  'more.title': 'More projects',
  'more.header': 'Repositories',
  'more.total.one': '{n} repository',
  'more.total.other': '{n} repositories',
  'more.left': 'Remaining',
  'more.leftNone': 'No projects remaining',
  'more.remaining.one': '+{n} project',
  'more.remaining.other': '+{n} projects',
  'more.text':
    'More projects rest on GitHub. Every public repository, with code and demos, on my page.',
  'more.textNone':
    'All my public projects are already on display. The rest of the story is on GitHub.',
  'more.textError': '{message} GitHub is still one click away.',
  'more.ariaLoading': 'Loading',
  'more.ariaError': 'Failed to load',
  'more.ask': 'See all projects?',
  'more.button': 'See all on GitHub',

  // modo lista
  'list.stack': 'Stack',
  'list.projects': 'Projects',
  'list.contact': 'Contact',
  'list.featured': 'Featured',
  'list.topics': 'Topics: {topics}',
  'list.filter': 'Filter by language',
  'list.all': 'All',
  'list.other': 'Other',
  'list.none': 'No repositories in this language.',
  'list.more': 'Show {n} more',
  'list.forks': 'Studies and forks ({n})',
  'list.results.one': '{n} repository',
  'list.results.other': '{n} repositories',
};
