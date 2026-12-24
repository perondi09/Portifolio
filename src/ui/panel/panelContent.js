/**
 * Conteúdo de cada caixa de mensagem: dados puros, sem DOM, testáveis em Node.
 * O formato (três faixas, como a mensagem de pedra dos soulslikes) está em `PanelContent`, em `types.d.ts`.
 */
import { captureFor } from '../../art/captures.ts';
import { safeUrl, safeWebUrl } from '../../engine/interactions.ts';
import { remainingLabel } from '../../game/projects/featured.ts';
import { REPOS_URL, genericError } from '../../game/projects/repoStatus.ts';
import { locale, t, tn } from '../../i18n/index.ts';

/** @import { ButtonVariant, Contact, LinkButton, MoreInfo, PageButton, PanelContent, PanelHeader, Profile, Repo, Stack, StackRepos } from '../../types.ts' */

/** @typedef {Pick<PanelContent, 'kind' | 'header' | 'title' | 'description'> & Partial<PanelContent>} BoxFields */
/** @typedef {{ code: string | null, demo: string | null }} Exits links do projeto; `null` = não há */

/**
 * Completa com os campos vazios o que a caixa não usa.
 * @type {(fields: BoxFields) => PanelContent}
 */
const box = (fields) => ({
  kicker: '',
  meta: '',
  tags: [],
  prompt: '',
  buttons: [],
  ...fields,
});

/**
 * Faixa superior só com um nome, sem valor ao lado.
 * @type {(label: string) => PanelHeader}
 */
const plainHeader = (label) => ({ label, value: '', aria: label });

/** @type {(label: string, url: string, variant: ButtonVariant) => LinkButton} */
const linkButton = (label, url, variant) => ({
  label,
  url,
  variant,
  external: !url.startsWith('mailto:'),
});

/** @type {(label: string, page: () => PanelContent) => PageButton} */
const pageButton = (label, page) => ({ label, variant: 'secondary', page });

/**
 * Pergunta e botão principal de uma caixa com uma única saída; sem endereço válido, nenhum dos dois.
 * @type {(question: string, label: string | undefined, url: string | null) => Partial<PanelContent>}
 */
const singleExit = (question, label, url) =>
  url
    ? { prompt: question, buttons: [linkButton(/** @type {string} */ (label), url, 'primary')] }
    : {};

/** @type {(date: Date) => string} */
const formatDate = (date) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(date);

/** @param {string} value */
function validDate(value) {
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

/**
 * Descanso na fogueira: quem eu sou e o atalho para o LinkedIn.
 * @param {Profile} profile
 */
export function restContent(profile) {
  const linkedin = profile.contacts.find((c) => c.id === 'linkedin');
  return box({
    kind: 'rest',
    header: plainHeader(t('rest.header')),
    title: t('rest.title'),
    description: [profile.summary, t('rest.text')],
    ...singleExit(t('rest.ask'), linkedin?.cta, safeWebUrl(linkedin?.url)),
  });
}

/**
 * "3 projetos com esta stack"; quando nem todos cabem, "4 de 9 projetos com esta stack".
 * @param {number} shown
 * @param {number} total
 */
function stackCount(shown, total) {
  if (total === 0) return '';
  return shown < total ? t('relic.reposCapped', { shown, n: total }) : tn('relic.repos', total);
}

/**
 * Relíquia da stack e os projetos que a usam (`reposForStack`); sem projetos, só a descrição.
 * @type {(stack: Stack, found?: StackRepos) => PanelContent}
 */
export const relicContent = (stack, { repos, total } = { repos: [], total: 0 }) =>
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

/** @type {(contact: Contact) => PanelContent} */
export const contactContent = (contact) =>
  box({
    kind: 'contact',
    header: plainHeader(t('contact.header')),
    title: contact.name,
    description: t('contact.text', { name: contact.name }),
    meta: contact.handle ?? '',
    ...singleExit(t('contact.ask'), contact.cta, safeUrl(contact.url)),
  });

/**
 * Total de projetos ou, sem ele, quantos ficaram fora dos túmulos.
 * @param {number} remaining
 * @param {number} [total]
 * @returns {PanelHeader}
 */
function moreReadyHeader(remaining, total) {
  if (Number.isFinite(total))
    return {
      label: t('more.header'),
      value: String(total),
      aria: tn('more.total', /** @type {number} */ (total)),
    };
  return remaining > 0
    ? { label: t('more.left'), value: `+${remaining}`, aria: remainingLabel(remaining) }
    : { label: t('more.left'), value: '0', aria: t('more.leftNone') };
}

/**
 * O que o grimório diz em cada estado do carregamento.
 * @param {MoreInfo} info
 */
function moreMessage({ status, message, remaining, total }) {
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

/**
 * Grimório "Mais projetos": quantos projetos ficaram fora dos túmulos e a saída para o GitHub.
 * @param {MoreInfo} info
 */
export const moreContent = ({ url = REPOS_URL, ...info }) =>
  box({
    kind: 'more',
    title: t('more.title'),
    ...moreMessage(info),
    ...singleExit(t('more.ask'), t('more.button'), safeUrl(url)),
  });

/**
 * Título e faixa superior: iguais na caixa do repositório e na página de detalhes. Zero estrelas não aparece.
 * @param {Repo} repo
 */
function repoHead(repo) {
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

/**
 * Saídas do projeto: "Ver código" e "Acessar"; a última é a principal.
 * @param {Exits} exits
 */
function repoButtons({ code, demo }) {
  /** @type {PanelContent['buttons']} */
  const buttons = [];
  if (code) buttons.push(linkButton(t('repo.code'), code, demo ? 'secondary' : 'primary'));
  if (demo) buttons.push(linkButton(t('repo.visit'), demo, 'primary'));
  return buttons;
}

/** @type {(repo: Repo) => Exits} */
const repoLinks = (repo) => ({ code: safeWebUrl(repo.url), demo: safeWebUrl(repo.homepage) });

/** @param {Exits} exits */
function repoQuestion({ code, demo }) {
  if (demo) return t('repo.askVisit');
  return code ? t('repo.askCode') : '';
}

/**
 * "Fork · Atualizado em 10 de mar. de 2026", com o que houver.
 * @param {Repo} repo
 */
function repoMeta(repo) {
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
 * @param {string | null} [details] texto da página de detalhes
 * @returns {PanelContent}
 * @param {Repo} repo
 */
export function repoContent(repo, details = null) {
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

/**
 * Página de detalhes de um destaque: captura e um texto; "Voltar" leva à caixa do repositório.
 * @param {Repo} repo
 * @param {string} details
 */
function projectContent(repo, details) {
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

/**
 * Dicas da linha de confirmação, no teclado e no toque. A ação principal é o botão `primary`.
 * @param {Partial<PanelContent>} content
 */
export function helpHints({ buttons = [], enterConfirms = true }) {
  const confirms = enterConfirms && buttons.some((b) => b.variant === 'primary');
  return {
    keys: confirms ? t('panel.keysConfirm') : t('panel.keysClose'),
    touch: confirms ? t('panel.touchConfirm') : t('panel.touchClose'),
  };
}
