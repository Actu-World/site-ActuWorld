import type { ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { appDeepLink, openInApp, publicContentUrl } from '../lib/appLinks';
import { STORE_URLS, detectMobilePlatform } from '../lib/stores';

/**
 * Bouton « Ouvrir dans l'app » pour téléphone : ouvre l'app par son scheme, et
 * part vers le store si elle n'est pas installée.
 */
export function OpenInAppButton({ path, className = 'btn-primary', children }: {
  path: string;
  className?: string;
  children: ReactNode;
}) {
  const store = detectMobilePlatform() === 'android' ? STORE_URLS.playStore : STORE_URLS.appStore;
  return (
    <a
      href={appDeepLink(path)}
      onClick={(event) => {
        event.preventDefault();
        openInApp(path, store);
      }}
      className={className}
    >
      {children}
    </a>
  );
}

/** QR code du contenu, pour ordinateur : scanné, il ouvre l'app (ou la page) sur le téléphone. */
export function OpenInAppQr({ path, label, size = 120 }: { path: string; label: string; size?: number }) {
  return (
    <div className="w-fit shrink-0 rounded-xl bg-white p-3 border border-aw">
      <QRCodeSVG value={publicContentUrl(path)} size={size} marginSize={0} aria-label={label} />
    </div>
  );
}
