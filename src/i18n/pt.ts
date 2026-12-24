/**
 * Textos da interface em português (o idioma padrão). Para mudar um texto, edite só o que está entre
 * aspas à direita; mantenha as chaves à esquerda e os {campos}, que o jogo preenche. A mesma chave
 * existe em en.ts. O conteúdo (resumo, stacks, contatos, zonas) fica em src/data/profile.ts.
 * Nada de HTML: tudo é inserido como texto.
 */
export const pt = {
  // idioma: o botão usa o texto do idioma para o qual muda
  'lang.code': 'PT',
  'lang.switchTo': 'Mudar para português (PT)',

  // página (leitores de tela); iguais aos do index.html
  'page.canvas':
    'Mundo interativo em pixel art: ande com as setas ou A e D e interaja com E. Use o botão Modo lista para a versão em texto.',
  'page.list': 'Conteúdo do portfólio em texto',

  // barra e dicas do jogo
  'hud.list': 'Modo lista',
  'hud.back': 'Voltar ao jogo',
  'hud.motion': 'Parar animações',
  'hud.sound': 'Som ambiente',
  'hud.arrowLeft': 'seta para a esquerda',
  'hud.arrowRight': 'seta para a direita',
  'hud.hintKeys': '{left} {right} / A D para andar · E para interagir',
  'hud.hintTouch': '{left} {right} para andar · {hand} para interagir',
  'hud.hand': 'botão da manopla',

  // controles de toque (leitores de tela)
  'touch.group': 'Controles de toque',
  'touch.left': 'Andar para a esquerda',
  'touch.right': 'Andar para a direita',
  'touch.act': 'Interagir',

  // mundo: rótulos e avisos sobre os objetos ("E: abrir")
  'world.bonfire': 'Fogueira',
  'world.more': 'Mais projetos',
  'verb.open': 'abrir',
  'verb.rest': 'descansar',

  // carregamento dos projetos
  'status.loading': 'Carregando projetos...',
  'status.empty': 'Nenhum projeto encontrado',
  'status.stale': 'Mostrando dados salvos — GitHub indisponível',
  'status.error': 'Não foi possível carregar os projetos.',
  'status.limitAt': 'Limite da API do GitHub atingido. Tente novamente às {time}',
  'status.limit': 'Limite da API do GitHub atingido. Tente novamente mais tarde.',
  'status.link': 'Ver repositórios no GitHub',

  // caixas: botões e dicas comuns
  'panel.close': 'Fechar',
  'panel.keysConfirm': 'Enter : Confirmar',
  'panel.keysClose': 'Esc : Fechar',
  'panel.keysSkip': 'Espaço : Pular',
  'panel.touchConfirm': 'Toque para confirmar',
  'panel.touchClose': 'Toque fora para fechar',
  'panel.touchSkip': 'Toque para pular',

  // caixa da lápide
  'about.header': 'Projeto',
  'about.title': 'Sobre este portfólio',
  'about.label': 'Sobre o portfólio',
  'about.text':
    'Este é o meu portfólio em forma de jogo. Ande pelo mundo e abra os objetos para conhecer minhas stacks, meus projetos e meus contatos.',

  // caixa da fogueira
  'rest.header': 'Fogueira',
  'rest.title': 'Descanso na fogueira',
  'rest.text': 'Quer me conhecer melhor? Estou no LinkedIn.',
  'rest.ask': 'Ver o perfil?',

  // caixa das relíquias
  'relic.header': 'Stack',
  'relic.value': 'Relíquia',
  'relic.aria': 'Relíquia da stack',
  'relic.repos.one': '{n} projeto com esta stack',
  'relic.repos.other': '{n} projetos com esta stack',
  'relic.reposCapped': '{shown} de {n} projetos com esta stack',

  // caixa dos contatos
  'contact.header': 'Contato',
  'contact.text': 'Fale comigo por {name}.',
  'contact.ask': 'Abrir contato?',

  // caixa dos projetos
  'repo.header': 'Estrelas',
  'repo.stars.one': '{n} estrela',
  'repo.stars.other': '{n} estrelas',
  'repo.fork': 'Fork',
  'repo.updated': 'Atualizado em {date}',
  'repo.noDescription': 'Sem descrição',
  'repo.code': 'Ver código',
  'repo.visit': 'Acessar',
  'repo.askVisit': 'Visitar projeto?',
  'repo.askCode': 'Ver o código?',

  // página de detalhes dos projetos em destaque
  'project.details': 'Detalhes',
  'project.back': 'Voltar',
  'project.capture': 'Captura em pixel art de {name}',

  // caixa do grimório "Mais projetos"
  'more.title': 'Mais projetos',
  'more.header': 'Repositórios',
  'more.total.one': '{n} repositório',
  'more.total.other': '{n} repositórios',
  'more.left': 'Restantes',
  'more.leftNone': 'Nenhum projeto restante',
  'more.remaining.one': '+{n} projeto',
  'more.remaining.other': '+{n} projetos',
  'more.text':
    'Mais projetos repousam no GitHub. Cada repositório público, com código e demos, na minha página.',
  'more.textNone':
    'Todos os meus projetos públicos já estão à mostra. O resto da história está no GitHub.',
  'more.textError': '{message} O GitHub continua a um clique de distância.',
  'more.ariaLoading': 'Carregando',
  'more.ariaError': 'Erro ao carregar',
  'more.ask': 'Ver todos os projetos?',
  'more.button': 'Ver todos no GitHub',

  // modo lista
  'list.stack': 'Stack',
  'list.projects': 'Projetos',
  'list.contact': 'Contato',
  'list.featured': 'Destaque',
  'list.topics': 'Tópicos: {topics}',
  'list.filter': 'Filtrar por linguagem',
  'list.all': 'Todas',
  'list.other': 'Outras',
  'list.none': 'Nenhum repositório nesta linguagem.',
  'list.more': 'Ver mais {n}',
  'list.forks': 'Estudos e forks ({n})',
  'list.results.one': '{n} repositório',
  'list.results.other': '{n} repositórios',
};
