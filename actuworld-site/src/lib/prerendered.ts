// Contenu pré-rendu de la page d'arrivée, gardé avant que React ne vide #root.
// Les pages d'articles relisent l'API au chargement : si elle échoue ou tarde,
// elles affichent ce HTML (écrit par notre propre build) au lieu d'une erreur.
// Sans lui, Google a vu des articles « introuvables » et en noindex (21/12/2026).

type Prerendered = { pathname: string; html: string };

let current: Prerendered | null = null;

/**
 * Le HTML reçu est-il bien celui de cette adresse ? nginx sert l'accueil
 * pré-rendu pour un article publié depuis le dernier build : sa balise canonical
 * (celle de l'accueil) le trahit. Une page noindex n'est pas un contenu à garder.
 */
export function isPrerenderedPage(page: { pathname: string; canonical: string | null; robots: string | null; html: string }): boolean {
  if (!page.html.trim() || !page.canonical || /noindex/i.test(page.robots ?? '')) return false;
  const clean = (path: string) => path.replace(/\/+$/, '') || '/';
  try {
    return clean(new URL(page.canonical).pathname) === clean(page.pathname);
  } catch {
    return false;
  }
}

/** À appeler une fois, avant createRoot().render(). */
export function capturePrerendered(root: HTMLElement): void {
  const { pathname } = window.location;
  const html = root.querySelector('main')?.innerHTML ?? '';
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null;
  const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null;
  current = isPrerenderedPage({ pathname, canonical, robots, html }) ? { pathname, html } : null;
}

/** HTML pré-rendu de cette adresse, ou null. */
export function prerenderedHtml(pathname: string): string | null {
  return current?.pathname === pathname ? current.html : null;
}

/** Vrai pendant le build (Puppeteer injecte __PRERENDER_INJECTED, voir vite.config.ts). */
export function isPrerendering(): boolean {
  return Boolean((window as { __PRERENDER_INJECTED?: unknown }).__PRERENDER_INJECTED);
}
