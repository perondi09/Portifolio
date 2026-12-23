# Ideias e plano das próximas mudanças

Escrito em 23/12/2026, para continuar o trabalho em outro computador. Nada desta lista foi
implementado ainda: é o plano, com o que já foi investigado.

## Onde o projeto está

- Branch: `feat/arte-luz-e-cenarios`. Já tem a arte nova (luz sobre o cavaleiro, poeira dos passos,
  névoa, poças, cavaleiro com 6 quadros parado) e a caixa de mensagem em forma de altar.
- Essa versão **não está publicada**. O site no ar ainda é a v2 da `main`.
- Última verificação: 426 testes passando, lint e build sem erros.
- Publicar = PR para a `main` com a CI verde e merge; o deploy sai da `main`. Só depois de ver no
  localhost e aprovar.

### Continuar em outro computador

```bash
git clone https://github.com/perondi09/Portifolio.git
cd Portifolio
git switch feat/arte-luz-e-cenarios
npm ci
npm run dev
```

Precisa do Node 24. A galeria da arte fica em `/preview/pixel-art.html`.

## O que não muda

- **Porta:** só a viga da direita (e a alvenaria além dela) cobre o cavaleiro, nos dois sentidos.
- **Caixa de mensagem:** tamanho e desenho atuais.
- **Fonte:** Press Start 2P em tudo, na escala de `style.css`.
- Paleta, nomes das zonas, logos das relíquias, favicon, botão "Acessar", destaques BeShuffle e
  Portifolio.
- **Modo lista:** muda só o visual. Filtro de linguagem, destaques e cartões continuam iguais.
- Tema original, sem usar nomes ou marcas de outros jogos.

## Ordem sugerida

| #   | Mudança                          | Tamanho | Depende de |
| --- | -------------------------------- | ------- | ---------- |
| 1   | Corvos da torre parados          | pequeno | -          |
| 2   | Botão de movimento               | pequeno | -          |
| 3   | Modo lista no estilo do jogo     | médio   | -          |
| 4   | Manopla no lugar do emoji da mão | pequeno | -          |
| 5   | Abertura animada da caixa        | médio   | 2          |
| 6   | Progresso de exploração          | médio   | -          |
| 7   | Descansar na fogueira            | médio   | 6          |
| 8   | Som ambiente                     | médio   | 7          |

## 1. Corvos da torre parados (bug)

**Causa.** Quando o sistema pede "menos movimento" (no Windows: Configurações > Acessibilidade >
Efeitos visuais > Efeitos de animação desligado), `src/game/renderer.js` usa um tempo fixo para a
torre inteira:

```js
const tScene = (zoneId, i) => (s.reducedMotion && zoneId === 'torre' ? 0.5 : s.t + i * 1.3);
```

A regra existe por causa dos relâmpagos e da chuva, mas congela os corvos junto. No computador em que
o problema apareceu, os efeitos de animação estavam desligados. Com eles ligados, os corvos voam.

**Correção.**

- Congelar por camada, não pela zona: `far` (nuvens e raio) e `front` (chuva e clarão) continuam
  paradas com menos movimento; `mid` (corvos em voo e pousados, bandeira, janelas) e `near` (corvo da
  trilha, poças) seguem o tempo normal.
- A luz do raio sobre o cavaleiro (`knightLight`) usa o mesmo tempo da camada `far`.
- Dar mais vida ao corvo pousado e ao do contato GitHub: hoje `crow` só mexe a cabeça 1 px a cada 2 s.
  Acrescentar em `src/art/sprites/props.js` um quadro de asa aberta e um de bico aberto.

**Cuidados.** O sprite novo muda os hashes `torre@*` em `tests/art/scene-layers.test.js`; atualizar só
esses. Teste novo: com menos movimento, `mid` muda com o tempo e o relâmpago nunca aparece.

## 2. Botão de movimento

Quem tem as animações do sistema desligadas nunca veria a abertura da caixa (item 5). O jogo ganha um
botão no HUD para ligar ou desligar o movimento.

- Padrão: a preferência do sistema. A escolha no botão vale mais e fica salva.
- `watchReducedMotion` (`src/engine/environment.js`) passa a aceitar a escolha salva.
- O CSS troca `@media (prefers-reduced-motion)` por um atributo no `<html>`, para obedecer ao botão.
- `localStorage` sempre protegido: se falhar, o jogo segue sem salvar.

## 3. Modo lista no estilo do jogo

