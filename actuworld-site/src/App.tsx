import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LaunchBanner } from './components/LaunchBanner';
import { BackToTop } from './components/ui/BackToTop';
import { CookieBanner } from './components/ui/CookieBanner';
import { useGoogleAnalytics } from './hooks/useGoogleAnalytics';

// Barre Studio / ASV Pro chargée à la demande : elle lit la session Supabase, et
// un import statique faisait entrer supabase-js (~200 Ko) dans le JS de toutes
// les pages du site vitrine (SEO 19/12/2026).
const StudioNavbar = lazy(() => import('./components/studio/StudioNavbar').then((m) => ({ default: m.StudioNavbar })));
const HomePage = lazy(() => import('./pages/HomePage'));
const AppPage = lazy(() => import('./pages/AppPage'));
const RecoSrcPage = lazy(() => import('./pages/RecoSrcPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const FaqPage = lazy(() => import('./pages/FaqPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PressPage = lazy(() => import('./pages/PressPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LegalNoticePage = lazy(() => import('./pages/LegalNoticePage'));
const PartnersPage = lazy(() => import('./pages/PartnersPage'));
const AccountDeletionPage = lazy(() => import('./pages/AccountDeletionPage'));
const ChildSafetyPage = lazy(() => import('./pages/ChildSafetyPage'));
const AccessibilityPage = lazy(() => import('./pages/AccessibilityPage'));
const EditorialGuidelinesPage = lazy(() => import('./pages/EditorialGuidelinesPage'));
const OpenInAppPage = lazy(() => import('./pages/OpenInAppPage'));
const DownloadPage = lazy(() => import('./pages/DownloadPage'));
const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const ArticlePage = lazy(() => import('./pages/ArticlePage'));
const AsvExtensionLegalPage = lazy(() => import('./pages/AsvExtensionLegalPage'));
const ProLoginPage = lazy(() => import('./pages/pro/ProLoginPage'));
const ProVerifyPage = lazy(() => import('./pages/pro/ProVerifyPage'));
const ProReportPage = lazy(() => import('./pages/pro/ProReportPage'));
const ProHistoryPage = lazy(() => import('./pages/pro/ProHistoryPage'));
const ProSourcesPage = lazy(() => import('./pages/pro/ProSourcesPage'));
const ProAccountPage = lazy(() => import('./pages/pro/ProAccountPage'));
const ProSharedPage = lazy(() => import('./pages/pro/ProSharedPage'));
const ProAppPage = lazy(() => import('./pages/pro/ProAppPage'));
const StudioLoginPage = lazy(() => import('./pages/studio/StudioLoginPage'));
const AuthConfirmPage = lazy(() => import('./pages/AuthConfirmPage'));
const StudioEditorPage = lazy(() => import('./pages/studio/StudioEditorPage'));
const StudioPostPage = lazy(() => import('./pages/studio/StudioPostPage'));
const StudioRedactionPage = lazy(() => import('./pages/studio/StudioRedactionPage'));

// Scroll to top on route change
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      // Ancre (ex. /#rejoindre) : on attend que la page lazy soit montée
      let tries = 0;
      const id = window.setInterval(() => {
        const el = document.getElementById(hash.slice(1));
        if (el || ++tries > 20) {
          window.clearInterval(id);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
      return () => window.clearInterval(id);
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return null;
}

export default function App({ skipFirstEntrance = false }: { skipFirstEntrance?: boolean }) {
  const location = useLocation();

  // Environnement Studio : navbar dédiée, pas de footer ni d'habillage
  // « site vitrine » (retour en haut, bandeau de lancement).
  // ASV Pro (/pro) partage cet environnement : même session, même barre.
  const isStudio = ['/studio', '/pro', '/auth'].some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`));

  // Initialize Google Analytics
  useGoogleAnalytics();

  return (
    <MotionConfig reducedMotion="user">
      {!isStudio && (
        <a href="#main" className="skip-link">
          Aller au contenu
        </a>
      )}
      <ScrollToTop />
      {!isStudio && <LaunchBanner />}
      {isStudio ? (
        <Suspense fallback={<div className="h-16 border-b border-aw" aria-hidden="true" />}>
          <StudioNavbar />
        </Suspense>
      ) : (
        <Navbar />
      )}
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
        {/* initial={false} : la première page s'affiche dans son état final (voir main.tsx). */}
        <AnimatePresence mode="wait" initial={!skipFirstEntrance}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomePage />} />
            <Route path="/app" element={<AppPage />} />
            <Route path="/reco-src" element={<RecoSrcPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            {/* Ancienne adresse en double : nginx répond 301, ceci couvre le site de dev. */}
            <Route path="/tarifs" element={<Navigate to="/pricing" replace />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/press" element={<PressPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/mentions-legales" element={<LegalNoticePage />} />
            <Route path="/extension-asv" element={<AsvExtensionLegalPage />} />
            <Route path="/suppression-compte" element={<AccountDeletionPage />} />
            <Route path="/securite-enfants" element={<ChildSafetyPage />} />
            <Route path="/child-safety" element={<ChildSafetyPage />} />
            <Route path="/accessibilite" element={<AccessibilityPage />} />
            <Route path="/accessibility" element={<AccessibilityPage />} />
            <Route path="/charte-editoriale" element={<EditorialGuidelinesPage />} />
            <Route path="/editorial-guidelines" element={<EditorialGuidelinesPage />} />
            <Route path="/partenaires" element={<PartnersPage />} />
            {/* Ancienne liste d'attente (liens des bios, mails) : l'app est sortie le 01/12/2026. */}
            <Route path="/liste-attente" element={<Navigate to="/telecharger" replace />} />
            <Route path="/waitlist" element={<Navigate to="/telecharger" replace />} />
            <Route path="/telecharger" element={<DownloadPage />} />
            <Route path="/download" element={<DownloadPage />} />
            {/* Atterrissage des liens partagés depuis l'app (deep links actuworld.fr). */}
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/theme/:theme" element={<ArticlesPage />} />
            <Route path="/articles/auteur/:username" element={<ArticlesPage />} />
            <Route path="/articles/:slugId" element={<ArticlePage />} />
            <Route path="/post/:id" element={<OpenInAppPage kind="post" />} />
            <Route path="/journal/:id" element={<OpenInAppPage kind="journal" />} />
            <Route path="/messages/:id" element={<OpenInAppPage kind="messages" />} />
            <Route path="/u/:username" element={<OpenInAppPage kind="user" />} />
            <Route path="/tag/:slug" element={<OpenInAppPage kind="tag" />} />
            <Route path="/auth/confirm" element={<AuthConfirmPage />} />
            <Route path="/studio" element={<StudioLoginPage />} />
            <Route path="/studio/editeur" element={<StudioEditorPage />} />
            <Route path="/studio/post" element={<StudioPostPage />} />
            <Route path="/studio/redaction" element={<StudioRedactionPage />} />
            <Route path="/pro" element={<ProLoginPage />} />
            <Route path="/pro/verifier" element={<ProVerifyPage />} />
            <Route path="/pro/rapport/:id" element={<ProReportPage />} />
            <Route path="/pro/app" element={<ProAppPage />} />
            <Route path="/pro/app/:id" element={<ProAppPage />} />
            <Route path="/pro/historique" element={<ProHistoryPage />} />
            <Route path="/pro/sources" element={<ProSourcesPage />} />
            <Route path="/pro/compte" element={<ProAccountPage />} />
            <Route path="/pro/r/:token" element={<ProSharedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AnimatePresence>
        </Suspense>
      </main>
      {!isStudio && <Footer />}
      {!isStudio && <BackToTop />}
      <CookieBanner />
    </MotionConfig>
  );
}
