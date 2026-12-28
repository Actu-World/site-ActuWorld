import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, ExternalLink, Smartphone } from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { JsonLd } from '../components/JsonLd';
import { PageWrapper } from '../components/animations';
import { PrerenderedContent } from '../components/PrerenderedContent';
import { isPrerendering, prerenderedHtml } from '../lib/prerendered';
import { useLanguage } from '../i18n/LanguageContext';
import { ArticleBody, ImageCredit, ZoomableImage } from '../components/articles/ArticleBody';
import { ImageLightbox } from '../components/articles/ImageLightbox';
import { ArticleKicker, ArticleTile, AsvChip } from '../components/articles/ArticleCards';
import { resolveAvatarUrl, initialsFromName } from '../lib/studio/images';
import { hostFromUrl } from '../lib/studio/journal';
import { safeHttpUrl } from '../lib/safeUrl';
import { detectMobilePlatform } from '../lib/stores';
import { OpenInAppButton, OpenInAppQr } from '../components/OpenInApp';
import {
  ArticleNotFoundError, articleDescription, articleIdFromParam, articlePath, authorName, authorPath,
  collectArticleImages, fetchArticle, formatArticleDate, themeLabel, themePath, type PublicArticle,
} from '../lib/articles';

/** Note ASV sur 10 (une décimale au plus), ou null. */
function score(value: number | null): string | null {
  if (value == null || Number.isNaN(value)) return null;
  return `${Math.round(value * 10) / 10}/10`;
}

