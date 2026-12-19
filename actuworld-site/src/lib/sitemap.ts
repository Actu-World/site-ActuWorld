// Plan du site : ajoute /articles et chaque article publié au sitemap.xml
// statique (public/sitemap.xml). Appelé au build par vite.config.ts, avec la
// liste de GET /api/public/articles/index. Sans dépendance Node : testable.

export type SitemapArticle = {
  id: string;
  slug: string;
  published_at: string | null;
  updated_at: string | null;
};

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

/** Sitemap statique + /articles + un <url> par article (lastmod = dernière modification). */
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
  for (const a of articles) {
    entries.push(urlEntry(`${SITE}${articleSitemapPath(a)}`, day(a.updated_at ?? a.published_at), 'monthly', '0.6'));
  }
  if (entries.length === 0) return staticXml;
  return staticXml.replace('</urlset>', `${entries.join('\n')}\n</urlset>`);
}
