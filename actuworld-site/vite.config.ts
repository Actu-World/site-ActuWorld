import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import prerender from '@prerenderer/rollup-plugin'
import PuppeteerRenderer from '@prerenderer/renderer-puppeteer'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { mergeArticlesIntoSitemap, articleRoutes, type SitemapArticle } from './src/lib/sitemap'
import { STATIC_PRERENDER_ROUTES, NOT_FOUND_ROUTE } from './src/lib/prerenderRoutes'
import { appendArticlesToLlms, buildNewsSitemap, buildRss, type FeedArticle } from './src/lib/feeds'

// Articles du journal (/articles) : liste lue sur l'API au build, pour les
// pré-rendre (articles, thèmes, auteurs) et les mettre dans le plan du site. Une API injoignable ne casse
// pas le build : le site sort sans pages d'articles pré-rendues.
const ARTICLES_API_URL = (process.env.ARTICLES_API_URL || process.env.VITE_API_URL || 'https://api.actuworld.fr/api').replace(/\/+$/, '')

async function fetchArticleIndex(): Promise<SitemapArticle[]> {
  try {
    const res = await fetch(`${ARTICLES_API_URL}/public/articles/index`, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = (await res.json()) as { articles?: SitemapArticle[] }
    return body.articles ?? []
  } catch (err) {
    console.warn(`[articles] liste indisponible (${ARTICLES_API_URL}) : ${(err as Error).message}. Build sans pages d'articles.`)
    return []
  }
}

/** Derniers articles complets (titre, chapeau, image) pour le flux RSS, Google News et llms.txt. */
const FEED_PAGES = 2
const FEED_PAGE_SIZE = 24

async function fetchLatestArticles(): Promise<FeedArticle[]> {
  const articles: FeedArticle[] = []
  try {
    for (let page = 0; page < FEED_PAGES; page++) {
      const res = await fetch(`${ARTICLES_API_URL}/public/articles?page=${page}&limit=${FEED_PAGE_SIZE}`, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const body = (await res.json()) as { articles?: FeedArticle[]; has_more?: boolean }
      articles.push(...(body.articles ?? []))
      if (!body.has_more) break
    }
  } catch (err) {
    console.warn(`[articles] derniers articles indisponibles : ${(err as Error).message}. Flux RSS et Google News vides.`)
  }
  return articles
}

/** Écrit dist/rss.xml et dist/news-sitemap.xml, complète dist/llms.txt. */
function articleFeeds(articles: FeedArticle[]): Plugin {
  let outDir = 'dist'
  return {
    name: 'actuworld-article-feeds',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const now = new Date()
      writeFileSync(resolve(outDir, 'rss.xml'), buildRss(articles, now))
      writeFileSync(resolve(outDir, 'news-sitemap.xml'), buildNewsSitemap(articles, now))
      const llms = resolve(outDir, 'llms.txt')
      if (existsSync(llms)) writeFileSync(llms, appendArticlesToLlms(readFileSync(llms, 'utf8'), articles))
      console.log(`[articles] rss.xml, news-sitemap.xml et llms.txt : ${articles.length} article(s)`)
    },
  }
}

/** Réécrit dist/sitemap.xml : sitemap statique + /articles + chaque article. */
function articlesSitemap(articles: SitemapArticle[]): Plugin {
  let outDir = 'dist'
  return {
    name: 'actuworld-articles-sitemap',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const target = resolve(outDir, 'sitemap.xml')
      if (!existsSync(target)) return
      writeFileSync(target, mergeArticlesIntoSitemap(readFileSync(target, 'utf8'), articles))
      console.log(`[articles] sitemap.xml : ${articles.length} article(s) ajouté(s)`)
    },
  }
}

// https://vite.dev/config/
/**
 * Site de dev (Cloudflare Pages, branche `dev`) : SITE_NOINDEX=true au build.
 * Jamais indexé, pour qu'un double du site ne fasse pas concurrence à la prod :
 * robots.txt qui interdit tout + en-tête X-Robots-Tag (fichier _headers de Pages).
 */
function noindexDevSite(): Plugin {
  let outDir = 'dist'
  return {
    name: 'actuworld-noindex-dev',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (process.env.SITE_NOINDEX !== 'true') return
      writeFileSync(resolve(outDir, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
      writeFileSync(resolve(outDir, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n')
      console.log('[dev] site non indexé (robots.txt + _headers)')
    },
  }
}

export default defineConfig(async ({ command }) => {
  // Pré-rendu DÉSACTIVÉ par défaut : l'environnement de build Vercel n'a pas les
  // bibliothèques système nécessaires à Chrome (libnspr4, libnss3…), ce qui fait
  // échouer Puppeteer. Le SEO de la home repose sur les balises statiques de
  // index.html ; Google rend le JS pour les sous-pages.
  // Pour générer le HTML pré-rendu dans un environnement compatible (Chrome + libs),
  // lancer le build avec ENABLE_PRERENDER=true.
  const shouldPrerender = process.env.ENABLE_PRERENDER === 'true'
  const articles = command === 'build' ? await fetchArticleIndex() : []
  const latest = command === 'build' ? await fetchLatestArticles() : []

  return {
    plugins: [react(), articlesSitemap(articles), articleFeeds(latest), noindexDevSite()],
    build: {
      rollupOptions: {
        output: {
          // Bibliothèques à part du code du site : elles changent rarement, donc
          // leur fichier (et son hash) reste le même d'un déploiement à l'autre
          // et le navigateur le garde en cache. Téléchargées en parallèle.
          manualChunks(id: string) {
            if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)\//.test(id)) return 'react'
            if (/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion'
          },
        },
        plugins: shouldPrerender
          ? [
              prerender({
                routes: [...STATIC_PRERENDER_ROUTES, ...articleRoutes(articles), NOT_FOUND_ROUTE],
                renderer: new PuppeteerRenderer({
                  // Attente DÉTERMINISTE : le composant <PageMeta>, rendu par CHAQUE
                  // page à l'intérieur de son chunk lazy, émet l'événement
                  // 'prerender-ready' une fois le contenu de la route monté. On
                  // capture le HTML à ce moment précis. Évite de figer l'écran de
                  // chargement (fallback Suspense) comme le faisait l'attente par
                  // temps fixe — critique pour la home (plus gros chunk).
                  renderAfterDocumentEvent: 'prerender-ready',
                  // Lu par main.tsx : pendant le pré-rendu, pas d'animation
                  // d'entrée, pour capturer le contenu visible (et non en opacity 0).
                  inject: { prerendering: true },
                  timeout: 20000,
                  // --no-sandbox : requis quand le build tourne en root (Docker).
                  args: ['--no-sandbox', '--disable-setuid-sandbox'],
                  // Borne la concurrence pour éviter un pic mémoire en CI/conteneur.
                  maxConcurrentRoutes: 4,
                }),
              }),
            ]
          : [],
      },
    },
  }
})
