import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import {
  articlePath, asvLabelText, authorName, formatArticleDate, formatLabel, themeLabel,
  type PublicArticleCard,
} from '../../lib/articles';
import { responsiveImage } from '../../lib/images';

/** Thème · format, au-dessus du titre. */
export function ArticleKicker({ article, isEnglish }: { article: PublicArticleCard; isEnglish: boolean }) {
  const parts = [themeLabel(article.primary_theme, isEnglish), formatLabel(article.format, isEnglish)].filter(Boolean);
  if (parts.length === 0) return null;
  return <p className="eyebrow">{parts.join(' · ')}</p>;
}

/** Libellé ASV avec sa pastille de couleur (couleurs sémantiques réservées aux scores). */
export function AsvChip({ label, color }: { label: string | null; color: string | null }) {
  const text = asvLabelText(label);
  if (!text) return null;
  return (
    <span className="inline-flex items-center gap-1.5 caption text-aw-muted">
      <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: color ?? undefined }} aria-hidden="true" />
      <span>ASV · {text}</span>
    </span>
  );
}

function Byline({ article, isEnglish }: { article: PublicArticleCard; isEnglish: boolean }) {
  const date = formatArticleDate(article.published_at, isEnglish);
  return (
    <p className="caption text-aw-muted">
      {authorName(article.author)}
      {date && <> · <time dateTime={article.published_at ?? undefined}>{date}</time></>}
    </p>
  );
}

/** Article à la une : grande image et chapeau. */
export function FeaturedArticle({ article, isEnglish }: { article: PublicArticleCard; isEnglish: boolean }) {
  return (
    <Link
      to={articlePath(article)}
      className="group grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10 items-center"
    >
      {article.cover_image_url && (
        <img
          {...responsiveImage(article.cover_image_url, '(min-width: 1152px) 620px, (min-width: 1024px) 55vw, 100vw')}
          alt=""
          fetchPriority="high"
          width={1200}
          height={800}
          className="w-full aspect-[3/2] object-cover rounded-[20px] border border-aw"
          style={{ boxShadow: 'var(--aw-shadow-sm)' }}
        />
      )}
      <div className="space-y-4">
        <ArticleKicker article={article} isEnglish={isEnglish} />
        <h2 className="text-[clamp(1.6rem,2.8vw,2.25rem)] leading-[1.12] font-bold [text-wrap:balance] group-hover:underline underline-offset-4 decoration-2">
          {article.title}
        </h2>
        {article.dek && <p className="lead">{article.dek}</p>}
        <div className="flex flex-col gap-2">
          <Byline article={article} isEnglish={isEnglish} />
          <AsvChip label={article.asv_label} color={article.asv_label_color} />
        </div>
      </div>
    </Link>
  );
}

/** Ligne de la liste éditoriale : texte à gauche, vignette à droite. */
export function ArticleRow({ article, isEnglish }: { article: PublicArticleCard; isEnglish: boolean }) {
  return (
    <li>
      <Link to={articlePath(article)} className="group grid grid-cols-[1fr_96px] sm:grid-cols-[1fr_180px] gap-4 sm:gap-8 py-6 items-start">
        <div className="space-y-2 min-w-0">
          <ArticleKicker article={article} isEnglish={isEnglish} />
          <h3 className="text-lg sm:text-xl leading-snug font-semibold [text-wrap:balance] group-hover:underline underline-offset-4">
            {article.title}
          </h3>
          {article.dek && <p className="hidden sm:block text-aw-muted leading-relaxed line-clamp-2">{article.dek}</p>}
          <Byline article={article} isEnglish={isEnglish} />
        </div>
        {article.cover_image_url ? (
          <img
            {...responsiveImage(article.cover_image_url, '(min-width: 640px) 180px, 96px', [480])}
            alt=""
            loading="lazy"
            width={360}
            height={240}
            className="w-full aspect-[3/2] object-cover rounded-xl border border-aw"
          />
        ) : <span />}
      </Link>
    </li>
  );
}

/** Carte compacte (articles liés, sous un article). */
export function ArticleTile({ article, isEnglish }: { article: PublicArticleCard; isEnglish: boolean }) {
  return (
    <Link to={articlePath(article)} className="group block space-y-3">
      {article.cover_image_url && (
        <img
          {...responsiveImage(article.cover_image_url, '(min-width: 768px) 360px, 100vw', [480, 800])}
          alt=""
          loading="lazy"
          width={480}
          height={320}
          className="w-full aspect-[3/2] object-cover rounded-xl border border-aw"
        />
      )}
      <ArticleKicker article={article} isEnglish={isEnglish} />
      <h3 className="text-lg leading-snug font-semibold [text-wrap:balance] group-hover:underline underline-offset-4">
        {article.title}
      </h3>
      <Byline article={article} isEnglish={isEnglish} />
    </Link>
  );
}
