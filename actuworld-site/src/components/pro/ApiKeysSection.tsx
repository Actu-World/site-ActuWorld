import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, Loader2, Plus, Trash2 } from 'lucide-react';
import { proApi } from '../../lib/pro/api';
import {
  activeKeys, API_KEY_NAME_MAX, API_KEY_QUOTA_MAX, API_KEYS_MAX_ACTIVE, keyQuotaWords, keyStatusWords, lastUsedWords,
  parseKeyForm, PRO_API_BASE_URL, PRO_API_DOC_URL, sortKeys, type CreatedApiKey, type ProApiKey,
} from '../../lib/pro/apiKeys';

// ASV Pro (5.9) — « Accès API » dans Compte : clés pour lancer des vérifications
// depuis un CMS. La clé n'est montrée qu'une fois, à sa création.

type Lang = 'fr' | 'en';

/** Clé tout juste créée : affichée une seule fois, avec copie et avertissement. */
function NewKey({ created, lang, onDone }: { created: CreatedApiKey; lang: Lang; onDone: () => void }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created.key);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  };
  return (
    <div className="rounded-xl border-2 p-4 space-y-3" style={{ borderColor: 'var(--aw-primary)' }} role="status">
      <p className="body-semi">{t(`Clé « ${created.name} » créée`, `Key “${created.name}” created`)}</p>
      <p className="flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        {t(
          'Copie-la maintenant : elle ne sera plus jamais affichée. ASV n’en garde que l’empreinte ; une clé perdue se révoque et se remplace. Range-la comme un mot de passe (coffre de secrets, variable d’environnement du serveur), jamais dans le code d’une page web ni d’une app.',
          'Copy it now: it will never be shown again. ASV only keeps its fingerprint; a lost key is revoked and replaced. Store it like a password (secrets vault, server environment variable), never in the code of a web page or an app.',
        )}
      </p>
      <div className="flex flex-wrap gap-2 items-center">
        <input readOnly value={created.key} className="field py-2 text-sm font-mono flex-1 min-w-0" aria-label={t('Ta nouvelle clé API', 'Your new API key')}
          onFocus={(e) => e.target.select()} />
        <button type="button" className="btn-outline btn-sm" onClick={copy}>
          {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
          {copied ? t('Copiée', 'Copied') : t('Copier', 'Copy')}
        </button>
      </div>
      {copyError && <p className="text-red-600" role="alert">{t('Copie impossible : sélectionne la clé à la main.', 'Copy failed: select the key by hand.')}</p>}
      <button type="button" className="btn-primary btn-sm" onClick={onDone}>{t('J’ai rangé ma clé', 'I have stored my key')}</button>
    </div>
  );
}

