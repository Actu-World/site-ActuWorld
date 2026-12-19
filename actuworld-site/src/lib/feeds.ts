// Fichiers générés au build à partir des derniers articles (vite.config.ts) :
// flux RSS, plan du site Google News et liste d'articles de llms.txt.
// Sans dépendance Node ni navigateur : testable.

import { articleSitemapPath, authorPath } from './sitemap';

const SITE = 'https://www.actuworld.fr';

export type FeedArticle = {
  id: string;
  slug: string;
  title: string;
  dek: string | null;
  cover_image_url: string | null;
  published_at: string | null;
  updated_at: string | null;
  author: { username: string | null; display_name: string | null } | null;
};

/** Google News ne lit que les articles publiés dans les 2 derniers jours. */
export const NEWS_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000;
export const RSS_MAX_ITEMS = 30;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function date(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Texte brut (sans **gras** ni *italique*) pour les flux. */
function plain(text: string): string {
  return text.replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
}

function authorLabel(a: FeedArticle): string {
  return a.author?.display_name?.trim() || a.author?.username || 'ActuWorld';
}

/** Flux RSS 2.0 des derniers articles (lecteurs RSS, agrégateurs, découverte par Google). */
export function buildRss(articles: FeedArticle[], now: Date): string {
  const items = articles.slice(0, RSS_MAX_ITEMS).map((a) => {
    const url = `${SITE}${articleSitemapPath(a)}`;
    const published = date(a.published_at);
    return [
      '    <item>',
      `      <title>${escapeXml(plain(a.title))}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      published ? `      <pubDate>${published.toUTCString()}</pubDate>` : '',
      `      <dc:creator>${escapeXml(authorLabel(a))}</dc:creator>`,
      a.dek ? `      <description>${escapeXml(plain(a.dek))}</description>` : '',
      a.cover_image_url ? `      <media:content url="${escapeXml(a.cover_image_url)}" medium="image" />` : '',
      '    </item>',
    ].filter(Boolean).join('\n');
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>ActuWorld : les articles de la rédaction</title>
    <link>${SITE}/articles</link>
    <description>Les articles de la rédaction d'ActuWorld, chacun avec ses sources relues par ASV.</description>
    <language>fr</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`;
}

/** Plan du site Google News : articles des 2 derniers jours (Google Actualités, « À la une »). */
export function buildNewsSitemap(articles: FeedArticle[], now: Date): string {
  const urls = articles
    .filter((a) => {
      const published = date(a.published_at);
      return published && now.getTime() - published.getTime() <= NEWS_MAX_AGE_MS;
    })
    .map((a) => [
      '  <url>',
      `    <loc>${escapeXml(`${SITE}${articleSitemapPath(a)}`)}</loc>`,
      '    <news:news>',
      '      <news:publication><news:name>ActuWorld</news:name><news:language>fr</news:language></news:publication>',
      `      <news:publication_date>${date(a.published_at)!.toISOString()}</news:publication_date>`,
      `      <news:title>${escapeXml(plain(a.title))}</news:title>`,
      '    </news:news>',
      '  </url>',
    ].join('\n'));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls.join('\n')}${urls.length ? '\n' : ''}</urlset>
`;
}

/** llms.txt : ajoute les derniers articles et les comptes de la rédaction, pour les moteurs des IA. */
export function appendArticlesToLlms(llms: string, articles: FeedArticle[]): string {
  if (articles.length === 0) return llms;
  const lines = articles.map((a) => {
    const dek = a.dek ? ` : ${plain(a.dek)}` : '';
    return `- [${plain(a.title)}](${SITE}${articleSitemapPath(a)})${dek}`;
  });
  const authors = new Map<string, string>();
  for (const a of articles) {
    if (a.author?.username && !authors.has(a.author.username)) authors.set(a.author.username, authorLabel(a));
  }
  const authorLines = [...authors].map(([username, name]) => `- ${name} : ${SITE}${authorPath(username)}`);
  return `${llms.trimEnd()}

## Derniers articles de la rédaction
${lines.join('\n')}

## Comptes de la rédaction
${authorLines.join('\n')}
`;
}
