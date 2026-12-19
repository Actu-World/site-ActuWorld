import { useEffect } from 'react';

/** Même valeur que la balise robots de index.html. */
const ROBOTS_INDEX = 'max-image-preview:large';

interface PageMetaProps {
  title: string;
  description: string;
  path: string;
  image?: string;
  /** Pages à exclure des moteurs (ex. atterrissages de liens partagés /post/:id). */
  noindex?: boolean;
  /** Texte complet de l'onglet, à la place de « titre | ActuWorld » (ex. accueil). */
  tabTitle?: string;
  /** og:type : `article` pour les pages d'article, `website` sinon. */
  type?: 'website' | 'article';
}

export function PageMeta({ title, description, path, image = '/og-image.png?v=2', noindex = false, tabTitle, type = 'website' }: PageMetaProps) {
  useEffect(() => {
    // Image locale (/og-image.png) ou URL complète (couverture d'un article).
    const imageUrl = /^https?:\/\//i.test(image) ? image : `https://www.actuworld.fr${image}`;

    // Update title
    document.title = tabTitle ?? `${title} | ActuWorld`;

    // Update meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', description);
    }

    // Update Open Graph tags
    updateOrCreateMetaTag('property', 'og:title', title);
    updateOrCreateMetaTag('property', 'og:description', description);
    updateOrCreateMetaTag('property', 'og:url', `https://www.actuworld.fr${path}`);
    updateOrCreateMetaTag('property', 'og:image', imageUrl);
    updateOrCreateMetaTag('property', 'og:type', type);

    // Update Twitter tags
    updateOrCreateMetaTag('name', 'twitter:card', 'summary_large_image');
    updateOrCreateMetaTag('name', 'twitter:title', title);
    updateOrCreateMetaTag('name', 'twitter:description', description);
    updateOrCreateMetaTag('name', 'twitter:image', imageUrl);

    // /studio* : outil privé (connexion + éditeur), à exclure des moteurs.
    // On émet un robots noindex et AUCUN canonical pour ces pages ; hors
    // /studio on retire le noindex (navigation SPA) et on gère le canonical.
    const hideFromRobots = path.startsWith('/studio') || noindex;
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const canonical = document.querySelector('link[rel="canonical"]');
    if (hideFromRobots) {
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'noindex');
      } else {
        updateOrCreateMetaTag('name', 'robots', 'noindex');
      }
      if (canonical) canonical.remove();
    } else {
      // Google Discover et Images : autorise les grands aperçus d'image (sinon,
      // vignette seulement, et beaucoup moins de clics depuis Discover).
      if (robotsMeta) {
        robotsMeta.setAttribute('content', ROBOTS_INDEX);
      } else {
        updateOrCreateMetaTag('name', 'robots', ROBOTS_INDEX);
      }
      // Update canonical URL
      if (canonical) {
        canonical.setAttribute('href', `https://www.actuworld.fr${path}`);
      } else {
        const link = document.createElement('link');
        link.rel = 'canonical';
        link.href = `https://www.actuworld.fr${path}`;
        document.head.appendChild(link);
      }
    }

    // Signal au pré-rendu (build ENABLE_PRERENDER) que le contenu de la route est
    // monté et que les balises <head> sont à jour : le renderer Puppeteer capture
    // le HTML sur cet événement (voir vite.config.ts -> renderAfterDocumentEvent).
    // requestAnimationFrame garantit un premier paint avant la capture. Chrome ne
    // le déclenche pas dans un onglet en arrière-plan : le pré-rendu en ouvre 4
    // à la fois, d'où le minuteur de secours (le renderer n'écoute qu'une fois).
    const ready = () => document.dispatchEvent(new Event('prerender-ready'));
    const raf = requestAnimationFrame(ready);
    const timer = window.setTimeout(ready, 200);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [title, description, path, image, noindex, tabTitle, type]);

  return null;
}

function updateOrCreateMetaTag(attr: string, attrValue: string, content: string) {
  let meta = document.querySelector(`meta[${attr}="${attrValue}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attr, attrValue);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}
