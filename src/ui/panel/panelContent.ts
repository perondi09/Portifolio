/**
 * Conteúdo de cada caixa de mensagem: dados puros, sem DOM, testáveis em Node.
 * O formato (três faixas, como a mensagem de pedra dos soulslikes) está em `PanelContent`, em `types.d.ts`.
 */
import { captureFor } from '../../art/captures.ts';
import { safeUrl, safeWebUrl } from '../../engine/interactions.ts';
import { remainingLabel } from '../../game/projects/featured.ts';
import { REPOS_URL, genericError } from '../../game/projects/repoStatus.ts';
import { locale, t, tn } from '../../i18n/index.ts';
import type {
  ButtonVariant,
  Contact,
  LinkButton,
  MoreInfo,
  PageButton,
  PanelContent,
  PanelHeader,
  Profile,
  Repo,
  Stack,
  StackRepos,
} from '../../types.ts';

export type BoxFields = Pick<PanelContent, 'kind' | 'header' | 'title' | 'description'> &
  Partial<PanelContent>;
/** links do projeto; `null` = não há */
export type Exits = { code: string | null; demo: string | null };

/** Completa com os campos vazios o que a caixa não usa. */
const box = (fields: BoxFields): PanelContent => ({
  kicker: '',
  meta: '',
  tags: [],
  prompt: '',
  buttons: [],
  ...fields,
});

/** Faixa superior só com um nome, sem valor ao lado. */
const plainHeader = (label: string): PanelHeader => ({ label, value: '', aria: label });

const linkButton = (label: string, url: string, variant: ButtonVariant): LinkButton => ({
  label,
  url,
  variant,
  external: !url.startsWith('mailto:'),
});

const pageButton = (label: string, page: () => PanelContent): PageButton => ({
  label,
  variant: 'secondary',
  page,
});

/** Pergunta e botão principal de uma caixa com uma única saída; sem endereço válido, nenhum dos dois. */
const singleExit = (
  question: string,
  label: string | undefined,
  url: string | null,
): Partial<PanelContent> =>
  url ? { prompt: question, buttons: [linkButton(label as string, url, 'primary')] } : {};

const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(date);

function validDate(value: string) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

/** Lápide: o que é este portfólio. */
export const aboutContent = () =>
  box({
    kind: 'about',
    header: plainHeader(t('about.header')),
    title: t('about.title'),
    description: t('about.text'),
  });

/** Descanso na fogueira: quem eu sou e o atalho para o LinkedIn. */
export function restContent(profile: Profile) {
  const linkedin = profile.contacts.find((c) => c.id === 'linkedin');
  return box({
    kind: 'rest',
    header: plainHeader(t('rest.header')),
    title: t('rest.title'),
    description: [profile.summary, t('rest.text')],
    ...singleExit(t('rest.ask'), linkedin?.cta, safeWebUrl(linkedin?.url)),
  });
}

/** "3 projetos com esta stack"; quando nem todos cabem, "4 de 9 projetos com esta stack". */
function stackCount(shown: number, total: number) {
  if (total === 0) return '';
  return shown < total ? t('relic.reposCapped', { shown, n: total }) : tn('relic.repos', total);
}

/** Relíquia da stack e os projetos que a usam (`reposForStack`); sem projetos, só a descrição. */
export const relicContent = (
  stack: Stack,
  { repos, total }: StackRepos = { repos: [], total: 0 },
): PanelContent =>
  box({
    kind: 'relic',
    header: { label: t('relic.header'), value: t('relic.value'), aria: t('relic.aria') },
    title: stack.name,
    description: stack.description,
    meta: stackCount(repos.length, total),
    tags: repos.map((repo) => {
      const url = safeWebUrl(repo.url);
      return url ? { label: repo.name, url } : repo.name;
    }),
  });

export const contactContent = (contact: Contact): PanelContent =>
  box({
    kind: 'contact',
    header: plainHeader(t('contact.header')),
    title: contact.name,
    description: t('contact.text', { name: contact.name }),
    meta: contact.handle ?? '',
    ...singleExit(t('contact.ask'), contact.cta, safeUrl(contact.url)),
  });

/** Total de projetos ou, sem ele, quantos ficaram fora dos túmulos. */
function moreReadyHeader(remaining: number, total?: number): PanelHeader {
  if (Number.isFinite(total))
    return {
      label: t('more.header'),
      value: String(total),
      aria: tn('more.total', total as number),
    };
  return remaining > 0
    ? { label: t('more.left'), value: `+${remaining}`, aria: remainingLabel(remaining) }
    : { label: t('more.left'), value: '0', aria: t('more.leftNone') };
}