export default function ArticlePage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const { slugId } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const id = articleIdFromParam(slugId);

  const [article, setArticle] = useState<PublicArticle | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound' | 'error'>(id ? 'loading' : 'notfound');
  /** Image ouverte dans la visionneuse (index dans `images`), ou null. */
  const [zoomed, setZoomed] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setStatus('loading');
    fetchArticle(id)
      .then((a) => {
        if (cancelled) return;
        setArticle(a);
        setStatus('ready');
        // Titre modifié depuis le partage du lien : on remet l'adresse exacte.
        const canonical = articlePath(a);
        if (window.location.pathname !== canonical) navigate(canonical, { replace: true });
      })
      .catch((err) => !cancelled && setStatus(err instanceof ArticleNotFoundError ? 'notfound' : 'error'));
    return () => { cancelled = true; };
  }, [id, navigate]);

  // API lente ou en panne : on garde l'article pré-rendu et ses balises.
  const prerendered = status === 'loading' || status === 'error' ? prerenderedHtml(pathname) : null;
  if (prerendered) return <PrerenderedContent html={prerendered} />;

  if (status === 'notfound' || status === 'error') {
    return (
      <PageWrapper className="min-h-[70vh] bg-aw-bg text-aw-text">
        <PageMeta
          title={t('Article introuvable', 'Article not found')}
          description={t("Cet article n'existe pas ou n'est plus publié.", 'This article does not exist or is no longer published.')}
          path={status === 'notfound' ? '/articles' : pathname}
          // Une panne passagère de l'API ne doit pas sortir l'article de Google.
          // Au build, si : l'erreur serait figée dans le HTML pré-rendu.
          noindex={status === 'notfound' || isPrerendering()}
        />
        <div className="max-w-3xl mx-auto container-px py-20 md:py-28">
          <p className="eyebrow mb-4">{t('Articles', 'Articles')}</p>
          <h1 className="display">
            {status === 'notfound'
              ? t("Cet article n'est plus en ligne.", 'This article is no longer online.')
              : t("L'article ne se charge pas.", "The article can't be loaded.")}
          </h1>
          <p className="lead mt-6">
            {status === 'notfound'
              ? t('Il a peut-être été retiré par son auteur. Les autres articles de la rédaction t’attendent.', 'It may have been removed by its author. The other newsroom articles are waiting for you.')
              : t('Réessaie dans un instant.', 'Try again in a moment.')}
          </p>
          <Link to="/articles" className="btn-primary mt-10">{t('Voir les articles', 'See articles')}</Link>
        </div>
      </PageWrapper>
    );
  }

  if (status === 'loading' || !article) {
    return (
      <div className="min-h-[80vh] max-w-3xl mx-auto container-px pt-12 space-y-5" aria-busy="true" aria-label={t("Chargement de l'article", 'Loading article')}>
        <div className="h-4 w-40 rounded bg-aw-surface" />
        <div className="h-12 w-full rounded bg-aw-surface" />
        <div className="h-12 w-2/3 rounded bg-aw-surface" />
        <div className="aspect-[3/2] w-full rounded-[20px] bg-aw-surface mt-8" />
      </div>
    );
  }

  const path = articlePath(article);
  const url = `https://www.actuworld.fr${path}`;
  const description = articleDescription(article);
  const name = authorName(article.author);
  const handle = article.author?.username ?? null;
  const avatar = resolveAvatarUrl(article.author?.avatar_url, article.author?.avatar_updated_at);
  const date = formatArticleDate(article.published_at, isEnglish);
  const updated = formatArticleDate(article.updated_at, isEnglish);
  const theme = themeLabel(article.primary_theme, isEnglish);
  const faithfulness = score(article.asv.faithfulness_score);
  const publisher = score(article.asv.publisher_score);
  // Téléphone : bouton qui ouvre l'app. Ordinateur : QR code (aucune app à ouvrir).
  const isMobile = detectMobilePlatform() !== null;
  const images = collectArticleImages(article);
  const openImage = (key: 'cover' | number) => {
    const i = images.findIndex((img) => img.key === key);
    if (i >= 0) setZoomed(i);
  };

  return (
    <PageWrapper className="bg-aw-bg text-aw-text">
      <PageMeta
        title={article.title}
        description={description}
        path={path}
        image={article.cover_image_url ?? undefined}
        type="article"
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.title.slice(0, 110),
          description,
          image: article.cover_image_url ? [article.cover_image_url] : undefined,
          datePublished: article.published_at ?? undefined,
          dateModified: article.updated_at ?? article.published_at ?? undefined,
          mainEntityOfPage: url,
          url,
          articleSection: theme ?? undefined,
          keywords: article.tags.length ? article.tags.join(', ') : undefined,
          author: { '@type': 'Organization', name, url: handle ? `https://www.actuworld.fr${authorPath(handle)}` : 'https://www.actuworld.fr' },
          publisher: {
            '@type': 'Organization',
            name: 'ActuWorld',
            url: 'https://www.actuworld.fr',
            logo: { '@type': 'ImageObject', url: 'https://www.actuworld.fr/icon-512.png' },
          },
          citation: article.sources.map((s) => s.url),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'ActuWorld', item: 'https://www.actuworld.fr/' },
            { '@type': 'ListItem', position: 2, name: 'Articles', item: 'https://www.actuworld.fr/articles' },
            ...(theme && article.primary_theme
              ? [{ '@type': 'ListItem', position: 3, name: theme, item: `https://www.actuworld.fr${themePath(article.primary_theme)}` }]
              : []),
            { '@type': 'ListItem', position: theme && article.primary_theme ? 4 : 3, name: article.title, item: url },
          ],
        }}
      />

      <article className="pb-16 md:pb-24">
        <header className="max-w-3xl mx-auto container-px pt-8 md:pt-14">
          <nav aria-label={t("Fil d'Ariane", 'Breadcrumb')} className="caption text-aw-muted flex items-center gap-1.5 mb-8">
            <Link to="/articles" className="hover:text-aw-text">{t('Articles', 'Articles')}</Link>
            {theme && article.primary_theme && (
              <>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                <Link to={themePath(article.primary_theme)} className="hover:text-aw-text">{theme}</Link>
              </>
            )}
          </nav>
          <ArticleKicker article={article} isEnglish={isEnglish} />
          <h1 className="mt-4 text-[clamp(2rem,4.2vw,3rem)] leading-[1.08] tracking-[-0.02em] font-bold [text-wrap:balance]">
            {article.title}
          </h1>
          {article.dek && <p className="lead mt-5 max-w-none">{article.dek}</p>}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-aw py-4">
            <div className="flex items-center gap-3">
              {avatar ? (
                <img src={avatar} alt="" width={44} height={44} className="w-11 h-11 rounded-full object-cover border border-aw" />
              ) : (
                <span className="w-11 h-11 rounded-full bg-aw-surface grid place-items-center font-semibold" aria-hidden="true">
                  {initialsFromName(name)}
                </span>
              )}
              <div>
                <p className="body-semi">
                  {handle ? (
                    <Link to={authorPath(handle)} rel="author" className="hover:underline underline-offset-4">{name}</Link>
                  ) : name}
                </p>
                <p className="caption text-aw-muted">
                  {article.author?.expertise && <>{article.author.expertise} · </>}
                  {date && <time dateTime={article.published_at ?? undefined}>{date}</time>}
                  {updated && updated !== date && <> · {t('mis à jour le', 'updated')} {updated}</>}
                </p>
              </div>
            </div>
            <AsvChip label={article.asv.label} color={article.asv.label_color} />
          </div>
        </header>

        {article.cover_image_url && (
          <figure className="max-w-5xl mx-auto container-px mt-10">
            <ZoomableImage onOpen={() => openImage('cover')} label={t("Agrandir l'image", 'Enlarge image')} className="rounded-[20px]">
              <img
                src={article.cover_image_url}
                alt=""
                fetchPriority="high"
                width={1600}
                height={1067}
                className="w-full aspect-[3/2] object-cover rounded-[20px] border border-aw"
              />
            </ZoomableImage>
            <ImageCredit
              credit={{ credit_kind: article.cover_credit_kind, credit: article.cover_credit, credit_url: article.cover_credit_url }}
              authorHandle={handle}
              isEnglish={isEnglish}
              className="mt-2"
            />
          </figure>
        )}

        <div className="max-w-[68ch] mx-auto container-px mt-10 md:mt-14">
          <ArticleBody blocks={article.blocks} authorHandle={handle} isEnglish={isEnglish} onImageClick={openImage} />

          {article.sources.length > 0 && (
            <section className="mt-14 pt-8 border-t border-aw" aria-labelledby="sources-title">
              <h2 id="sources-title" className="text-xl font-semibold mb-4">{t('Sources', 'Sources')}</h2>
              <ol className="space-y-3 list-decimal pl-5 marker:text-aw-muted">
                {article.sources.map((s) => {
                  const href = safeHttpUrl(s.url);
                  return (
                    <li key={s.url} className="pl-1">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener nofollow" className="link font-medium inline-flex items-start gap-1">
                          {s.title?.trim() || hostFromUrl(s.url)}
                          <ExternalLink className="w-3.5 h-3.5 mt-1.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span>{s.title?.trim() || s.url}</span>
                      )}
                      <span className="block caption text-aw-muted">{s.publisher || hostFromUrl(s.url)}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {(faithfulness || publisher) && (
            <section className="mt-10 card p-6" aria-labelledby="asv-title">
              <h2 id="asv-title" className="text-lg font-semibold">{t('Ce que dit ASV de ces sources', 'What ASV says about these sources')}</h2>
              <p className="text-aw-muted mt-1 text-[15px]">
                {t(
                  "ASV ne dit pas si un article est vrai ou faux. Il vérifie que les sources citées disent bien ce que l'article leur fait dire, et qui les publie.",
                  "ASV doesn't say whether an article is true or false. It checks that the cited sources really say what the article claims, and who publishes them."
                )}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-4">
                {faithfulness && (
                  <div>
                    <dt className="caption text-aw-muted">{t('Fidélité aux sources', 'Faithfulness to sources')}</dt>
                    <dd className="text-2xl font-bold tabular mt-1">{faithfulness}</dd>
                  </div>
                )}
                {publisher && (
                  <div>
                    <dt className="caption text-aw-muted">{t('Transparence des éditeurs', 'Publisher transparency')}</dt>
                    <dd className="text-2xl font-bold tabular mt-1">{publisher}</dd>
                  </div>
                )}
              </dl>
              <Link to="/reco-src" className="btn-link mt-5">
                {t('Comment ASV vérifie', 'How ASV checks')} <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </section>
          )}

          {isMobile ? (
            <div className="mt-10 flex flex-col gap-4 rounded-[20px] bg-aw-surface p-6">
              <div className="flex items-start gap-3">
                <Smartphone className="w-6 h-6 text-aw-primary shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-[15px]">
                  {t('Commente, vote ta confiance et suis la rédaction dans l’app.', 'Comment, vote your trust and follow the newsroom in the app.')}
                </p>
              </div>
              <OpenInAppButton path={`journal/${article.id}`} className="btn-primary self-start">
                {t("Ouvrir dans l'app", 'Open in the app')}
              </OpenInAppButton>
            </div>
          ) : (
            <div className="mt-10 flex items-center gap-6 rounded-[20px] bg-aw-surface p-6">
              <OpenInAppQr
                path={`journal/${article.id}`}
                size={104}
                label={t("QR code pour ouvrir l'article dans l'app", 'QR code to open the article in the app')}
              />
              <div>
                <p className="body-semi">{t('Lis la suite dans l’app', 'Continue in the app')}</p>
                <p className="text-[15px] text-aw-muted mt-1">
                  {t(
                    "Scanne avec ton téléphone : l'article s'ouvre dans ActuWorld, pour commenter et voter ta confiance.",
                    'Scan with your phone: the article opens in ActuWorld, to comment and vote your trust.'
                  )}
                </p>
                <Link to="/telecharger" className="btn-link mt-2">
                  {t("Télécharger l'app", 'Get the app')} <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {article.related.length > 0 && (
          <section className="max-w-6xl mx-auto container-px mt-20 md:mt-28" aria-labelledby="related-title">
            <div className="flex items-end justify-between gap-4 mb-8">
              <h2 id="related-title" className="text-2xl md:text-3xl font-bold">{t('À lire aussi', 'Read next')}</h2>
              <Link to="/articles" className="btn-link">
                {t('Tous les articles', 'All articles')} <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {article.related.map((r) => <ArticleTile key={r.id} article={r} isEnglish={isEnglish} />)}
            </div>
          </section>
        )}
      </article>

      {zoomed !== null && (
        <ImageLightbox
          images={images}
          index={zoomed}
          onIndex={setZoomed}
          onClose={() => setZoomed(null)}
          authorHandle={handle}
          isEnglish={isEnglish}
        />
      )}
    </PageWrapper>
  );
}
