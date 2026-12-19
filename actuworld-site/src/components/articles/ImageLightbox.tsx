import { useEffect, useRef } from 'react';
import { responsiveImage } from '../../lib/images';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ArticleImage } from '../../lib/articles';
import { ImageCredit } from './ArticleBody';

/**
 * Visionneuse plein écran des images d'un article. Échap ou clic à côté :
 * ferme. Flèches (clavier ou boutons) : image précédente ou suivante. Le focus
 * revient sur l'image cliquée à la fermeture.
 * z-[60] : au-dessus du bandeau cookies (z-50) et de la barre de navigation (z-40).
 */
export function ImageLightbox({ images, index, onIndex, onClose, authorHandle, isEnglish }: {
  images: ArticleImage[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  authorHandle: string | null;
  isEnglish: boolean;
}) {
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const closeRef = useRef<HTMLButtonElement>(null);
  const image = images[index];
  const many = images.length > 1;
  const prev = () => onIndex((index - 1 + images.length) % images.length);
  const next = () => onIndex((index + 1) % images.length);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (many && event.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
      else if (many && event.key === 'ArrowRight') onIndex((index + 1) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, many, onClose, onIndex]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={t("Image de l'article", 'Article image')}
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white/80 text-sm tabular">
        <span>{many ? `${index + 1} / ${images.length}` : ''}</span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label={t('Fermer', 'Close')}
        >
          <X className="w-6 h-6" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center px-4 md:px-16">
        <img
          {...responsiveImage(image.src, '100vw', [1200, 1600, 2400])}
          alt={image.caption ?? ''}
          className="max-h-full max-w-full object-contain rounded-lg"
          onClick={(event) => event.stopPropagation()}
        />
        {many && (
          <>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); prev(); }}
              className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label={t('Image précédente', 'Previous image')}
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); next(); }}
              className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label={t('Image suivante', 'Next image')}
            >
              <ChevronRight className="w-6 h-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="px-4 py-4 text-center text-white/85 min-h-[56px]" onClick={(event) => event.stopPropagation()}>
        {image.caption && <p className="text-sm italic">{image.caption}</p>}
        <ImageCredit credit={image.credit} authorHandle={authorHandle} isEnglish={isEnglish} className="text-white/60! mt-1" />
      </div>
    </div>
  );
}
