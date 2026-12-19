// Images Supabase Storage redimensionnées à la volée (SEO 19/12/2026).
// Les couvertures sont stockées en taille d'origine : 359 Ko en médiane, jusqu'à
// 1 Mo, pour une vignette de 180 px. L'adresse /render/image/ de Supabase les
// sert à la largeur demandée, en WebP quand le navigateur l'accepte (en JPEG
// sinon, par exemple pour les robots des réseaux sociaux) : 237 Ko → 20 Ko en
// 800 px. Facturé par image d'origine, pas par taille.

const OBJECT_PATH = '/storage/v1/object/public/';
const RENDER_PATH = '/storage/v1/render/image/public/';

/** Largeurs proposées au navigateur (srcset) : il prend la plus proche de l'affichage. */
export const IMAGE_WIDTHS = [480, 800, 1200, 1600];

/** Adresse de l'image à `width` px de large. Une image hors Supabase Storage est renvoyée telle quelle. */
export function resizedImage(url: string, width: number, quality = 70): string {
  if (!url.includes(OBJECT_PATH)) return url;
  try {
    const parsed = new URL(url.replace(OBJECT_PATH, RENDER_PATH));
    parsed.searchParams.set('width', String(width));
    parsed.searchParams.set('quality', String(quality));
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Attributs `src`, `srcSet` et `sizes` d'une image d'article. `sizes` décrit la
 * largeur affichée (ex. « (min-width: 1024px) 640px, 100vw ») ; `widths` borne
 * les tailles utiles (une vignette n'a pas besoin de 1600 px).
 */
export function responsiveImage(url: string, sizes: string, widths: number[] = IMAGE_WIDTHS) {
  if (!url.includes(OBJECT_PATH)) return { src: url };
  return {
    src: resizedImage(url, widths[Math.min(1, widths.length - 1)]),
    srcSet: widths.map((w) => `${resizedImage(url, w)} ${w}w`).join(', '),
    sizes,
  };
}

/** Image de partage (og:image, JSON-LD) : 1200 px, la largeur que demande Google Discover. */
export function shareImage(url: string): string {
  return resizedImage(url, 1200, 80);
}
