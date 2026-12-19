// Articles du journal publiés sur le site (/articles), pour le référencement.
// Données : GET /api/public/articles (API, lecture anonyme). Périmètre décidé
// le 19/12/2026 : seuls les articles des comptes de la rédaction.

import { STUDIO_API_URL } from './studio/config';
import { STUDIO_THEME_BY_KEY } from './studio/themes';
import { articleSitemapPath, type SitemapArticle } from './sitemap';

export type PublicAuthor = {
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  avatar_updated_at: string | null;
  expertise: string | null;
};

export type PublicArticleCard = {
  id: string;
  slug: string;
  title: string;
  dek: string | null;
  cover_image_url: string | null;
  primary_theme: string | null;
  format: string | null;
  published_at: string | null;
  updated_at: string | null;
  asv_label: string | null;
  asv_label_color: string | null;
  author: PublicAuthor | null;
};

export type PublicArticleBlock =
  | { type: 'heading'; text: string; level?: 1 | 2 | 3 }
  | { type: 'paragraph'; text: string }
  | { type: 'image'; image_url: string | null; caption?: string | null; credit_kind?: string | null; credit?: string | null; credit_url?: string | null }
  | { type: 'image_text'; image_url: string | null; caption?: string | null; text: string; align?: 'left' | 'right'; credit_kind?: string | null; credit?: string | null; credit_url?: string | null }
  | { type: 'quote'; text: string; author?: string | null }
  | { type: 'divider' };

export type PublicArticle = PublicArticleCard & {
  blocks: PublicArticleBlock[];
  sources: { url: string; title: string | null; publisher: string | null; published_at: string | null }[];
  tags: string[];
  cover_credit_kind: string | null;
  cover_credit: string | null;
  cover_credit_url: string | null;
  asv: {
    label: string | null;
    label_color: string | null;
    faithfulness_score: number | null;
    publisher_score: number | null;
    sources_total: number | null;
    checked_at: string | null;
  };
  related: PublicArticleCard[];
};

export type PublicArticlesPage = { articles: PublicArticleCard[]; page: number; has_more: boolean };