function KeyRow({ apiKey, lang, onRevoked }: { apiKey: ProApiKey; lang: Lang; onRevoked: (revokedAt: string) => void }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const revoked = !!apiKey.revoked_at;

  const revoke = async () => {
    setBusy(true);
    setError(null);
    try {
      onRevoked(await proApi.apiKeys.revoke(apiKey.id));
      setConfirm(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`border-t border-aw pt-3 ${revoked ? 'text-aw-muted' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="body-semi text-aw-text truncate">{apiKey.name}</p>
          <p className="font-mono text-xs text-aw-muted">{apiKey.prefix}…</p>
        </div>
        {!revoked && !confirm && (
          <button type="button" className="btn-outline btn-sm" onClick={() => setConfirm(true)}>
            <Trash2 className="w-4 h-4" aria-hidden="true" />{t('Révoquer', 'Revoke')}
          </button>
        )}
      </div>
      <p className="text-xs text-aw-muted mt-1">
        {keyStatusWords(apiKey, lang)} · {lastUsedWords(apiKey, lang)} · {keyQuotaWords(apiKey, lang)}
      </p>
      {confirm && (
        <div className="mt-2 space-y-2">
          <p>
            {t('La clé cesse de marcher tout de suite et pour de bon : les intégrations qui s’en servent recevront une erreur. Les rapports déjà faits restent.',
              'The key stops working right away and for good: integrations using it will get an error. Reports already made are kept.')}
          </p>
          <span className="inline-flex flex-wrap gap-2">
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={revoke}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {t('Révoquer pour de bon', 'Revoke for good')}
            </button>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setConfirm(false)}>{t('Annuler', 'Cancel')}</button>
          </span>
        </div>
      )}
      {error && <p className="text-red-600 mt-1" role="alert">{error}</p>}
    </li>
  );
}

export function ApiKeysSection({ lang }: { lang: Lang }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [keys, setKeys] = useState<ProApiKey[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [quota, setQuota] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedApiKey | null>(null);

  useEffect(() => {
    proApi.apiKeys.list().then(setKeys).catch((e: Error) => setLoadError(e.message));
  }, []);

  const active = keys ? activeKeys(keys).length : 0;
  const full = active >= API_KEYS_MAX_ACTIVE;

  const create = async () => {
    const parsed = parseKeyForm(name, quota, lang);
    if (!parsed.ok) {
      setFormError(parsed.error);
      return;
    }
    setCreating(true);
    setFormError(null);
    try {
      const key = await proApi.apiKeys.create(parsed.body);
      setCreated(key);
      // La liste ne garde jamais la clé en clair : seul le bloc « créée » la montre.
      const shown: Partial<CreatedApiKey> = { ...key };
      delete shown.key;
      setKeys((prev) => [shown as ProApiKey, ...(prev ?? [])]);
      setName('');
      setQuota('');
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="card p-6 text-sm space-y-4" aria-labelledby="pro-api-access">
      <div className="flex items-center gap-2">
        <KeyRound className="w-5 h-5 text-aw-primary" aria-hidden="true" />
        <h2 id="pro-api-access" className="body-semi text-aw-text text-base">{t('Accès API', 'API access')}</h2>
      </div>
      <p className="text-aw-muted">
        {t(
          'Lance des vérifications depuis ton CMS ou un outil interne, avec le même moteur que cette page. Une clé par intégration : tu en révoques une sans couper les autres. Les vérifications par l’API comptent dans le quota du compte.',
          'Run checks from your CMS or an internal tool, with the same engine as this page. One key per integration: you revoke one without cutting off the others. Checks made through the API count towards the account quota.',
        )}
      </p>

      {created && <NewKey created={created} lang={lang} onDone={() => setCreated(null)} />}

      {loadError && <p className="text-red-600" role="alert">{loadError}</p>}
      {!keys && !loadError && (
        <p className="inline-flex items-center gap-2 text-aw-muted" role="status">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />{t('Chargement des clés…', 'Loading keys…')}
        </p>
      )}
      {keys && keys.length === 0 && <p className="text-aw-muted">{t('Aucune clé pour le moment.', 'No keys yet.')}</p>}
      {keys && keys.length > 0 && (
        <ul className="space-y-3">
          {sortKeys(keys).map((k) => (
            <KeyRow key={k.id} apiKey={k} lang={lang}
              onRevoked={(revokedAt) => setKeys((prev) => (prev ?? []).map((x) => (x.id === k.id ? { ...x, revoked_at: revokedAt } : x)))} />
          ))}
        </ul>
      )}

      {keys && (
        <div className="border-t border-aw pt-4 space-y-3">
          <p className="body-semi text-aw-text">{t('Créer une clé', 'Create a key')}</p>
          {full ? (
            <p className="text-aw-muted">
              {t(`${API_KEYS_MAX_ACTIVE} clés actives au plus : révoque une clé dont tu ne te sers plus.`,
                `${API_KEYS_MAX_ACTIVE} active keys at most: revoke a key you no longer use.`)}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[12rem]">
                  <label htmlFor="pro-key-name" className="block mb-1">{t('Nom', 'Name')}</label>
                  <input id="pro-key-name" className="field" maxLength={API_KEY_NAME_MAX} value={name}
                    onChange={(e) => setName(e.target.value)} placeholder={t('Ex. : CMS rédaction, Recette', 'E.g. Newsroom CMS, Staging')} />
                </div>
                <div className="w-44">
                  <label htmlFor="pro-key-quota" className="block mb-1">{t('Quota par mois (facultatif)', 'Monthly quota (optional)')}</label>
                  <input id="pro-key-quota" className="field" type="number" inputMode="numeric" min={1} max={API_KEY_QUOTA_MAX}
                    value={quota} onChange={(e) => setQuota(e.target.value)} placeholder={t('Celui du compte', 'Account’s')} />
                </div>
              </div>
              <p className="text-xs text-aw-muted">
                {t('Un quota propre à la clé est utile pour une clé de recette : le premier quota atteint, celui de la clé ou celui du compte, arrête la clé.',
                  'A quota of its own is useful for a staging key: the first quota reached, the key’s or the account’s, stops the key.')}
              </p>
              {formError && <p className="text-red-600" role="alert">{formError}</p>}
              <button type="button" className="btn-outline btn-sm" disabled={creating || !name.trim()} onClick={create}>
                {creating ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
                {t('Créer la clé', 'Create the key')}
              </button>
            </>
          )}
        </div>
      )}

      <details className="border-t border-aw pt-4">
        <summary className="body-semi text-aw-text cursor-pointer">{t('Comment t’en servir', 'How to use it')}</summary>
        <div className="mt-3 space-y-2 text-aw-muted">
          <p>
            {t('Envoie ton texte en JSON, même format que cette page, avec l’en-tête', 'Send your text as JSON, same format as this page, with the header')}{' '}
            <code className="font-mono text-aw-text">Authorization: Bearer asv_live_…</code>.
          </p>
          <pre className="rounded-lg border border-aw p-3 overflow-x-auto text-xs font-mono text-aw-text whitespace-pre">{`POST ${PRO_API_BASE_URL}/verifications
{ "title": "…", "locale": "fr",
  "sections": [{ "text": "…", "sources": ["https://…"] }] }

GET  ${PRO_API_BASE_URL}/verifications/:id`}</pre>
          <p>
            {t(
              'La réponse donne un identifiant ; lis ensuite le rapport toutes les 3 à 5 secondes jusqu’à « done ». Le même texte envoyé deux fois en 24 h rend le même rapport, sans rien compter. Montre le verdict avec ses mots, jamais comme « vrai » ou « faux ».',
              'The response gives an id; then read the report every 3 to 5 seconds until “done”. The same text sent twice within 24 h returns the same report, without counting. Show the verdict with its own words, never as “true” or “false”.',
            )}
          </p>
          {PRO_API_DOC_URL && (
            <p><a href={PRO_API_DOC_URL} className="link">{t('Documentation complète de l’API', 'Full API documentation')}</a></p>
          )}
        </div>
      </details>
    </section>
  );
}
