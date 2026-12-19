import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Section } from '../Section';
import { H2 } from '../H2';
import { ArticleTile } from '../articles/ArticleCards';
import type { PublicArticleCard } from '../../lib/articles';

export function LatestArticles({ articles, isEnglish }: { articles: PublicArticleCard[]; isEnglish: boolean }) {
  if (articles.length === 0) return null;
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  return (
    <Section id="articles">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <H2 kicker={t('Le journal', 'The journal')}>{t('Les derniers articles de la rédaction', 'Latest from the newsroom')}</H2>
        <Link to="/articles" className="btn-link">
          {t('Tous les articles', 'All articles')}
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-10 md:grid-cols-3 md:gap-8">
        {articles.map((a) => (
          <li key={a.id}>
            <ArticleTile article={a} isEnglish={isEnglish} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
