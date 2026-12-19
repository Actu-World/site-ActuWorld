// Plan du site : ajoute /articles, chaque article publié, les pages de thèmes et
// les pages d'auteurs au sitemap.xml statique (public/sitemap.xml). Appelé au
// build par vite.config.ts, avec la liste de GET /api/public/articles/index.
// Sans dépendance Node : testable.

export type SitemapArticle = {
  id: string;
  slug: string;
  /** Absents d'une API plus ancienne : pas de pages de thèmes ni d'auteurs. */
  primary_theme?: string | null;
  author_username?: string | null;
  author_display_name?: string | null;
  published_at: string | null;
  updated_at: string | null;
};

/**
 * En dessous, une page de thème est trop maigre pour Google (une page qui ne
 * liste qu'un article double cet article) : elle reste accessible, mais en
 * noindex et hors du plan du site.
 */
export const MIN_THEME_ARTICLES = 2;

const SITE = 'https://www.actuworld.fr';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function day(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function urlEntry(loc: string, lastmod: string | null, changefreq: string, priority: string): string {
  const mod = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
  return `  <url><loc>${escapeXml(loc)}</loc>${mod}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

export function articleSitemapPath(a: Pick<SitemapArticle, 'id' | 'slug'>): string {
  return `/articles/${a.slug}-${a.id}`;
}

export function themePath(theme: string): string {
  return `/articles/theme/${theme}`;
}

export function authorPath(username: string): string {
  return `/articles/auteur/${encodeURIComponent(username)}`;
}

/** `label` : nom affiché de l'auteur (null pour un thème, nommé par le site). */
export type ArticleGroup = { key: string; label: string | null; count: number; lastmod: string | null };

/** Regroupe les articles par clé (thème ou auteur), du plus fourni au moins fourni. */
function groupBy(
  articles: SitemapArticle[],
  keyOf: (a: SitemapArticle) => string | null | undefined,
  labelOf: (a: SitemapArticle) => string | null | undefined = () => null,
): ArticleGroup[] {
  const groups = new Map<string, ArticleGroup>();
  for (const a of articles) {
    const key = keyOf(a);
    if (!key) continue;
    const group = groups.get(key) ?? { key, label: labelOf(a) ?? null, count: 0, lastmod: null };
    group.count += 1;
    const mod = day(a.updated_at ?? a.published_at);
    if (mod && (!group.lastmod || mod > group.lastmod)) group.lastmod = mod;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

/** Thèmes qui ont assez d'articles pour une page indexée. */
export function indexedThemes(articles: SitemapArticle[]): ArticleGroup[] {
  return groupBy(articles, (a) => a.primary_theme).filter((g) => g.count >= MIN_THEME_ARTICLES);
}

/** Auteurs (comptes de la rédaction) qui ont au moins un article. */
export function articleAuthors(articles: SitemapArticle[]): ArticleGroup[] {
  return groupBy(articles, (a) => a.author_username, (a) => a.author_display_name);
}

/** Pages d'articles à pré-rendre : la liste, les thèmes, les auteurs, chaque article. */
export function articleRoutes(articles: SitemapArticle[]): string[] {
  return [
    '/articles',
    ...indexedThemes(articles).map((g) => themePath(g.key)),
    ...articleAuthors(articles).map((g) => authorPath(g.key)),
    ...articles.map(articleSitemapPath),
  ];
}

/** Sitemap statique + /articles + thèmes + auteurs + un <url> par article (lastmod = dernière modification). */
export function mergeArticlesIntoSitemap(staticXml: string, articles: SitemapArticle[]): string {
  const entries: string[] = [];
  if (!staticXml.includes(`<loc>${SITE}/articles</loc>`)) {
    const latest = articles
      .map((a) => day(a.updated_at ?? a.published_at))
      .filter((d): d is string => !!d)
      .sort()
      .pop() ?? null;
    entries.push(urlEntry(`${SITE}/articles`, latest, 'daily', '0.8'));
  }
  for (const g of indexedThemes(articles)) {
    entries.push(urlEntry(`${SITE}${themePath(g.key)}`, g.lastmod, 'weekly', '0.7'));
  }
  for (const g of articleAuthors(articles)) {
    entries.push(urlEntry(`${SITE}${authorPath(g.key)}`, g.lastmod, 'weekly', '0.5'));
  }
  for (const a of articles) {
    entries.push(urlEntry(`${SITE}${articleSitemapPath(a)}`, day(a.updated_at ?? a.published_at), 'monthly', '0.6'));
  }
  if (entries.length === 0) return staticXml;
  return staticXml.replace('</urlset>', `${entries.join('\n')}\n</urlset>`);
}
