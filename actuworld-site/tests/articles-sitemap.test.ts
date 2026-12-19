import { describe, it, expect } from 'vitest';
import { mergeArticlesIntoSitemap, indexedThemes, articleAuthors, articleRoutes } from '../src/lib/sitemap';
import { articleIdFromParam, articlePath, asvLabelText, articleDescription } from '../src/lib/articles';

const STATIC = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://www.actuworld.fr/</loc></url>
</urlset>`;

const ID = '27fa8152-be89-42f6-82f2-dbc2cd6730fe';

describe('mergeArticlesIntoSitemap', () => {
  it('ajoute /articles et chaque article avec sa date de modification', () => {
    const xml = mergeArticlesIntoSitemap(STATIC, [
      { id: ID, slug: 'dengue-chikungunya', published_at: '2026-12-18T12:55:41Z', updated_at: '2026-12-19T08:00:00Z' },
    ]);
    expect(xml).toContain(`<loc>https://www.actuworld.fr/articles/dengue-chikungunya-${ID}</loc><lastmod>2026-12-19</lastmod>`);
    expect(xml).toContain('<loc>https://www.actuworld.fr/articles</loc><lastmod>2026-12-19</lastmod><changefreq>daily</changefreq>');
    expect(xml.trim().endsWith('</urlset>')).toBe(true);
  });

  it('sans article, garde quand même la page /articles', () => {
    const xml = mergeArticlesIntoSitemap(STATIC, []);
    expect(xml).toContain('<loc>https://www.actuworld.fr/articles</loc><changefreq>daily</changefreq>');
  });

  it("n'ajoute pas /articles deux fois", () => {
    const once = mergeArticlesIntoSitemap(STATIC, []);
    expect(mergeArticlesIntoSitemap(once, []).match(/\/articles<\/loc>/g)).toHaveLength(1);
  });
});

describe('adresses des articles', () => {
  it("relit l'id à la fin du segment, quel que soit le slug", () => {
    expect(articleIdFromParam(`un-ancien-titre-${ID}`)).toBe(ID);
    expect(articleIdFromParam(ID.toUpperCase())).toBe(ID);
    expect(articleIdFromParam('pas-un-id')).toBeNull();
    expect(articlePath({ id: ID, slug: 'titre' })).toBe(`/articles/titre-${ID}`);
  });
});

describe('textes', () => {
  it('rétablit les accents des libellés ASV', () => {
    expect(asvLabelText('Sources coherentes et variees')).toBe('Sources cohérentes et variées');
    expect(asvLabelText('A verifier')).toBe('À vérifier');
    expect(asvLabelText(null)).toBeNull();
  });

  it('décrit un article par son chapeau, sinon son premier paragraphe, en 160 caractères', () => {
    expect(articleDescription({ dek: 'Chapeau', blocks: [] })).toBe('Chapeau');
    const long = 'mot '.repeat(80);
    const d = articleDescription({ dek: null, blocks: [{ type: 'paragraph', text: `**${long}**` }] });
    expect(d.length).toBeLessThanOrEqual(161);
    expect(d.endsWith('…')).toBe(true);
    expect(d).not.toContain('*');
  });
});

describe('images agrandissables', () => {
  it("rassemble la couverture puis les images du texte, dans l'ordre", async () => {
    const { collectArticleImages } = await import('../src/lib/articles');
    const images = collectArticleImages({
      cover_image_url: 'https://img/cover.jpg',
      cover_credit_kind: 'external',
      cover_credit: 'CDC',
      cover_credit_url: null,
      blocks: [
        { type: 'paragraph', text: 'Texte' },
        { type: 'image', image_url: 'https://img/a.jpg', caption: ' Légende ' },
        { type: 'image', image_url: null },
        { type: 'image_text', image_url: 'https://img/b.jpg', text: 'À côté', caption: '' },
      ],
    });
    expect(images.map((i) => i.key)).toEqual(['cover', 1, 3]);
    expect(images[0].credit.credit).toBe('CDC');
    expect(images[1].caption).toBe('Légende');
    expect(images[2].caption).toBeNull();
  });

  it('sans couverture ni image : liste vide', async () => {
    const { collectArticleImages } = await import('../src/lib/articles');
    expect(collectArticleImages({ cover_image_url: null, cover_credit_kind: null, cover_credit: null, cover_credit_url: null, blocks: [] })).toEqual([]);
  });
});

describe('pages de thèmes et d’auteurs', () => {
  const a = (id: string, theme: string | null, author: string | null, updated: string) => ({
    id, slug: `s-${id}`, primary_theme: theme, author_username: author,
    author_display_name: author ? author.toUpperCase() : null, published_at: updated, updated_at: updated,
  });
  const index = [
    a('1', 'sante', 'scienceworld', '2026-12-01T10:00:00Z'),
    a('2', 'sante', 'scienceworld', '2026-12-05T10:00:00Z'),
    a('3', 'sport', 'sportworld', '2026-12-03T10:00:00Z'),
    a('4', null, null, '2026-12-04T10:00:00Z'),
  ];

  it('un thème n’a sa page indexée qu’à partir de 2 articles', () => {
    expect(indexedThemes(index)).toEqual([{ key: 'sante', label: null, count: 2, lastmod: '2026-12-05' }]);
  });

  it('chaque auteur a sa page, avec son nom affiché', () => {
    expect(articleAuthors(index).map((g) => [g.key, g.label, g.count])).toEqual([
      ['scienceworld', 'SCIENCEWORLD', 2],
      ['sportworld', 'SPORTWORLD', 1],
    ]);
  });

  it('pré-rend la liste, les thèmes, les auteurs et chaque article', () => {
    expect(articleRoutes(index)).toEqual([
      '/articles', '/articles/theme/sante', '/articles/auteur/scienceworld', '/articles/auteur/sportworld',
      '/articles/s-1-1', '/articles/s-2-2', '/articles/s-3-3', '/articles/s-4-4',
    ]);
  });

  it('les met dans le plan du site', () => {
    const xml = mergeArticlesIntoSitemap(STATIC, index);
    expect(xml).toContain('<loc>https://www.actuworld.fr/articles/theme/sante</loc><lastmod>2026-12-05</lastmod>');
    expect(xml).toContain('<loc>https://www.actuworld.fr/articles/auteur/sportworld</loc>');
    expect(xml).not.toContain('/articles/theme/sport<');
  });

  it('une API sans thème ni auteur dans l’index : pas de page en plus', () => {
    const old = [{ id: '1', slug: 's', published_at: null, updated_at: null }];
    expect(articleRoutes(old)).toEqual(['/articles', '/articles/s-1']);
  });
});
