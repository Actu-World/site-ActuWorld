import { describe, it, expect } from 'vitest';
import { isPrerenderedPage } from '../src/lib/prerendered';

const page = {
  pathname: '/articles/tetris-1',
  canonical: 'https://www.actuworld.fr/articles/tetris-1',
  robots: 'max-image-preview:large',
  html: '<h1>Tetris</h1>',
};

describe('contenu pré-rendu gardé si l’API échoue', () => {
  it('garde la page de cette adresse, barre finale ou non', () => {
    expect(isPrerenderedPage(page)).toBe(true);
    expect(isPrerenderedPage({ ...page, pathname: '/articles/tetris-1/' })).toBe(true);
  });

  it('refuse l’accueil servi à la place d’un article pas encore pré-rendu', () => {
    expect(isPrerenderedPage({ ...page, canonical: 'https://www.actuworld.fr/' })).toBe(false);
  });

  it('refuse une page noindex, vide ou sans canonical', () => {
    expect(isPrerenderedPage({ ...page, robots: 'noindex' })).toBe(false);
    expect(isPrerenderedPage({ ...page, html: ' ' })).toBe(false);
    expect(isPrerenderedPage({ ...page, canonical: null })).toBe(false);
  });
});
