// ASV Pro (F2) — importer un article par son adresse. L'API (POST /pro/import-article)
// fait lire la page par RECO-SRC et rend le formulaire « Vérifier un texte » prêt
// à remplir : passages avec leurs liens, liens de l'article rattachés à aucun
// passage, avertissements codés. Ici : réponse → brouillon, ajout d'un lien
// trouvé, avertissements en mots. Pur et testé (tests/pro-import.test.ts).

import { isUrl, MAX_SOURCES, type Draft, type DraftSection } from './draft';
import type { ProSectionInput, ProSourceInput } from './types';

export type ArticleImportWarning = { code: string; message?: string; params?: Record<string, unknown> };

/** Réponse de `POST /pro/import-article` (api-actuWorld, utils/proInput.ts `ProArticleForm`). */
export type ProArticleForm = {
  url: string;
  final_url: string;
  title: string;
  author: string | null;
  published_at: string | null;
  publisher_domain: string | null;
  /** readable | paywall_partial | blocked_403 | not_found | timeout | too_short | unsupported_type | error */
  state: string;
  sections: ProSectionInput[];
  /** Liens de l'article rattachés à aucun passage. */
  document_sources: ProSourceInput[];
  warnings: ArticleImportWarning[];
  limits?: { max_passages: number; max_sources: number; max_sources_per_passage: number; max_passage_chars: number };
};

const cleanUrls = (list: string[]) => [...new Set(list.map((u) => u.trim()).filter(isUrl))];

/**
 * Passages importés → passages du brouillon. Un passage sans lien garde un champ
 * vide (comme le collage) ; les adresses invalides ou en double sont retirées.
 */
export function sectionsFromArticle(form: Pick<ProArticleForm, 'sections'>): DraftSection[] {
  const out: DraftSection[] = [];
  for (const s of form.sections ?? []) {
    const text = typeof s?.text === 'string' ? s.text.trim() : '';
    if (!text) continue;
    const urls = cleanUrls((s.sources ?? []).map((src) => src?.url ?? '')).slice(0, MAX_SOURCES);
    out.push({ text, sources: urls.length ? urls : [''] });
  }
  return out;
}

/** Liens trouvés dans l'article et rattachés à aucun passage, sans doublon ni lien déjà cité par un passage. */
export function foundLinks(form: Pick<ProArticleForm, 'document_sources' | 'sections'>): ProSourceInput[] {
  const cited = new Set(sectionsFromArticle(form).flatMap((s) => s.sources));
  const seen = new Set<string>();
  const out: ProSourceInput[] = [];
  for (const src of form.document_sources ?? []) {
    const url = src?.url?.trim();
    if (!url || !isUrl(url) || cited.has(url) || seen.has(url)) continue;
    seen.add(url);
    out.push(src.title ? { url, title: src.title } : { url });
  }
  return out;
}

/**
 * Brouillon après l'import. `null` quand l'article n'a donné aucun passage : le
 * brouillon en cours ne bouge pas, la zone de collage prend le relais. Le titre de
 * l'article remplace celui du brouillon (le texte change, son titre aussi) ; sans
 * titre lu, celui du brouillon reste. Mode « une source par passage », comme le
 * collage : chaque paragraphe garde ses liens.
 */
export function draftFromArticle(current: Draft, form: ProArticleForm): Draft | null {
  const sections = sectionsFromArticle(form);
  if (sections.length === 0) return null;
  return {
    title: form.title?.trim() ? form.title.trim() : current.title,
    scope: 'passage',
    sources: current.sources,
    sections,
  };
}

/** Où ajouter un lien trouvé : tout le texte, ou un passage (index à partir de 0). */
export type LinkTarget = 'text' | number;

export type AddLinkResult = {
  draft: Draft;
  /** Le lien a été ajouté quelque part. */
  added: boolean;
  /** Passages (numéros à partir de 1) qui avaient déjà 3 liens : le lien n'y est pas. */
  full: number[];
};

/** Ajoute une adresse à une liste de liens : remplit un champ vide d'abord, 3 liens au plus. */
function withUrl(list: string[], url: string): string[] | null {
  const kept = list.map((u) => u.trim());
  if (kept.includes(url)) return list;
  const empty = kept.findIndex((u) => !u);
  if (empty >= 0) return list.map((u, i) => (i === empty ? url : u));
  if (kept.length >= MAX_SOURCES) return null;
  return [...list, url];
}

