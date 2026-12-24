/** @import { ProfileEn } from '../types.js' */

/**
 * Conteúdo em inglês: só o que muda, os textos e o link do LinkedIn. Nomes, demais links, ordem e
 * destaques vêm de profile.js; o que faltar aqui aparece em português. Não coloque HTML aqui.
 * @type {Readonly<ProfileEn>}
 */
export const profileEn = Object.freeze({
  title: 'Software Engineer',
  summary:
    'Software Engineer with 2 years of experience. I work with C#, .NET, AWS, Node.js, TypeScript and React.',
  siteTitle: 'Guilherme Perondi — Portfolio',
  description:
    'Interactive portfolio of Guilherme Perondi, Software Engineer: Node.js, TypeScript, React, C#, .NET and AWS.',

  /** Pelo `id` de cada stack. */
  stacks: {
    node: { description: 'I build APIs with NestJS, queues and caching.' },
    typescript: {
      description: 'I use it on the back end and on the front end with React.',
    },
    react: { description: 'I build interfaces with React and Next.js.' },
    csharp: {
      description: 'I use it on the back end to build more robust systems.',
    },
    dotnet: { description: 'I create APIs with ASP.NET.' },
    aws: { description: 'Cloud deployment.' },
  },

  /** Pelo `id` de cada contato. */
  contacts: {
    email: { cta: 'Send email' },
    // `locale` pede ao LinkedIn a versão em inglês do perfil; sem ela, ele mostra a original.
    linkedin: {
      cta: 'Open LinkedIn',
      url: 'https://www.linkedin.com/in/guilherme-perondi/?locale=en-US',
    },
    github: { cta: 'Open GitHub' },
    whatsapp: { handle: 'Chat on WhatsApp', cta: 'Open WhatsApp' },
  },

  zones: {
    ruinas: 'Relic Sanctuary',
    catacumbas: 'Project Catacombs',
    torre: "Messenger's Tower",
  },

  /** Detalhes dos destaques, pelo nome em minúsculas. */
  projects: {
    beshuffle:
      "BeShuffle is for anyone who wants to hear something new and doesn't know where to start. It draws Spotify albums and has an album of the day that is the same for everyone. I built the whole project, from the Java and Spring Boot API and the React interface to the AWS infrastructure with Terraform.",
    portifolio:
      'Portfolios are usually just a list, so I made mine a game: a knight walks through three zones and discovers my stacks, my projects and my contacts. I built it all in JavaScript, with 8-bit pixel art.',
  },

  /**
   * Descrição de cada repositório, pelo nome em minúsculas. Repositório que não está aqui usa o texto do
   * GitHub; ao mudar uma descrição lá, mude a daqui também.
   */
  repoDescriptions: {
    portifolio:
      'Gamified pixel art portfolio: control a knight to explore my stacks, projects and contacts.',
    petfinder: 'Back end in Node.js and TypeScript (early stage).',
    'gestao-de-eventos': 'Node.js and Express API to manage events (in-memory CRUD).',
    beshuffle:
      'Jukebox that shuffles Spotify albums, with an Album of the Day. Spring Boot, React and AWS via Terraform.',
    soundfy: 'Music library API in Spring Boot: albums, songs and playlists with track order.',
    protekaji:
      'API to track fire extinguishers by company and batch. Spring Boot, PostgreSQL and Swagger.',
    'desafio-magalu': 'Multichannel notification scheduling API with Spring Boot and PostgreSQL.',
    encurtadorurl: 'URL shortener with 24h expiration through MongoDB TTL. Spring Boot and Docker.',
    'desafio-btgpactual':
      'Order microservice with RabbitMQ and MongoDB (BTG Pactual technical challenge).',
    'transacao-api':
      'API that computes statistics for the transactions of the last 60 seconds (Itaú challenge).',
    'qrcode.generator':
      'API that generates QR Codes with ZXing and stores them in Amazon S3. Spring Boot and Docker.',
    'minha-biblioteca':
      'REST API to keep track of books read, with JWT login. Spring Boot and PostgreSQL.',
    'consultar-temperatura':
      'Checks the weather in any city with OpenWeatherMap and shows the country flag. Vanilla JavaScript.',
    pokedex: 'Pokédex in vanilla JavaScript using the PokéAPI: search by name or number.',
    apicatalogojogos: 'RESTful API in C# and .NET to manage a game catalog (CRUD with pagination).',
    'trilha-net-api-desafio': 'DIO exercise: task API in C# and .NET with Entity Framework (fork).',
    'trilha-net-banco-de-dados-desafio': 'DIO exercise: 12 SQL queries on a movie database (fork).',
    'trilha-net-poo-desafio': 'DIO exercise: OOP in C# with an abstract Smartphone class (fork).',
    'trilha-net-explorando-desafio': 'DIO exercise: lodging system in C# (fork).',
  },
});
