// ASV Pro (5.9) — clés API par client, gérées depuis « Compte ». Contrat :
// GET/POST /pro/api-keys, DELETE /pro/api-keys/:id (api-actuWorld,
// controllers/proApiController.ts, docs/PRO-API.md). La clé en clair n'est
// rendue qu'à la création. Pur et testé (tests/pro-api-keys.test.ts).

import type { ProAccess, ProFeatures } from './types';

/** Bornes de l'API (utils/proApiKey.ts). */
export const API_KEY_NAME_MAX = 80;
export const API_KEY_QUOTA_MAX = 10000;
export const API_KEYS_MAX_ACTIVE = 10;

/** Base des routes machine, à donner au CMS. */
export const PRO_API_BASE_URL = 'https://api.actuworld.fr/api/pro/api';
/**
 * Page publique de la documentation (tâche 5.9). Pas encore en ligne : tant que
 * c'est null, la section montre un mode d'emploi court au lieu d'un lien mort.
 */
export const PRO_API_DOC_URL: string | null = null;

export type ProApiScope = 'verifications:write' | 'verifications:read';

export type ProApiKey = {
  id: string;
  name: string;
  /** Début de la clé (`asv_live_` + 8 caractères), pour la reconnaître. */
  prefix: string;
  scopes: ProApiScope[];
  monthly_quota: number | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

/** Réponse de la création : la seule fois où la clé en clair est rendue. */
export type CreatedApiKey = ProApiKey & { key: string };

export type ApiKeyCreateBody = { name: string; monthly_quota?: number };

type Lang = 'fr' | 'en';

/**
 * La formule ouvre-t-elle l'API ? `features.api` si l'API l'envoie un jour, sinon
 * la même règle que l'API (proApiAllowed) : toutes les formules sauf Découverte.
 */
export function apiKeysAllowed(access: Pick<ProAccess, 'plan'> & { features?: ProFeatures & { api?: boolean } }): boolean {
  if (typeof access.features?.api === 'boolean') return access.features.api;
  return !!access.plan && access.plan !== 'discovery';
}

export type KeyFormResult = { ok: true; body: ApiKeyCreateBody } | { ok: false; error: string };

/** Formulaire « Créer une clé » → corps de la requête, ou ce qui ne va pas, en mots. */
export function parseKeyForm(name: string, quota: string, lang: Lang): KeyFormResult {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const n = name.trim();
  if (!n) return { ok: false, error: t('Donne un nom à ta clé (par exemple le nom de ton CMS).', 'Give your key a name (for example the name of your CMS).') };
  if (n.length > API_KEY_NAME_MAX) return { ok: false, error: t(`${API_KEY_NAME_MAX} caractères au plus pour le nom.`, `${API_KEY_NAME_MAX} characters at most for the name.`) };
  const q = quota.trim();
  if (!q) return { ok: true, body: { name: n } };
  const value = Number(q);
  if (!/^\d+$/.test(q) || !Number.isInteger(value) || value < 1 || value > API_KEY_QUOTA_MAX) {
    return { ok: false, error: t(`Quota de la clé : un nombre entier de 1 à ${API_KEY_QUOTA_MAX}, ou rien.`, `Key quota: a whole number from 1 to ${API_KEY_QUOTA_MAX}, or nothing.`) };
  }
  return { ok: true, body: { name: n, monthly_quota: value } };
}

export const activeKeys = (keys: ProApiKey[]) => keys.filter((k) => !k.revoked_at);

/** Clés actives d'abord, puis révoquées ; les plus récentes en tête dans chaque groupe. */
export function sortKeys(keys: ProApiKey[]): ProApiKey[] {
  return [...keys].sort((a, b) => {
    if (!a.revoked_at !== !b.revoked_at) return a.revoked_at ? 1 : -1;
    return b.created_at.localeCompare(a.created_at);
  });
}

const dateWords = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** « Dernière utilisation » en mots. */
export function lastUsedWords(key: Pick<ProApiKey, 'last_used_at'>, lang: Lang): string {
  if (!key.last_used_at) return lang === 'en' ? 'Never used' : 'Jamais utilisée';
  return lang === 'en' ? `Last used ${dateWords(key.last_used_at, lang)}` : `Dernière utilisation le ${dateWords(key.last_used_at, lang)}`;
}

/** État de la clé en mots : active, ou révoquée (avec la date). */
export function keyStatusWords(key: Pick<ProApiKey, 'revoked_at'>, lang: Lang): string {
  if (!key.revoked_at) return lang === 'en' ? 'Active' : 'Active';
  return lang === 'en' ? `Revoked ${dateWords(key.revoked_at, lang)}` : `Révoquée le ${dateWords(key.revoked_at, lang)}`;
}

/** Quota propre de la clé en mots (null : seul le quota du compte compte). */
export function keyQuotaWords(key: Pick<ProApiKey, 'monthly_quota'>, lang: Lang): string {
  if (key.monthly_quota === null) return lang === 'en' ? 'Account quota' : 'Quota du compte';
  return lang === 'en' ? `${key.monthly_quota} checks / month` : `${key.monthly_quota} vérifications / mois`;
}
