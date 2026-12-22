/**
 * Fonte única do conteúdo do portfólio (modo jogo em canvas, modo lista e HTML estático).
 * Texto em pt-BR. Não coloque HTML aqui: tudo é inserido via textContent.
 */
export const profile = Object.freeze({
  name: 'Guilherme Perondi',
  title: 'Engenheiro de Software',
  summary:
    'Construo back-ends, APIs e interfaces web com foco em código limpo, testes e entrega contínua.',
  siteTitle: 'Guilherme Perondi — Portfólio',
  description:
    'Portfólio interativo de Guilherme Perondi, Engenheiro de Software: Node.js, TypeScript, React, C#, .NET e AWS.',

  /** `relic` = id do sprite em src/art/sprites/relics.js. */
  stacks: Object.freeze([
    {
      id: 'node',
      relic: 'node',
      name: 'Node.js',
      description: 'APIs e serviços back-end rápidos com JavaScript no servidor.',
    },
    {
      id: 'typescript',
      relic: 'typescript',
      name: 'TypeScript',
      description: 'JavaScript com tipos: mais segurança e manutenção fácil em projetos grandes.',
    },
    {
      id: 'react',
      relic: 'react',
      name: 'React',
      description: 'Interfaces declarativas feitas de componentes reutilizáveis.',
    },
    {
      id: 'csharp',
      relic: 'csharp',
      name: 'C#',
      description: 'Linguagem principal para sistemas robustos e bem estruturados.',
    },
    {
      id: 'dotnet',
      relic: 'dotnet',
      name: '.NET',
      description: 'Plataforma para APIs, serviços e aplicações corporativas escaláveis.',
    },
    {
      id: 'aws',
      relic: 'aws',
      name: 'AWS',
      description: 'Infraestrutura e serviços em nuvem para publicar e escalar aplicações.',
    },
  ]),

  /** `kind` define o objeto em cena (zona 3). */
  contacts: Object.freeze([
    {
      id: 'email',
      kind: 'scroll',
      name: 'Email',
      handle: 'guilhermeperondi09@gmail.com',
      url: 'mailto:guilhermeperondi09@gmail.com',
      cta: 'Enviar email',
    },
    {
      id: 'linkedin',
      kind: 'banner',
      name: 'LinkedIn',
      handle: 'in/guilherme-perondi',
      url: 'https://www.linkedin.com/in/guilherme-perondi/',
      cta: 'Abrir LinkedIn',
    },
    {
      id: 'github',
      kind: 'crow',
      name: 'GitHub',
      handle: 'perondi09',
      url: 'https://github.com/perondi09',
      cta: 'Abrir GitHub',
    },
    {
      id: 'whatsapp',
      kind: 'gate',
      name: 'WhatsApp',
      handle: 'Conversar no WhatsApp',
      url: 'https://wa.link/wxjgpk',
      cta: 'Abrir WhatsApp',
    },
  ]),

  /**
   * Projetos em destaque: viram túmulos de herói no jogo, nesta ordem (nome igual ao do GitHub, sem
   * diferenciar maiúsculas). Os demais ficam no grimório "Mais projetos" e no modo lista.
   */
  featuredRepos: Object.freeze(['BeShuffle', 'Portifolio']),

  zones: Object.freeze({
    ruinas: 'Santuário das relíquias',
    catacumbas: 'Catacumbas dos projetos',
    torre: 'Torre do mensageiro',
  }),
});