**Avaliação.** O conteúdo está bom, o visual não acompanha: os botões e etiquetas ainda são os roxos e
laranjas chapados do começo do projeto (`.btn`, `.badge` e `.tag` no topo de `panel.css`), sobre fundo
liso, sem nada da pedra e do bronze da caixa.

- Usar em todo `.btn` as placas gravadas que hoje só valem em `.panel .btn`, e apagar o estilo antigo.
- Fundo com a textura de pedra; títulos de seção com a régua de bronze e florão.
- Destaques como lajes com a moldura da caixa; demais projetos como placas de pedra com fio de bronze.
- Filtro de linguagem: placa de pedra, e a selecionada em brasa.
- Etiquetas "Destaque" e "Fork" em bronze e brasa.
- Stack com o ícone de cada relíquia e contatos com o objeto do jogo (decorativos, fora do leitor de
  tela).
- Conferir contraste de 4,5:1, alvos de toque de 44 px e as larguras 375, 740 e 1280.

## 4. Manopla no lugar do emoji da mão

- Sprite 16x16 da manopla em `src/art/ui/panel.js`, usado no botão de ação do toque.
- O emoji também aparece na dica inicial (`src/ui/hud.js`) e no aviso sobre o objeto (`promptText`, em
  `src/engine/interactions.js`).
- O aviso é medido pelos testes de espaço ao lado das portas: o texto novo precisa ser curto.
  "Abrir" cabe; "Toque: abrir" não.

## 5. Abertura animada da caixa

1. A laje sobe do chão em passos, sem deslizar suave (cerca de 0,35 s).
2. As velas começam apagadas e acendem uma depois da outra (sprite novo de vela apagada).
3. A descrição aparece letra por letra, em no máximo 1,8 s.

- Pular: clique ou toque na caixa, ou Espaço. A dica do rodapé mostra "Espaço : Pular" enquanto digita.
- Enter continua abrindo o link na hora; os botões funcionam desde o começo.
- O texto inteiro já está na página desde o início, só transparente: o leitor de tela lê tudo e a caixa
  não muda de tamanho.
- Com menos movimento, abre pronta.
- Atenção: em caixas sem link, o foco fica no botão fechar. O Espaço que pula o texto não pode fechar a
  caixa.

## 6. Progresso de exploração

- Contam 14 objetos: a lápide, 6 relíquias, 2 túmulos, o grimório e 4 contatos.
- Ao abrir um objeto, uma vela acesa passa a ficar ao pé dele.
- Contador discreto no canto superior esquerdo: "7 de 14".
- Fica salvo entre visitas.
- Os túmulos precisam de um id pelo nome do repositório (hoje é `repo-0`, `repo-1`), senão a vela
  trocaria de lugar se a ordem mudasse.
- Enquanto o GitHub não responde, o total é 12; vira 14 quando os túmulos aparecem.

## 7. Descansar na fogueira

- Novo objeto `Bonfire` em `src/game/entities/`, em x = 160. O desenho já está na cena; o objeto só
  adiciona alcance, brilho e o aviso "E: descansar". Não conta nos 14.
- O cavaleiro anda até o lado do fogo, vira para ele e senta. Levanta quando a pessoa anda.
- Sprite novo `rest` do cavaleiro: sentado, joelhos dobrados, espada fincada ao lado, respirando.
- A caixa mostra resumo, stack, o progresso ("7 de 14") e o link do currículo.
- **Falta decidir:** o currículo não existe no projeto. É preciso um link `https` ou um PDF. Sem ele, o
  botão leva ao LinkedIn.
- O alcance não pode incluir o ponto onde o cavaleiro nasce (34 px à direita do fogo).

## 8. Som ambiente, desligado por padrão

- Som gerado no navegador com WebAudio, sem arquivos: nada para baixar, sem licença de terceiros e sem
  mexer na política de segurança do site.
- Fogueira (estalos, mais alta de perto), chuva na torre, passos (com respingo na chuva) e pedra
  arrastando ao abrir a caixa.
- Botão no HUD com ícone em pixel art; a escolha fica salva. O navegador só deixa tocar depois de um
  clique ou tecla, mesmo com a escolha salva.
- Silencia no modo lista e com a aba escondida.

## Ao terminar

- Testes das partes novas, `npm run lint`, `npm test` e `npm run build`.
- Atualizar a galeria e rodar `npm run export:art`; revisar o README.
- Conferir no navegador em 1280x720, 375x700 e 740x360, com e sem menos movimento.
- Mostrar no localhost e publicar só com aprovação.

## Para depois

- Domínio próprio (perondi.dev).
