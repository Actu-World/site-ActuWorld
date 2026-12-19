// Ouvrir un contenu dans l'app mobile depuis le site.
//
// Le lien universel (https://actuworld.fr/journal/<id>) n'ouvre PAS l'app quand
// on clique dessus depuis actuworld.fr même (iOS et Android restent dans le
// navigateur pour un lien vers le site en cours) : on passe donc par le scheme
// de l'app. Prod : `actuworld://` (app.json). Build de dev de l'app :
// `actuworlddev://` (app.config.js), à fixer avec VITE_APP_SCHEME au build du
// site de dev. Sur ordinateur, aucun scheme ne répond : on montre un QR code.

const DEFAULT_SCHEME = 'actuworld';

/** Scheme de l'app ciblée (`actuworld`, ou `actuworlddev` pour le site de dev). */
export function appScheme(raw: string | undefined = import.meta.env.VITE_APP_SCHEME): string {
  const scheme = (raw ?? '').trim().replace(/:\/*$/, '');
  return /^[a-z][a-z0-9+.-]*$/i.test(scheme) ? scheme : DEFAULT_SCHEME;
}

/** Lien qui ouvre l'app sur un écran : `journal/<id>` -> `actuworld://journal/<id>`. */
export function appDeepLink(path: string, scheme = appScheme()): string {
  return `${scheme}://${path.replace(/^\/+/, '')}`;
}

/** Adresse publique du même contenu (QR code : l'appareil photo ouvre l'app par le lien universel). */
export function publicContentUrl(path: string): string {
  return `https://actuworld.fr/${path.replace(/^\/+/, '')}`;
}

/** Délai après lequel, si la page est toujours au premier plan, l'app n'est pas installée. */
export const OPEN_APP_FALLBACK_MS = 1500;

/**
 * Ouvre l'app sur `path`. Si la page reste visible après 1,5 s (app absente :
 * le navigateur n'a rien pu ouvrir), envoie vers `fallbackUrl` (le store).
 */
export function openInApp(path: string, fallbackUrl: string, env: {
  location: { href: string };
  document: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>;
  setTimeout: (cb: () => void, ms: number) => unknown;
} = { location: window.location, document, setTimeout: (cb, ms) => window.setTimeout(cb, ms) }): void {
  let appOpened = false;
  const onHide = () => {
    if (env.document.hidden) appOpened = true;
  };
  env.document.addEventListener('visibilitychange', onHide);
  env.setTimeout(() => {
    env.document.removeEventListener('visibilitychange', onHide);
    if (!appOpened && !env.document.hidden) env.location.href = fallbackUrl;
  }, OPEN_APP_FALLBACK_MS);
  env.location.href = appDeepLink(path);
}