export class ArticleNotFoundError extends Error {}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${STUDIO_API_URL}/public/articles${path}`);
  if (res.status === 404) throw new ArticleNotFoundError('Article not found');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchArticles(page = 0, limit = 12, theme?: string): Promise<PublicArticlesPage> {
  const filter = theme ? `&theme=${encodeURIComponent(theme)}` : '';
  return getJson(`?page=${page}&limit=${limit}${filter}`);
}

export type PublicAuthorPage = PublicArticlesPage & { author: PublicAuthor & { bio: string | null } };

/** Page d'un compte de la rédaction : profil et articles. 404 hors rédaction. */
export function fetchAuthorArticles(username: string, page = 0, limit = 12): Promise<PublicAuthorPage> {
  return getJson(`/authors/${encodeURIComponent(username)}?page=${page}&limit=${limit}`);
}

/** Tous les articles (id, thème, auteur, dates) : navigation par thème et par auteur. */
export function fetchArticleIndex(): Promise<{ articles: SitemapArticle[] }> {
  return getJson('/index');
}

export function fetchArticle(id: string): Promise<PublicArticle> {
  return getJson(`/${encodeURIComponent(id)}`);
}

const UUID_TAIL_RE = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** Adresse d'un article : `/articles/<slug>-<id>` (le slug vient de l'API). */
export function articlePath(article: { id: string; slug: string }): string {
  return articleSitemapPath(article);
}

export { themePath, authorPath } from './sitemap';

/** Id d'article lu à la fin du segment d'URL (le slug devant est indicatif). */
export function articleIdFromParam(param: string | undefined): string | null {
  return param?.match(UUID_TAIL_RE)?.[1]?.toLowerCase() ?? null;
}

export function themeLabel(key: string | null, isEnglish: boolean): string | null {
  if (!key) return null;
  const theme = STUDIO_THEME_BY_KEY[key];
  if (!theme) return null;
  return isEnglish ? theme.en : theme.fr;
}

/** Titre d'une page de thème, même pour une clé que le site ne connaît pas encore. */
export function themeTitle(key: string, isEnglish: boolean): string {
  return themeLabel(key, isEnglish) ?? key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
}

/** Phrase d'accroche d'un thème (« Physique, chimie, biologie… »), si le thème est connu. */
export function themeDescription(key: string, isEnglish: boolean): string | null {
  const theme = STUDIO_THEME_BY_KEY[key];
  if (!theme) return null;
  return isEnglish ? theme.descEn : theme.descFr;
}

const FORMAT_LABELS: Record<string, [string, string]> = {
  info: ['Info', 'News'],
  enquete: ['Enquête', 'Investigation'],
  analyse: ['Analyse', 'Analysis'],
  opinion: ['Opinion', 'Opinion'],
};

export function formatLabel(format: string | null, isEnglish: boolean): string | null {
  const labels = format ? FORMAT_LABELS[format] : undefined;
  return labels ? labels[isEnglish ? 1 : 0] : null;
}

export function formatArticleDate(iso: string | null, isEnglish: boolean): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(isEnglish ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Libellé ASV lisible : le moteur renvoie ses libellés sans accents
 * (« Sources coherentes et variees ») ; on rétablit l'orthographe.
 */
export function asvLabelText(label: string | null): string | null {
  if (!label) return null;
  return label
    .replace(/\bcoherentes?\b/gi, (m) => m.replace(/coherent/i, 'cohérent'))
    .replace(/\bvariees\b/gi, 'variées')
    .replace(/\bverifier\b/gi, 'vérifier')
    .replace(/\bverifiable\b/gi, 'vérifiable')
    .replace(/\bdeforme\b/gi, 'déforme')
    .replace(/^A verifier/i, 'À vérifier')
    .replace(/^A vérifier/i, 'À vérifier');
}

/** Nom affiché de l'auteur (nom, sinon @pseudo). */
export function authorName(author: PublicAuthor | null): string {
  return author?.display_name?.trim() || (author?.username ? `@${author.username}` : 'ActuWorld');
}

/** Description courte pour les balises (chapeau, sinon premier paragraphe), 160 caractères. */
export function articleDescription(article: Pick<PublicArticle, 'dek' | 'blocks'>): string {
  const firstParagraph = article.blocks.find((b) => b.type === 'paragraph') as { text: string } | undefined;
  const raw = (article.dek || firstParagraph?.text || '').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  if (raw.length <= 160) return raw;
  const cut = raw.slice(0, 160);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Image agrandissable d'un article (visionneuse) : couverture puis images du texte. */
export type ArticleImage = {
  /** `cover` ou index du bloc dans `blocks`. */
  key: 'cover' | number;
  src: string;
  caption: string | null;
  credit: { credit_kind?: string | null; credit?: string | null; credit_url?: string | null };
};

/** Images de l'article dans l'ordre de lecture, pour passer de l'une à l'autre. */
export function collectArticleImages(article: Pick<PublicArticle, 'cover_image_url' | 'cover_credit_kind' | 'cover_credit' | 'cover_credit_url' | 'blocks'>): ArticleImage[] {
  const images: ArticleImage[] = [];
  if (article.cover_image_url) {
    images.push({
      key: 'cover',
      src: article.cover_image_url,
      caption: null,
      credit: { credit_kind: article.cover_credit_kind, credit: article.cover_credit, credit_url: article.cover_credit_url },
    });
  }
  article.blocks.forEach((block, index) => {
    if ((block.type === 'image' || block.type === 'image_text') && block.image_url) {
      images.push({
        key: index,
        src: block.image_url,
        caption: block.caption?.trim() || null,
        credit: { credit_kind: block.credit_kind, credit: block.credit, credit_url: block.credit_url },
      });
    }
  });
  return images;
}
