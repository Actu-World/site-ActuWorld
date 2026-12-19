import { useEffect, useState } from 'react';
import { fetchArticles, type PublicArticleCard } from '../lib/articles';

/** Au-delà, l'accueil s'affiche (et se pré-rend) sans les articles. */
const WAIT_MS = 4000;

/**
 * Trois derniers articles de la rédaction, pour l'accueil. `settled` passe à
 * vrai quand la liste est arrivée, a échoué ou a trop tardé : l'accueil attend
 * ce moment pour émettre ses balises, ce qui déclenche la capture du pré-rendu.
 * Ainsi les liens vers les articles sont dans le HTML de l'accueil, la page
 * que Google juge la plus importante du site (SEO 19/12/2026).
 */
export function useLatestArticles(count = 3) {
  const [articles, setArticles] = useState<PublicArticleCard[]>([]);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => setSettled(true), WAIT_MS);
    fetchArticles(0, count)
      .then((res) => !cancelled && setArticles(res.articles))
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) setSettled(true);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [count]);

  return { articles, settled };
}
