/** @import { Contact, Profile, Stack } from '../types.js' */

/**
 * Fonte única do conteúdo do portfólio (modo jogo em canvas, modo lista e HTML estático).
 * Texto em pt-BR. Não coloque HTML aqui: tudo é inserido via textContent.
 * @type {Readonly<Profile>}
 */
export const profile = Object.freeze({
  name: 'Guilherme Perondi',
  title: 'Engenheiro de Software',
  summary:
    'Engenheiro de Software com 2 anos de experiência. Atuo com C#, .NET, AWS, Node.js, TypeScript e React.',
  siteTitle: 'Guilherme Perondi — Portfólio',
  description:
    'Portfólio interativo de Guilherme Perondi, Engenheiro de Software: Node.js, TypeScript, React, C#, .NET e AWS.',

  /** `relic` = id do sprite em src/art/sprites/relics.js. */
  stacks: Object.freeze(
    /** @satisfies {Stack[]} */ ([
      {
        id: 'node',
        relic: 'node',
        name: 'Node.js',
        description: 'Construo APIs com NestJS, filas e cache.',
      },
      {
        id: 'typescript',
        relic: 'typescript',
        name: 'TypeScript',
        description: 'Uso no back-end e no front-end com React.',
      },
      {
        id: 'react',
        relic: 'react',
        name: 'React',
        description: 'Faço as interfaces com React e Next.js.',
      },
      {
        id: 'csharp',
        relic: 'csharp',
        name: 'C#',
        description: 'Utilizo no back-end para a construção de sistemas mais robustos.',
      },
      {
        id: 'dotnet',
        relic: 'dotnet',
        name: '.NET',
        description: 'Crio APIs utilizando ASP.NET.',
      },
      {
        id: 'aws',
        relic: 'aws',
        name: 'AWS',
        description: 'Deploy em nuvem.',
      },
    ]),
  ),

  /** `kind` define o objeto em cena (zona 3). */
  contacts: Object.freeze(
    /** @satisfies {Contact[]} */ ([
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
        url: 'https://wa.me/5511932177405',
        cta: 'Abrir WhatsApp',
      },
    ]),
  ),

  /**
   * Projetos em destaque: viram túmulos de herói no jogo, nesta ordem (nome igual ao do GitHub, sem
   * diferenciar maiúsculas). Os demais ficam no grimório "Mais projetos" e no modo lista.
   */
  featuredRepos: Object.freeze(['BeShuffle', 'Portifolio']),

  /**
   * Página de detalhes dos destaques, pelo nome em minúsculas: um texto só, com o que é, para que serve e
   * como foi feito. A captura fica em src/art/captures.js. Projeto que não está aqui abre sem o botão "Detalhes".
   */
  projects: Object.freeze({
    beshuffle:
      'O BeShuffle é para quem quer ouvir algo novo e não sabe por onde começar, ele sorteia álbuns do Spotify e traz um álbum do dia igual para todo mundo. Fiz o projeto inteiro, da API em Java com Spring Boot e da interface em React à infraestrutura na AWS com Terraform.',
    portifolio:
      'Portfólio costuma ser só uma lista, então fiz o meu em forma de jogo, um cavaleiro anda por três zonas e descobre minhas stacks, meus projetos e meus contatos. Criei tudo em JavaScript, com a pixel art em 8 bits.',
  }),

  zones: Object.freeze({
    ruinas: 'Santuário das relíquias',
    catacumbas: 'Catacumbas dos projetos',
    torre: 'Torre do mensageiro',
  }),
});
