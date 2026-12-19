import type { ReactNode } from 'react';
import { responsiveImage } from '../../lib/images';
import type { PublicArticleBlock } from '../../lib/articles';
import { renderInline } from '../../lib/renderInline';
import { creditLinkUrl, formatImageCredit, type ImageCreditFields } from '../../lib/studio/imageCredit';

// Corps d'un article sur le site : mêmes blocs que l'app (ArticleRenderer),
// typographie de lecture web (corps 18 px, colonne ≤ 68 caractères).

export function ImageCredit({ credit, authorHandle, isEnglish, className = '' }: {
  credit: ImageCreditFields | null | undefined;
  authorHandle: string | null;
  isEnglish: boolean;
  className?: string;
}) {
  const line = formatImageCredit(credit, { authorHandle, isEnglish });
  if (!line) return null;
  const href = creditLinkUrl(credit);
  return (
    <p className={`caption text-aw-muted ${className}`}>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">{line}</a> : line}
    </p>
  );
}

/** Image cliquable : ouvre la visionneuse (bouton pour le clavier et les lecteurs d'écran). */
export function ZoomableImage({ onOpen, label, className = '', children }: {
  onOpen?: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  if (!onOpen) return <>{children}</>;
  return (
    <button type="button" onClick={onOpen} aria-label={label} className={`block w-full cursor-zoom-in rounded-2xl ${className}`}>
      {children}
    </button>
  );
}

export function ArticleBody({ blocks, authorHandle, isEnglish, onImageClick }: {
  blocks: PublicArticleBlock[];
  authorHandle: string | null;
  isEnglish: boolean;
  /** Clic sur une image du texte (index du bloc) : ouvre la visionneuse. */
  onImageClick?: (blockIndex: number) => void;
}) {
  const zoomLabel = isEnglish ? 'Enlarge image' : "Agrandir l'image";
  const firstParaIndex = blocks.findIndex((b) => b.type === 'paragraph' && b.text.trim().length > 0);

  return (
    <div className="text-[17px] md:text-[18px] leading-[1.7] text-aw-text">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const Tag = block.level === 3 ? 'h3' : 'h2';
            return (
              <Tag key={index} className={`${Tag === 'h2' ? 'text-2xl md:text-[1.75rem]' : 'text-xl'} leading-tight font-semibold mt-10 mb-4`}>
                {block.text}
              </Tag>
            );
          }
          case 'paragraph': {
            if (!block.text.trim()) return null;
            if (index === firstParaIndex) {
              return (
                <p key={index} className="mb-6 whitespace-pre-line [text-wrap:pretty]">
                  <span className="float-left font-[Platypi] text-[3.4rem] leading-[0.9] font-bold mr-2 mt-1 text-aw-primary">
                    {block.text.slice(0, 1)}
                  </span>
                  {renderInline(block.text.slice(1), `p-${index}-`)}
                </p>
              );
            }
            return (
              <p key={index} className="mb-6 whitespace-pre-line [text-wrap:pretty]">
                {renderInline(block.text, `p-${index}-`)}
              </p>
            );
          }
          case 'quote':
            return block.text.trim() ? (
              <blockquote key={index} className="my-8 pl-5 border-l-[3px] border-aw-primary">
                <p className="font-[Platypi] text-xl md:text-2xl leading-snug">« {block.text} »</p>
                {block.author && <footer className="caption text-aw-muted mt-3">{block.author}</footer>}
              </blockquote>
            ) : null;
          case 'divider':
            return <hr key={index} className="border-aw my-10 w-24 mx-auto" />;
          case 'image':
            return block.image_url ? (
              <figure key={index} className="my-8">
                <ZoomableImage onOpen={onImageClick && (() => onImageClick(index))} label={zoomLabel}>
                  <img
                    {...responsiveImage(block.image_url, '(min-width: 800px) 768px, 100vw')}
                    alt={block.caption ?? ''}
                    loading="lazy"
                    width={1200}
                    height={675}
                    className="w-full h-auto rounded-2xl border border-aw object-cover"
                  />
                </ZoomableImage>
                {block.caption && <figcaption className="text-aw-muted text-sm italic mt-2">{block.caption}</figcaption>}
                <ImageCredit credit={block} authorHandle={authorHandle} isEnglish={isEnglish} className="mt-1" />
              </figure>
            ) : null;
          case 'image_text': {
            const alignRight = (block.align ?? 'left') === 'right';
            return (
              <div key={index} className="my-8 flow-root">
                {block.image_url && (
                  <figure className={`w-[42%] max-w-[240px] mb-2 ${alignRight ? 'float-right ml-5' : 'float-left mr-5'}`}>
                    <ZoomableImage onOpen={onImageClick && (() => onImageClick(index))} label={zoomLabel} className="rounded-xl">
                      <img
                        {...responsiveImage(block.image_url, '240px', [480])}
                        alt={block.caption ?? ''}
                        loading="lazy"
                        width={240}
                        height={320}
                        className="w-full aspect-[3/4] object-cover rounded-xl border border-aw"
                      />
                    </ZoomableImage>
                    {block.caption && <figcaption className="text-aw-muted text-sm italic mt-1.5">{block.caption}</figcaption>}
                    <ImageCredit credit={block} authorHandle={authorHandle} isEnglish={isEnglish} className="mt-1" />
                  </figure>
                )}
                {block.text && <p className="whitespace-pre-line [text-wrap:pretty]">{renderInline(block.text, `it-${index}-`)}</p>}
              </div>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
