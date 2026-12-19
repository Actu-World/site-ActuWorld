import { describe, it, expect } from 'vitest';
import { appendArticlesToLlms, buildNewsSitemap, buildRss, type FeedArticle } from '../src/lib/feeds';
import { resizedImage, responsiveImage, shareImage } from '../src/lib/images';

const NOW = new Date('2026-12-19T12:00:00Z');
const STORAGE = 'https://x.supabase.co/storage/v1/object/public/journal/u1/covers/a.jpg';

function article(id: string, published: string, extra: Partial<FeedArticle> = {}): FeedArticle {
  return {
    id, slug: `titre-${id}`, title: `Titre **${id}** & co`, dek: 'Un *chapeau*', cover_image_url: STORAGE,
    published_at: published, updated_at: published,
    author: { username: 'scienceworld', display_name: 'ScienceWorld' }, ...extra,
  };
}

describe('flux RSS', () => {
  const rss = buildRss([article('1', '2026-12-18T10:00:00Z'), article('2', '2026-12-01T10:00:00Z', { dek: null, cover_image_url: null })], NOW);

  it('une entrée par article, texte brut échappé', () => {
    expect(rss.match(/<item>/g)).toHaveLength(2);
    expect(rss).toContain('<title>Titre 1 &amp; co</title>');
    expect(rss).toContain('<link>https://www.actuworld.fr/articles/titre-1-1</link>');
    expect(rss).toContain('<pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate>');
    expect(rss).toContain('<dc:creator>ScienceWorld</dc:creator>');
    expect(rss).toContain('<description>Un chapeau</description>');
    expect(rss).toContain('<atom:link href="https://www.actuworld.fr/rss.xml" rel="self"');
  });

  it('pas de balise vide pour un article sans chapeau ni image', () => {
    const second = rss.slice(rss.lastIndexOf('<item>'));
    expect(second).not.toContain('<description>');
    expect(second).not.toContain('media:content');
  });
});

describe('plan du site Google News', () => {
  it('ne garde que les articles des 2 derniers jours', () => {
    const xml = buildNewsSitemap([article('1', '2026-12-18T10:00:00Z'), article('2', '2026-12-10T10:00:00Z')], NOW);
    expect(xml.match(/<url>/g)).toHaveLength(1);
    expect(xml).toContain('<news:publication_date>2026-12-18T10:00:00.000Z</news:publication_date>');
    expect(xml).toContain('<news:language>fr</news:language>');
  });

  it('reste un fichier valide sans article récent', () => {
    expect(buildNewsSitemap([], NOW)).toContain('<urlset');
  });
});

describe('llms.txt', () => {
  it('ajoute les articles et les comptes de la rédaction', () => {
    const out = appendArticlesToLlms('# ActuWorld\n', [article('1', '2026-12-18T10:00:00Z')]);
    expect(out).toContain('- [Titre 1 & co](https://www.actuworld.fr/articles/titre-1-1) : Un chapeau');
    expect(out).toContain('- ScienceWorld : https://www.actuworld.fr/articles/auteur/scienceworld');
  });
  it('sans article, ne change rien', () => {
    expect(appendArticlesToLlms('# ActuWorld\n', [])).toBe('# ActuWorld\n');
  });
});

describe('images redimensionnées', () => {
  it('passe par /render/image/ de Supabase, avec largeur et qualité', () => {
    expect(resizedImage(STORAGE, 800)).toBe('https://x.supabase.co/storage/v1/render/image/public/journal/u1/covers/a.jpg?width=800&quality=70');
    expect(shareImage(STORAGE)).toContain('width=1200&quality=80');
  });
  it('garde les paramètres existants (version d’avatar)', () => {
    expect(resizedImage(`${STORAGE}?v=42`, 96)).toContain('?v=42&width=96&quality=70');
  });
  it('laisse intacte une image hors Supabase Storage', () => {
    expect(resizedImage('https://example.com/a.jpg', 800)).toBe('https://example.com/a.jpg');
    expect(responsiveImage('https://example.com/a.jpg', '100vw')).toEqual({ src: 'https://example.com/a.jpg' });
  });
  it('propose plusieurs largeurs au navigateur', () => {
    const img = responsiveImage(STORAGE, '100vw', [480, 800]);
    expect(img.srcSet).toBe(`${resizedImage(STORAGE, 480)} 480w, ${resizedImage(STORAGE, 800)} 800w`);
    expect(img.src).toBe(resizedImage(STORAGE, 800));
  });
});