/**
 * Ajoute un lien trouvé dans l'article au brouillon.
 * - un passage : le lien rejoint ses liens (3 au plus) ;
 * - tout le texte, en mode « sources pour tout le texte » : il rejoint les sources du texte ;
 * - tout le texte, en mode « une source par passage » : il rejoint chaque passage
 *   qui a encore de la place ; les passages pleins sont rendus dans `full`.
 */
export function addFoundLink(draft: Draft, rawUrl: string, target: LinkTarget): AddLinkResult {
  const url = rawUrl.trim();
  if (!isUrl(url)) return { draft, added: false, full: [] };
  if (target === 'text' && draft.scope === 'text') {
    const next = withUrl(draft.sources?.length ? draft.sources : [''], url);
    return next ? { draft: { ...draft, sources: next }, added: true, full: [] } : { draft, added: false, full: [] };
  }
  const full: number[] = [];
  let added = false;
  const sections = draft.sections.map((s, i) => {
    if (target !== 'text' && target !== i) return s;
    const next = withUrl(s.sources, url);
    if (!next) {
      full.push(i + 1);
      return s;
    }
    added = true;
    return { ...s, sources: next };
  });
  return { draft: added ? { ...draft, sections } : draft, added, full };
}

const num = (v: unknown) => (typeof v === 'number' || typeof v === 'string' ? String(v) : '?');

/**
 * Avertissement de l'import en mots (FR/EN), au tutoiement. Un code inconnu
 * reprend le message français de l'API, ou une phrase générale en anglais.
 */
export function importWarningWords(w: ArticleImportWarning, lang: 'fr' | 'en'): string {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const p = w.params ?? {};
  switch (w.code) {
    case 'address_refused':
      return t('Cette adresse ne peut pas être lue : elle ne mène pas à un site public.', 'This address cannot be read: it does not lead to a public website.');
    case 'unsupported_type':
      return t("Cette adresse ne mène pas à une page d'article (vidéo, réseau social, PDF ou fichier). Colle le texte de ton article et ses liens.",
        'This address does not lead to an article page (video, social network, PDF or file). Paste the text of your article and its links.');
    case 'not_found':
      return t("Page introuvable : vérifie l'adresse de ton article.", 'Page not found: check the address of your article.');
    case 'blocked':
      return t('Le site refuse la lecture par ASV. Colle le texte de ton article et ses liens.', 'The site does not let ASV read it. Paste the text of your article and its links.');
    case 'waiting_page':
      return t("Le site a servi une page de contrôle anti-robot à la place de l'article. Colle le texte de ton article et ses liens.",
        'The site served an anti-bot check page instead of the article. Paste the text of your article and its links.');
    case 'timeout':
      return t("Le site n'a pas répondu à temps. Réessaie dans un moment, ou colle le texte de ton article.",
        'The site did not answer in time. Try again in a moment, or paste the text of your article.');
    case 'no_article_text':
      return t("Aucun texte d'article trouvé sur cette page. Colle le texte de ton article et ses liens.",
        'No article text found on this page. Paste the text of your article and its links.');
    case 'error':
      return t('La lecture de la page a échoué. Réessaie dans un moment, ou colle le texte de ton article.',
        'Reading the page failed. Try again in a moment, or paste the text of your article.');
    case 'paywall':
      return t('Article réservé aux abonnés : seule la partie en accès libre a été lue. Colle le texte complet si tu y as accès.',
        'Subscriber-only article: only the free part was read. Paste the full text if you have access to it.');
    case 'no_links':
      return t('Ton article ne porte aucun lien vers ses sources : ajoute-les avant de lancer la vérification.',
        'Your article has no links to its sources: add them before running the check.');
    case 'passages_truncated':
      return t(`Ton article compte ${num(p.found)} passages : seuls les ${num(p.kept)} premiers sont repris (borne d'une vérification).`,
        `Your article has ${num(p.found)} passages: only the first ${num(p.kept)} are kept (limit of one check).`);
    case 'sources_truncated':
      return t(`Ton article cite ${num(p.found)} sources différentes : seules les ${num(p.kept)} premières sont gardées (borne d'une vérification).`,
        `Your article cites ${num(p.found)} different sources: only the first ${num(p.kept)} are kept (limit of one check).`);
    case 'passage_sources_moved':
      return t(`${num(p.count)} lien(s) au-delà de ${num(p.max)} par passage ont été rangés dans les liens trouvés dans l'article, plus bas.`,
        `${num(p.count)} link(s) beyond ${num(p.max)} per passage were moved to the links found in the article, below.`);
    default:
      return lang === 'en' ? 'Something went wrong while reading the article.' : (w.message?.trim() || "La lecture de l'article a rencontré un problème.");
  }
}
