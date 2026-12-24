# Ideias e plano das próximas mudanças

Atualizado em 24/12/2026. Os 8 itens do primeiro plano entraram na `main` pelo PR 18; o plano original está no histórico do Git (commit `f1a8c72`).

## Onde o projeto está

- Essa versão **está publicada** em https://perondi09.github.io/Portifolio/.
- Publicar = PR para a `main` com a CI verde e merge; o deploy sai da `main`. Só depois de ver no
  localhost e aprovar.
- Para continuar em outro computador: Node 24, `npm ci` e `npm run dev`. A galeria da arte fica em
  `/tools/gallery/`.

## O que não muda

- **Porta:** só a viga da direita (e a alvenaria além dela) cobre o cavaleiro, nos dois sentidos.
- **Caixa de mensagem:** tamanho e desenho atuais.
- **Fonte:** Press Start 2P em tudo, na escala de `style.css`.
- Paleta, nomes das zonas, logos das relíquias, favicon, botão "Acessar", destaques BeShuffle e
  Portifolio.
- **Modo lista:** filtro de linguagem, destaques e cartões continuam iguais.
- Tema original, sem usar nomes ou marcas de outros jogos.

## O que foi feito

| #   | Mudança                          | Como ficou                                                                       |
| --- | -------------------------------- | -------------------------------------------------------------------------------- |
| 1   | Corvos da torre parados          | O tempo congela por camada, não pela zona; o corvo ganhou poses de asa e de bico |
| 2   | Botão de movimento               | Para tudo, menos o cavaleiro                                                     |
| 3   | Modo lista no estilo do jogo     | Pedra, bronze e brasa, com os objetos do jogo como ícones                        |
| 4   | Manopla no lugar do emoji da mão | No botão de ação e na dica                                                       |
| 5   | Abertura animada da caixa        | A laje sobe, as velas acendem e o texto é escrito; Espaço ou toque pula          |
| 6   | Progresso de exploração          | Retirado: não há mais contagem nem velas nos objetos abertos                     |
| 7   | Descansar na fogueira            | O cavaleiro senta, a caixa abre e ele só levanta quando a pessoa anda            |
| 8   | Som ambiente                     | Gerado no navegador, desligado por padrão                                        |
| 9   | Página de cada projeto           | Captura em pixel art e um texto único sobre o projeto                            |
| 10  | Relíquia ligada aos projetos     | A caixa da stack lista os repositórios que usam aquela stack                     |
| 11  | Link direto para um objeto       | `#beshuffle` abre o jogo já diante do túmulo                                     |
| 12  | Versão em inglês                 | Botão PT/EN no jogo e no modo lista                                              |
| 13  | Modo lista mais curto            | Destaques, seis projetos, "Ver mais" e forks num grupo fechado                   |
| 14  | Mundo reage ao cavaleiro         | Dois corvos de enfeite levantam voo e voltam, a grama dobra e a poça ondula      |
| 15  | Cavaleiro corre                  | Acelera depois de 1 s e atravessa as portas correndo                             |
| 16  | Site sem internet                | Abre offline depois da primeira visita                                           |
| 17  | Testes no navegador              | Rodam no site de produção antes de cada publicação                               |

**Testado e descartado:** o modo claro, com as três zonas de dia. O projeto fica todo no cenário escuro.

### Os três níveis de movimento

| Nível   | Quando                                              | O que se move                                                                                         |
| ------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `full`  | Padrão                                              | Tudo                                                                                                  |
| `calm`  | O sistema pede menos movimento e nada foi escolhido | Corvos, chamas, grama e cavaleiro; sem corvo voando ao passar, relâmpago, chuva, parallax e transição |
| `still` | Botão de pausa                                      | Só o cavaleiro                                                                                        |

A escolha no botão vale mais que a do sistema e fica salva.

## Novas ideias

Em ordem de retorno para quem visita o portfólio.

| #   | Ideia                  | Tamanho | O que é                                                                              |
| --- | ---------------------- | ------- | ------------------------------------------------------------------------------------ |
| 1   | Viagem entre fogueiras | médio   | Uma fogueira por zona; descansar permite ir direto para outra, sem atravessar o mapa |
| 2   | Personagem guardião    | médio   | Um segundo personagem no santuário que apresenta o portfólio em duas ou três falas   |

## Para depois

- Domínio próprio (perondi.dev).
- **TypeScript:** o primeiro passo está feito. O código continua em `.js`, com os tipos em JSDoc e em
  `src/types.d.ts`, conferidos por `npm run typecheck`. Falta renomear para `.ts`, uma pasta por vez.