/** O que o grimório diz em cada estado do carregamento. */
function moreMessage({ status, message, remaining, total }: MoreInfo) {
  const label = t('more.header');
  if (status === 'loading')
    return {
      header: { label, value: '...', aria: t('more.ariaLoading') },
      description: t('status.loading'),
    };
  if (status !== 'ready')
    return {
      header: { label, value: '!', aria: t('more.ariaError') },
      description: t('more.textError', { message: message || genericError() }),
    };
  const header = moreReadyHeader(remaining, total);
  if (total === 0) return { header, description: t('status.empty') };
  return remaining > 0
    ? { header, description: t('more.text'), meta: remainingLabel(remaining) }
    : { header, description: t('more.textNone') };
}

/** Grimório "Mais projetos": quantos projetos ficaram fora dos túmulos e a saída para o GitHub. */
export const moreContent = ({ url = REPOS_URL, ...info }: MoreInfo) =>
  box({
    kind: 'more',
    title: t('more.title'),
    ...moreMessage(info),
    ...singleExit(t('more.ask'), t('more.button'), safeUrl(url)),
  });

/** Título e faixa superior: iguais na caixa do repositório e na página de detalhes. Zero estrelas não aparece. */
function repoHead(repo: Repo) {
  const stars = repo.stars ?? 0;
  return {
    kicker: repo.language || '',
    header:
      stars > 0
        ? { label: t('repo.header'), value: String(stars), aria: tn('repo.stars', stars) }
        : null,
    title: repo.name,
  };
}

/** Saídas do projeto: "Ver código" e "Acessar"; a última é a principal. */
function repoButtons({ code, demo }: Exits) {
  const buttons: PanelContent['buttons'] = [];
  if (code) buttons.push(linkButton(t('repo.code'), code, demo ? 'secondary' : 'primary'));
  if (demo) buttons.push(linkButton(t('repo.visit'), demo, 'primary'));
  return buttons;
}

const repoLinks = (repo: Repo): Exits => ({
  code: safeWebUrl(repo.url),
  demo: safeWebUrl(repo.homepage),
});

function repoQuestion({ code, demo }: Exits) {
  if (demo) return t('repo.askVisit');
  return code ? t('repo.askCode') : '';
}

/** "Fork · Atualizado em 10 de mar. de 2026", com o que houver. */
function repoMeta(repo: Repo) {
  const pushed = validDate(repo.pushedAt);
  return [
    repo.fork ? t('repo.fork') : '',
    pushed ? t('repo.updated', { date: formatDate(pushed) }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Caixa do repositório. Com `details` ganha o botão "Detalhes", que vira para `projectContent`.
 * @param details texto da página de detalhes
 */
export function repoContent(repo: Repo, details: string | null = null): PanelContent {
  const links = repoLinks(repo);
  const buttons = repoButtons(links);
  if (details)
    buttons.unshift(pageButton(t('project.details'), () => projectContent(repo, details)));
  return box({
    kind: 'repo',
    ...repoHead(repo),
    description: repo.description || t('repo.noDescription'),
    meta: repoMeta(repo),
    tags: [...(repo.topics ?? [])],
    prompt: repoQuestion(links),
    buttons,
  });
}

/** Página de detalhes de um destaque: captura e um texto; "Voltar" leva à caixa do repositório. */
function projectContent(repo: Repo, details: string) {
  const sprite = captureFor(repo.name);
  return box({
    kind: 'project',
    ...repoHead(repo),
    description: details,
    image: sprite && { sprite, alt: t('project.capture', { name: repo.name }) },
    enterConfirms: false, // o foco abre em "Voltar"
    buttons: [
      pageButton(t('project.back'), () => repoContent(repo, details)),
      ...repoButtons(repoLinks(repo)),
    ],
  });
}

/** Dicas da linha de confirmação, no teclado e no toque. A ação principal é o botão `primary`. */
export function helpHints({ buttons = [], enterConfirms = true }: Partial<PanelContent>) {
  const confirms = enterConfirms && buttons.some((b) => b.variant === 'primary');
  return {
    keys: confirms ? t('panel.keysConfirm') : t('panel.keysClose'),
    touch: confirms ? t('panel.touchConfirm') : t('panel.touchClose'),
  };
}
