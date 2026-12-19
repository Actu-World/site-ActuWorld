/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Scheme de l'app mobile ciblée par « Ouvrir dans l'app » (défaut `actuworld`, `actuworlddev` sur le site de dev). */
  readonly VITE_APP_SCHEME?: string;
}
