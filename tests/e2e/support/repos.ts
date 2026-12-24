/** Repositórios fixos, no formato da API do GitHub: os testes não dependem da rede nem do perfil real. */
const repo = (name: string, language: string | null, day: number, extra: object = {}) => ({
  name,
  language,
  description: `Descrição de ${name}`,
  stargazers_count: 0,
  html_url: `https://github.com/perondi09/${name}`,
  homepage: null,
  fork: false,
  archived: false,
  topics: [],
  pushed_at: `2026-03-${String(day).padStart(2, '0')}T12:00:00Z`,
  ...extra,
});

export const BESHUFFLE_SITE = 'https://beshuffle.example/';
/** Do tamanho da descrição real: no celular, a caixa fica alta e os botões descem até onde estava a mão. */
export const BESHUFFLE_TEXT =
  'Jukebox que embaralha álbuns do Spotify, com um Álbum do Dia. Spring Boot, React e AWS com Terraform.';

/** 2 destaques, 13 projetos (5 em Java, 4 em JavaScript, 3 em C# e 1 sem linguagem) e 4 forks em C#. */
export const REPOS = [
  repo('BeShuffle', 'Java', 28, {
    description: BESHUFFLE_TEXT,
    homepage: BESHUFFLE_SITE,
    stargazers_count: 3,
    topics: ['react', 'aws', 'spring-boot', 'terraform'],
  }),
  repo('Portifolio', 'JavaScript', 27),
  ...[1, 2, 3, 4, 5].map((n) => repo(`api-java-${n}`, 'Java', 26 - n)),
  ...[1, 2, 3, 4].map((n) => repo(`pagina-js-${n}`, 'JavaScript', 20 - n)),
  ...[1, 2, 3].map((n) => repo(`servico-cs-${n}`, 'C#', 15 - n)),
  repo('sem-linguagem', null, 11),
  ...[1, 2, 3, 4].map((n) => repo(`estudo-${n}`, 'C#', 10 - n, { fork: true })),
  // estes dois o site esconde: o repositório do perfil e um arquivado
  repo('perondi09', null, 2),
  repo('antigo', 'Java', 1, { archived: true }),
];
