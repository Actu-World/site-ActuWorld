import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { LanguageProvider } from './i18n/LanguageContext'
import { capturePrerendered, isPrerendering } from './lib/prerendered'

const root = document.getElementById('root')!

// Pas d'animation d'entrée sur la première page quand son HTML est déjà là
// (page pré-rendue) ou pendant le pré-rendu lui-même (Puppeteer injecte
// __PRERENDER_INJECTED, voir vite.config.ts). Sinon, le HTML capturé gardait
// le contenu en `opacity: 0` : invisible pour les robots qui n'exécutent pas
// le JS, et un écran vide le temps que le JS arrive.
const skipFirstEntrance =
  root.hasChildNodes() || isPrerendering()

// Avant le rendu : createRoot vide #root.
capturePrerendered(root)

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <BrowserRouter>
        <App skipFirstEntrance={skipFirstEntrance} />
      </BrowserRouter>
    </LanguageProvider>
  </StrictMode>,
)
