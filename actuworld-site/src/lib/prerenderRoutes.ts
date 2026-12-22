// Pages pré-rendues au build (ENABLE_PRERENDER=true, image Docker de prod) :
// chacune devient un fichier `page/index.html`, servi tel quel par nginx.
// Les routes de l'app absentes de cette liste doivent figurer dans la liste
// SPA de nginx.conf, sinon nginx répond 404 : tests/routes-404.test.ts le vérifie.

export const STATIC_PRERENDER_ROUTES = [
  '/', '/about', '/app', '/reco-src', '/faq', '/partenaires', '/telecharger', '/contact',
  '/pricing', '/privacy', '/terms', '/mentions-legales', '/extension-asv', '/press',
  '/suppression-compte', '/securite-enfants', '/child-safety', '/charte-editoriale',
  '/editorial-guidelines', '/accessibilite', '/accessibility',
];

/**
 * Page « introuvable » pré-rendue : nginx la renvoie avec un code 404 pour toute
 * adresse inconnue (au lieu de l'accueil avec un code 200, une « soft 404 »).
 */
export const NOT_FOUND_ROUTE = '/404';
