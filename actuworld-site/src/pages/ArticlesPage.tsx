import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Section } from '../components/Section';
import { H2 } from '../components/H2';
import { PageMeta } from '../components/PageMeta';
import { JsonLd } from '../components/JsonLd';
import { PageWrapper } from '../components/animations';
import { PrerenderedContent } from '../components/PrerenderedContent';
import { isPrerendering, prerenderedHtml } from '../lib/prerendered';
import { useLanguage } from '../i18n/LanguageContext';
import { FeaturedArticle, ArticleRow } from '../components/articles/ArticleCards';
import { resolveAvatarUrl, initialsFromName } from '../lib/studio/images';
import {
  ArticleNotFoundError, articlePath, authorName, authorPath, fetchArticleIndex, fetchArticles,
  fetchAuthorArticles, themeDescription, themePath, themeTitle,
  type PublicArticleCard, type PublicArticlesPage, type PublicAuthorPage,
} from '../lib/articles';
import { articleAuthors, indexedThemes, MIN_THEME_ARTICLES, type ArticleGroup } from '../lib/sitemap';

const PAGE_SIZE = 12;
const SITE = 'https://www.actuworld.fr';

/**
 * /articles, /articles/theme/:theme et /articles/auteur/:username : la même
 * liste, filtrée par thème ou par compte de la rédaction. Les pages de thèmes et
 * d'auteurs donnent à Google une page par sujet et par signature, et relient les
 * articles entre eux.
 */
