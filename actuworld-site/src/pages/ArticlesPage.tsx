import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Section } from '../components/Section';
import { H2 } from '../components/H2';
import { PageMeta } from '../components/PageMeta';
import { JsonLd } from '../components/JsonLd';
import { PageWrapper } from '../components/animations';
import { useLanguage } from '../i18n/LanguageContext';
import { FeaturedArticle, ArticleRow } from '../components/articles/ArticleCards';
import { articlePath, fetchArticles, type PublicArticleCard } from '../lib/articles';

const PAGE_SIZE = 12;

export default function ArticlesPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);

  const [articles, setArticles] = useState<PublicArticleCard[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchArticles(0, PAGE_SIZE)
      .then((res) => {
        if (cancelled) return;
        setArticles(res.articles);
        setHasMore(res.has_more);
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => { cancelled = true; };
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await fetchArticles(page + 1, PAGE_SIZE);
      setArticles((prev) => [...prev, ...res.articles.filter((a) => !prev.some((p) => p.id === a.id))]);
      setHasMore(res.has_more);
      setPage(page + 1);
    } finally {
      setLoadingMore(false);
    }
  };

  const [featured, ...rest] = articles;

  return (
    <PageWrapper className="min-h-screen bg-aw-bg text-aw-text">
      {/* Balises émises une fois la liste chargée : le pré-rendu capture la page pleine. */}
      {status !== 'loading' && (
        <PageMeta
          title={t("Articles | Le journal d'ActuWorld", 'Articles | The ActuWorld journal')}
          tabTitle={t("Articles | Le journal d'ActuWorld", 'Articles | The ActuWorld journal')}
          description={t(
            "Les articles de la rédaction d'ActuWorld : sciences, société, culture, sport et actualité, chacun avec ses sources vérifiées par ASV.",
            "Articles from the ActuWorld newsroom: science, society, culture, sport and news, each with its sources checked by ASV."
          )}
          path="/articles"
        />
      )}
      {status === 'ready' && articles.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: t("Articles d'ActuWorld", 'ActuWorld articles'),
            url: 'https://www.actuworld.fr/articles',
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: articles.map((a, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `https://www.actuworld.fr${articlePath(a)}`,
                name: a.title,
              })),
            },
          }}
        />
      )}

      <Section className="pt-10 md:pt-20 pb-8 md:pb-12">
        <div className="max-w-3xl">
          <H2 as="h1">{t('Articles', 'Articles')}</H2>
          <p className="lead mt-5">
            {t(
              "Les articles de la rédaction, publiés dans l'app ActuWorld. Chaque source citée est relue par ASV : dit-elle vraiment ce que l'article lui fait dire ?",
              "Articles from the newsroom, published in the ActuWorld app. Every cited source is reread by ASV: does it really say what the article claims?"
            )}
          </p>
        </div>
      </Section>

      <Section className="pt-0 pb-16 md:pb-28">
        {status === 'loading' && (
          <div className="space-y-6" aria-busy="true" aria-label={t('Chargement des articles', 'Loading articles')}>
            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="aspect-[3/2] rounded-[20px] bg-aw-surface" />
              <div className="space-y-4 self-center">
                <div className="h-4 w-32 rounded bg-aw-surface" />
                <div className="h-9 w-full rounded bg-aw-surface" />
                <div className="h-9 w-3/4 rounded bg-aw-surface" />
              </div>
            </div>
          </div>
        )}

        {status === 'error' && (
          <p className="text-aw-muted">
            {t('Les articles ne se chargent pas pour le moment. Réessaie dans un instant.', "Articles can't be loaded right now. Try again in a moment.")}
          </p>
        )}

        {status === 'ready' && articles.length === 0 && (
          <p className="text-aw-muted">{t('Aucun article publié pour le moment.', 'No articles published yet.')}</p>
        )}

        {status === 'ready' && featured && (
          <>
            <FeaturedArticle article={featured} isEnglish={isEnglish} />

            {rest.length > 0 && (
              <ul className="mt-12 md:mt-16 border-t border-aw divide-y divide-[var(--aw-border)]">
                {rest.map((a) => <ArticleRow key={a.id} article={a} isEnglish={isEnglish} />)}
              </ul>
            )}

            {hasMore && (
              <div className="mt-10 flex justify-center">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-outline">
                  {loadingMore ? t('Chargement…', 'Loading…') : t("Plus d'articles", 'More articles')}
                </button>
              </div>
            )}

            <div className="mt-16 card p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-xl md:text-2xl font-semibold">{t('Réagis dans l’app', 'Join the conversation in the app')}</h2>
                <p className="text-aw-muted mt-1">
                  {t('Commentaires, votes de confiance et dépêches du jour : tout se passe dans ActuWorld.', 'Comments, trust votes and daily briefs: it all happens in ActuWorld.')}
                </p>
              </div>
              <Link to="/telecharger" className="btn-primary self-start md:self-auto">{t("Télécharger l'app", 'Get the app')}</Link>
            </div>
          </>
        )}
      </Section>
    </PageWrapper>
  );
}