export default function ArticlesPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const { theme, username } = useParams();
  const { pathname } = useLocation();

  const [articles, setArticles] = useState<PublicArticleCard[]>([]);
  const [author, setAuthor] = useState<PublicAuthorPage['author'] | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [themes, setThemes] = useState<ArticleGroup[]>([]);
  const [authors, setAuthors] = useState<ArticleGroup[]>([]);
  const [navReady, setNavReady] = useState(false);

  const load = (n: number): Promise<PublicArticlesPage | PublicAuthorPage> =>
    username ? fetchAuthorArticles(username, n, PAGE_SIZE) : fetchArticles(n, PAGE_SIZE, theme);

  useEffect(() => {
    let cancelled = false;
    // Navigation par thème et par auteur : facultative, la page s'affiche sans.
    const nav = fetchArticleIndex()
      .then((index) => {
        if (cancelled) return;
        setThemes(indexedThemes(index.articles));
        setAuthors(articleAuthors(index.articles));
      })
      .catch(() => undefined);
    const list = load(0)
      .then((res) => {
        if (cancelled) return;
        setArticles(res.articles);
        setHasMore(res.has_more);
        if ('author' in res) setAuthor(res.author);
        setStatus('ready');
      })
      .catch((err) => !cancelled && setStatus(err instanceof ArticleNotFoundError ? 'notfound' : 'error'));
    // Le pré-rendu capture la page quand PageMeta est monté : on attend aussi la navigation.
    Promise.all([nav, list]).then(() => !cancelled && setNavReady(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une page par adresse (Routes key=pathname)
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await load(page + 1);
      setArticles((prev) => [...prev, ...res.articles.filter((a) => !prev.some((p) => p.id === a.id))]);
      setHasMore(res.has_more);
      setPage(page + 1);
    } finally {
      setLoadingMore(false);
    }
  };

  // API lente ou en panne : on garde la liste pré-rendue et ses balises.
  const prerendered = status === 'loading' || status === 'error' ? prerenderedHtml(pathname) : null;
  if (prerendered) return <PrerenderedContent html={prerendered} />;

  // Titre, texte d'en-tête, balises et fil d'Ariane selon la page.
  const name = author ? authorName(author) : username ? `@${username}` : null;
  const themeName = theme ? themeTitle(theme, isEnglish) : null;
  const path = username ? authorPath(username) : theme ? themePath(theme) : '/articles';
  const url = `${SITE}${path}`;

  const heading = name ?? themeName ?? t('Articles', 'Articles');
  const metaTitle = name
    ? t(`${name} : les articles de la rédaction`, `${name}: newsroom articles`)
    : themeName
      ? t(`${themeName} : les articles de la rédaction`, `${themeName}: newsroom articles`)
      : t("Articles | Le journal d'ActuWorld", 'Articles | The ActuWorld journal');
  const intro = username
    ? author?.bio?.trim() || t("Un compte de la rédaction d'ActuWorld.", 'An ActuWorld newsroom account.')
    : theme
      ? `${themeDescription(theme, isEnglish) ?? themeName}. ${t(
          "Les articles de la rédaction d'ActuWorld sur ce thème, chacun avec ses sources relues par ASV.",
          'ActuWorld newsroom articles on this topic, each with its sources reread by ASV.'
        )}`
      : t(
          "Les articles de la rédaction, publiés dans l'app ActuWorld. Chaque source citée est relue par ASV : dit-elle vraiment ce que l'article lui fait dire ?",
          'Articles from the newsroom, published in the ActuWorld app. Every cited source is reread by ASV: does it really say what the article claims?'
        );
  const metaDescription = !username && !theme
    ? t(
        "Les articles de la rédaction d'ActuWorld : sciences, société, culture, sport et actualité, chacun avec ses sources vérifiées par ASV.",
        'Articles from the ActuWorld newsroom: science, society, culture, sport and news, each with its sources checked by ASV.'
      )
    : shorten(intro, 160);
  // Page de thème trop maigre (un seul article) : accessible, mais pas indexée.
  const thin = Boolean(theme) && status === 'ready' && !hasMore && articles.length < MIN_THEME_ARTICLES;
  // Une panne passagère de l'API ne doit pas sortir la page de Google. Au build,
  // si : l'erreur serait figée dans le HTML pré-rendu.
  const noindex = status === 'notfound' || thin || (status === 'error' && isPrerendering());
  const avatar = author ? resolveAvatarUrl(author.avatar_url, author.avatar_updated_at) : null;

  const [featured, ...rest] = articles;
  const crumbs = [
    { name: 'ActuWorld', item: `${SITE}/` },
    { name: 'Articles', item: `${SITE}/articles` },
    ...(theme || username ? [{ name: heading, item: url }] : []),
  ];

  return (
    <PageWrapper className="min-h-screen bg-aw-bg text-aw-text">
      {/* Balises émises une fois tout chargé : le pré-rendu capture la page pleine. */}
      {status !== 'loading' && navReady && (
        <PageMeta
          title={metaTitle}
          tabTitle={username || theme ? undefined : metaTitle}
          description={metaDescription}
          path={path}
          image={username && avatar ? avatar : undefined}
          noindex={noindex}
        />
      )}
      {status === 'ready' && articles.length > 0 && (
        <JsonLd
          data={
            username && author
              ? {
                  '@context': 'https://schema.org',
                  '@type': 'ProfilePage',
                  url,
                  mainEntity: {
                    '@type': 'Organization',
                    name: heading,
                    url,
                    description: author.bio ?? undefined,
                    image: avatar ?? undefined,
                    knowsAbout: author.expertise ?? undefined,
                    parentOrganization: { '@type': 'Organization', name: 'ActuWorld', url: SITE },
                  },
                  hasPart: itemList(articles),
                }
              : {
                  '@context': 'https://schema.org',
                  '@type': 'CollectionPage',
                  name: heading,
                  url,
                  mainEntity: itemList(articles),
                }
          }
        />
      )}
      {(theme || username) && status === 'ready' && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
          }}
        />
      )}

      <Section className="pt-10 md:pt-20 pb-8 md:pb-12">
        <div className="max-w-3xl">
          {(theme || username) && (
            <nav aria-label={t("Fil d'Ariane", 'Breadcrumb')} className="caption text-aw-muted flex items-center gap-1.5 mb-8">
              <Link to="/articles" className="hover:text-aw-text">{t('Articles', 'Articles')}</Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{username ? t('La rédaction', 'Newsroom') : t('Thèmes', 'Topics')}</span>
            </nav>
          )}
          {username ? (
            <div className="flex items-center gap-5">
              {avatar ? (
                <img src={avatar} alt="" width={80} height={80} className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover border border-aw shrink-0" />
              ) : (
                <span className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-aw-surface grid place-items-center text-xl font-semibold shrink-0" aria-hidden="true">
                  {initialsFromName(heading)}
                </span>
              )}
              <div>
                <H2 as="h1">{heading}</H2>
                {author?.expertise && <p className="caption text-aw-muted mt-1">{author.expertise}</p>}
              </div>
            </div>
          ) : (
            <H2 as="h1" kicker={theme ? t('Thème', 'Topic') : undefined}>{heading}</H2>
          )}
          {status !== 'notfound' && <p className="lead mt-5">{intro}</p>}
        </div>

        {!username && themes.length > 0 && (
          <TopicNav
            label={t('Thèmes', 'Topics')}
            items={themes.map((g) => ({ to: themePath(g.key), name: themeTitle(g.key, isEnglish), count: g.count, current: g.key === theme }))}
          />
        )}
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

        {status === 'notfound' && (
          <div>
            <p className="lead">{t("Ce compte ne publie pas d'articles sur le site.", "This account doesn't publish articles on the site.")}</p>
            <Link to="/articles" className="btn-primary mt-8">{t('Voir les articles', 'See articles')}</Link>
          </div>
        )}

        {status === 'ready' && articles.length === 0 && (
          <div>
            <p className="text-aw-muted">
              {theme ? t('Aucun article dans ce thème pour le moment.', 'No articles on this topic yet.') : t('Aucun article publié pour le moment.', 'No articles published yet.')}
            </p>
            {theme && <Link to="/articles" className="btn-link mt-4">{t('Voir tous les articles', 'See all articles')}</Link>}
          </div>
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
          </>
        )}

        {status !== 'loading' && authors.some((g) => g.key !== username) && (
          <TopicNav
            label={username ? t('Les autres comptes de la rédaction', 'The rest of the newsroom') : t('La rédaction', 'The newsroom')}
            items={authors
              .filter((g) => g.key !== username)
              .map((g) => ({ to: authorPath(g.key), name: g.label || `@${g.key}`, count: g.count, current: false }))}
            className="mt-16"
          />
        )}

        {status === 'ready' && featured && (
          <div className="mt-16 card p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-semibold">{t('Réagis dans l’app', 'Join the conversation in the app')}</h2>
              <p className="text-aw-muted mt-1">
                {t('Commentaires, votes de confiance et dépêches du jour : tout se passe dans ActuWorld.', 'Comments, trust votes and daily briefs: it all happens in ActuWorld.')}
              </p>
            </div>
            <Link to="/telecharger" className="btn-primary self-start md:self-auto">{t("Télécharger l'app", 'Get the app')}</Link>
          </div>
        )}
      </Section>
    </PageWrapper>
  );
}

/** Liens vers les pages de thèmes ou d'auteurs, avec le nombre d'articles. */
function TopicNav({ label, items, className = 'mt-8' }: {
  label: string;
  items: { to: string; name: string; count: number; current: boolean }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <h2 className="eyebrow mb-3">{label}</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              aria-current={item.current ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 py-1.5 caption transition-colors ${
                item.current ? 'border-aw-text bg-aw-text text-aw-bg' : 'border-aw text-aw-text hover:bg-aw-surface'
              }`}
            >
              {item.name}
              <span className={item.current ? 'opacity-70' : 'text-aw-muted'}>{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function itemList(articles: PublicArticleCard[]) {
  return {
    '@type': 'ItemList',
    itemListElement: articles.map((a, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE}${articlePath(a)}`,
      name: a.title,
    })),
  };
}

function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
