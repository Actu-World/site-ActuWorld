import { useEffect, useState } from 'react';
import type { ClipboardEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, ClipboardPaste, Download, Link2Off, Loader2, Plus, Send, Trash2 } from 'lucide-react';
import { ProShell } from '../../components/pro/ProShell';
import { AsvReadabilityHint } from '../../components/studio/AsvReadabilityHint';
import { useLanguage } from '../../i18n/LanguageContext';
import { proApi } from '../../lib/pro/api';
import type { ProAccess, ProInput } from '../../lib/pro/types';
import {
  DRAFT_KEY, draftProblems, draftSourceUrls, isUrl, MAX_DISTINCT_SOURCES, MAX_SECTIONS, MAX_SOURCES, SECTION_MAX, TITLE_MAX,
  type Draft, type DraftSection,
} from '../../lib/pro/draft';
import { distinctSources, parsePastedHtml, parsePastedText, type PasteResult } from '../../lib/pro/paste';
import {
  addFoundLink, draftFromArticle, foundLinks, importWarningWords, type AddLinkResult, type LinkTarget, type ProArticleForm,
} from '../../lib/pro/articleImport';
import type { ProSourceInput } from '../../lib/pro/types';


const emptySection = (): DraftSection => ({ text: '', sources: [''] });
const emptyDraft = (): Draft => ({ title: '', sections: [emptySection()] });

function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return emptyDraft();
    const d = JSON.parse(raw) as Draft;
    return Array.isArray(d?.sections) && d.sections.length ? d : emptyDraft();
  } catch {
    return emptyDraft();
  }
}

type ImportProps = {
  /** Applique l'article au brouillon ; faux quand il n'a donné aucun passage. */
  onImport: (form: ProArticleForm) => boolean;
  onAddLink: (url: string, target: LinkTarget) => AddLinkResult;
  sectionCount: number;
  hasContent: boolean;
};

type AddedNote = { target: LinkTarget; added: boolean; full: number[] };

/**
 * F2 — importer un article par son adresse : ASV lit la page et remplit le titre
 * et les passages, liens compris. Les liens de l'article rattachés à aucun
 * paragraphe sont proposés à part : l'auteur choisit où les mettre.
 */
function ArticleImport({ onImport, onAddLink, sectionCount, hasContent }: ImportProps) {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<ProArticleForm | null>(null);
  const [empty, setEmpty] = useState(false);
  const [links, setLinks] = useState<ProSourceInput[]>([]);
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, AddedNote>>({});

  const submit = async () => {
    const address = url.trim();
    if (!isUrl(address) || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await proApi.importArticle(address, isEnglish ? 'en' : 'fr');
      setForm(result);
      setEmpty(!onImport(result));
      setLinks(foundLinks(result));
      setTargets({});
      setAdded({});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const add = (link: string) => {
    const raw = targets[link] ?? 'text';
    const target: LinkTarget = raw === 'text' ? 'text' : Number(raw);
    const result = onAddLink(link, target);
    setAdded((prev) => ({ ...prev, [link]: { target, added: result.added, full: result.full } }));
  };

  const targetWords = (target: LinkTarget) =>
    target === 'text' ? t('tout le texte', 'the whole text') : t(`passage ${target + 1}`, `passage ${target + 1}`);

  const warnings = form?.warnings ?? [];
  const domain = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Download className="w-5 h-5 text-aw-primary" aria-hidden="true" />
        <h2 className="text-lg">{t('Importer un article publié', 'Import a published article')}</h2>
      </div>
      <p className="text-sm text-aw-muted max-w-prose">
        {t(
          "Donne l'adresse de ton article : ASV lit la page et remplit le titre et les passages, avec les liens de chaque paragraphe. Tu relis avant de lancer la vérification ; l'import ne compte pas dans ton quota.",
          'Give the address of your article: ASV reads the page and fills in the title and the passages, with the links of each paragraph. You review before running the check; importing does not count towards your quota.',
        )}
      </p>
      {/* Pas de <form> : ce bloc est déjà dans le formulaire de vérification. */}
      <div className="flex flex-wrap gap-2">
        <label htmlFor="pro-import-url" className="sr-only">{t('Adresse de ton article', 'Address of your article')}</label>
        <input
          id="pro-import-url"
          className="field flex-1 min-w-0"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
          placeholder={t('Adresse de ton article (https://…)', 'Address of your article (https://…)')}
        />
        <button type="button" className="btn-outline btn-sm" disabled={!isUrl(url) || loading} onClick={submit}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Download className="w-4 h-4" aria-hidden="true" />}
          {t('Importer', 'Import')}
        </button>
      </div>
      {hasContent && !form && (
        <p className="text-xs text-aw-muted">{t('L’import remplace le texte ci-dessous.', 'Importing replaces the text below.')}</p>
      )}
      {loading && (
        <p className="text-sm text-aw-muted" role="status">
          {t('Lecture de la page… cela peut prendre jusqu’à une minute.', 'Reading the page… this can take up to a minute.')}
        </p>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {form && (
        <div className="space-y-3 text-sm" role="status">
          {warnings.length > 0 && (
            <ul className="space-y-1.5">
              {warnings.map((w) => (
                <li key={w.code} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-aw-muted" aria-hidden="true" />
                  {importWarningWords(w, isEnglish ? 'en' : 'fr')}
                </li>
              ))}
            </ul>
          )}
          {empty ? (
            <p className="body-semi">
              {t(
                "Aucun passage n'a pu être tiré de cette page. Colle le texte de ton article dans la zone « Coller un article » : ses liens seront gardés.",
                'No passage could be taken from this page. Paste the text of your article in the “Paste an article” box: its links will be kept.',
              )}
            </p>
          ) : (
            <p>
              {t(`${form.sections.length} passage(s) importé(s)`, `${form.sections.length} passage(s) imported`)}
              {form.publisher_domain ? t(` depuis ${form.publisher_domain}`, ` from ${form.publisher_domain}`) : ''}
              {t(' : relis-les ci-dessous.', ': review them below.')}
            </p>
          )}
          {!empty && links.length > 0 && (
            <section aria-labelledby="pro-found-links" className="border-t border-aw pt-3 space-y-2">
              <h3 id="pro-found-links" className="body-semi">{t("Liens trouvés dans l'article", 'Links found in the article')}</h3>
              <p className="text-aw-muted">
                {t(
                  'Ces liens ne sont rattachés à aucun paragraphe (notes, encadrés, liste de sources). Ajoute ceux qui servent de source à un passage, ou à tout le texte.',
                  'These links are not attached to any paragraph (notes, boxes, source lists). Add the ones that are a source for a passage, or for the whole text.',
                )}
              </p>
              <ul className="space-y-2">
                {links.map((link) => {
                  const note = added[link.url];
                  return (
                    <li key={link.url} className="flex flex-wrap items-center gap-2">
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="link min-w-0 flex-1 truncate" title={link.url}>
                        {link.title ? `${link.title} · ` : ''}{domain(link.url)}
                      </a>
                      {note?.added ? (
                        <span className="inline-flex items-center gap-1 text-aw-muted">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          {t(`Ajouté à ${targetWords(note.target)}`, `Added to ${targetWords(note.target)}`)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <select
                            className="field py-1.5 text-sm w-auto"
                            aria-label={t(`Où ajouter ${domain(link.url)}`, `Where to add ${domain(link.url)}`)}
                            value={targets[link.url] ?? 'text'}
                            onChange={(e) => setTargets((prev) => ({ ...prev, [link.url]: e.target.value }))}
                          >
                            <option value="text">{t('Tout le texte', 'The whole text')}</option>
                            {Array.from({ length: sectionCount }, (_, i) => (
                              <option key={i} value={String(i)}>{t(`Passage ${i + 1}`, `Passage ${i + 1}`)}</option>
                            ))}
                          </select>
                          <button type="button" className="btn-outline btn-sm" onClick={() => add(link.url)}>
                            <Plus className="w-4 h-4" aria-hidden="true" />{t('Ajouter', 'Add')}
                          </button>
                        </span>
                      )}
                      {note && note.full.length > 0 && (
                        <p className="w-full text-aw-muted">
                          {note.added
                            ? t(`Ajouté aux passages qui avaient de la place ; passage(s) ${note.full.join(', ')} : déjà ${MAX_SOURCES} liens.`,
                              `Added to the passages with room left; passage(s) ${note.full.join(', ')}: already ${MAX_SOURCES} links.`)
                            : t(`Déjà ${MAX_SOURCES} liens à cet endroit : retires-en un pour ajouter celui-ci.`,
                              `Already ${MAX_SOURCES} links there: remove one to add this one.`)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/** Zone de collage : le HTML du presse-papiers garde les liens de chaque paragraphe. */
function PasteArticle({ onUse }: { onUse: (r: PasteResult) => void }) {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const [result, setResult] = useState<PasteResult | null>(null);
  const [plain, setPlain] = useState('');

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    if (!html && !text) return;
    e.preventDefault();
    setPlain(text);
    setResult(html ? parsePastedHtml(html) : parsePastedText(text));
  };

  const withLinks = result?.sections.filter((s) => s.sources.length > 0).length ?? 0;
  const distinct = result ? distinctSources(result.sections) : 0;

  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <ClipboardPaste className="w-5 h-5 text-aw-primary" aria-hidden="true" />
        <h2 className="text-lg">{t('Coller un article', 'Paste an article')}</h2>
      </div>
      <p className="text-sm text-aw-muted max-w-prose">
        {t(
          "Copie ton article depuis ton CMS, Google Docs ou Word, avec ses liens, et colle-le ici. Chaque paragraphe devient un passage ; les liens d'un paragraphe sont ses sources.",
          'Copy your article from your CMS, Google Docs or Word, with its links, and paste it here. Each paragraph becomes a passage; the links in a paragraph are its sources.',
        )}
      </p>
      <textarea
        className="field min-h-[120px]"
        value={plain}
        onPaste={handlePaste}
        onChange={(e) => {
          setPlain(e.target.value);
          setResult(e.target.value.trim() ? parsePastedText(e.target.value) : null);
        }}
        aria-label={t("Coller l'article", 'Paste the article')}
        placeholder={t('Colle ton article ici (Ctrl+V).', 'Paste your article here (Ctrl+V).')}
      />
      {result && (
        <div className="text-sm space-y-2" role="status">
          <p>
            {t(
              `${result.sections.length} passage(s), dont ${withLinks} avec lien, ${distinct} source(s) différente(s).`,
              `${result.sections.length} passage(s), ${withLinks} with a link, ${distinct} different source(s).`,
            )}
          </p>
          {distinct > MAX_DISTINCT_SOURCES && (
            <p className="text-red-600">
              {t(`Plus de ${MAX_DISTINCT_SOURCES} sources différentes : garde une partie de l'article, ou fais deux vérifications.`,
                `More than ${MAX_DISTINCT_SOURCES} different sources: keep part of the article, or run two checks.`)}
            </p>
          )}
          {result.tooManyLinks.length > 0 && (
            <p className="text-aw-muted">
              {t(`Passage(s) ${result.tooManyLinks.join(', ')} : plus de ${MAX_SOURCES} liens, seuls les ${MAX_SOURCES} premiers sont gardés.`,
                `Passage(s) ${result.tooManyLinks.join(', ')}: more than ${MAX_SOURCES} links, only the first ${MAX_SOURCES} are kept.`)}
            </p>
          )}
          {result.dropped > 0 && (
            <p className="text-aw-muted">
              {t(`${result.dropped} paragraphe(s) au-delà de ${MAX_SECTIONS} ne sont pas repris.`, `${result.dropped} paragraph(s) beyond ${MAX_SECTIONS} are left out.`)}
            </p>
          )}
          <button type="button" className="btn-outline btn-sm" disabled={!result.sections.length} onClick={() => { onUse(result); setResult(null); setPlain(''); }}>
            {t('Utiliser ces passages (remplace le texte ci-dessous)', 'Use these passages (replaces the text below)')}
          </button>
        </div>
      )}
    </div>
  );
}

/** Champs de liens (un par ligne), partagés par un passage et par les sources du texte. */
function LinkFields({ urls, onChange, max }: { urls: string[]; onChange: (next: string[]) => void; max: number }) {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  return (
    <>
      {urls.map((url, k) => (
        <div key={k}>
          <div className="flex gap-2">
            <input
              className="field"
              type="url"
              inputMode="url"
              aria-label={t(`Lien ${k + 1}`, `Link ${k + 1}`)}
              value={url}
              onChange={(e) => onChange(urls.map((u, m) => (m === k ? e.target.value : u)))}
              placeholder="https://"
            />
            {urls.length > 1 && (
              <button type="button" className="text-aw-muted hover:text-red-600 px-2" aria-label={t('Retirer le lien', 'Remove link')}
                onClick={() => onChange(urls.filter((_, m) => m !== k))}>
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <AsvReadabilityHint url={url} />
        </div>
      ))}
      {urls.length < max && (
        <button type="button" className="btn-link text-sm" onClick={() => onChange([...urls, ''])}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          {t('Ajouter un lien', 'Add a link')}
        </button>
      )}
    </>
  );
}

function VerifyForm({ access }: { access: ProAccess }) {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(loadDraft);
  // Décidé une fois, à l'ouverture : le bloc ne saute pas pendant qu'on écrit.
  const [startedWithContent] = useState(() => !!draft.title.trim() || draft.sections.some((sec) => sec.text.trim()));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* stockage indisponible : le brouillon n'est simplement pas gardé */
    }
  }, [draft]);

  const remaining = Math.max(access.quota - access.used_this_month, 0);
  const problems = draftProblems(draft);
  const distinct = draftSourceUrls(draft).length;
  // Deux modes : une source par passage (l'auteur les attache lui-même), ou des
  // sources pour tout le texte (un article), listées une seule fois.
  const textScope = draft.scope === 'text';
  const textSources = draft.sources?.length ? draft.sources : [''];
  const setScope = (scope: 'passage' | 'text') =>
    update((d) => {
      if (scope === 'passage') return { ...d, scope };
      // Passage → texte : on part des liens déjà saisis dans les passages.
      const known = [...new Set(d.sections.flatMap((s) => s.sources.map((u) => u.trim()).filter(Boolean)))].slice(0, MAX_SOURCES);
      return { ...d, scope, sources: d.sources?.some((u) => u.trim()) ? d.sources : (known.length ? known : ['']) };
    });

  const update = (fn: (d: Draft) => Draft) => setDraft((d) => fn(d));
  const setSection = (i: number, patch: Partial<DraftSection>) =>
    update((d) => ({ ...d, sections: d.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const usePasted = (r: PasteResult) =>
    // Un texte collé garde ses liens paragraphe par paragraphe : mode « par passage ».
    update((d) => ({
      title: d.title.trim() ? d.title : r.title ?? '',
      scope: 'passage',
      sources: d.sources,
      sections: r.sections.map((s) => ({ text: s.text, sources: s.sources.length ? s.sources : [''] })),
    }));

  const applyImported = (form: ProArticleForm) => {
    const next = draftFromArticle(draft, form);
    if (!next) return false;
    setDraft(next);
    return true;
  };
  // Calculé sur le brouillon courant pour dire tout de suite où le lien a pu aller.
  const addLink = (url: string, target: LinkTarget): AddLinkResult => {
    const result = addFoundLink(draft, url, target);
    if (result.added) setDraft(result.draft);
    return result;
  };
  const hasContent = !!draft.title.trim() || draft.sections.some((sec) => sec.text.trim());
  const intake = (
    <>
      <ArticleImport onImport={applyImported} onAddLink={addLink} sectionCount={draft.sections.length} hasContent={hasContent} />
      <PasteArticle onUse={usePasted} />
    </>
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (problems.length || sending) return;
    setSending(true);
    setError(null);
    // Sources du texte : chaque passage les reçoit toutes (le moteur juge un
    // passage contre les sources qu'on lui donne), et le rapport sait qu'elles
    // valent pour l'ensemble.
    const shared = textScope ? draftSourceUrls(draft).map((url) => ({ url })) : [];
    const input: ProInput = {
      // 3.1 : le modèle écrit ses explications dans la langue du site.
      locale: isEnglish ? 'en' : 'fr',
      title: draft.title.trim(),
      sections: draft.sections.map((s) => ({
        text: s.text.trim(),
        sources: textScope ? shared : s.sources.map((u) => u.trim()).filter(Boolean).map((url) => ({ url })),
      })),
      ...(textScope ? { sources_scope: 'text' as const } : {}),
    };
    try {
      const id = await proApi.create(input);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* rien */ }
      navigate(`/pro/rapport/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">{t('Vérifier un texte', 'Check a text')}</h1>
          <p className="text-aw-muted mt-1 max-w-prose">
            {textScope
              ? t(
                'ASV lit chaque source en entier et confronte chaque passage aux sources du texte. Le rapport dit, pour chaque passage, quelle source en parle.',
                'ASV reads each source in full and checks each passage against the text’s sources. The report says, for each passage, which source covers it.',
              )
              : t(
                "ASV lit chaque source en entier et juge chaque passage contre ses propres liens. Un passage sans lien est signalé, pas jugé.",
                'ASV reads each source in full and judges each passage against its own links. A passage without a link is flagged, not judged.',
              )}
          </p>
        </div>
        <p className="text-sm text-aw-muted tabular">
          {t(`${remaining} vérification(s) restante(s) ce mois-ci`, `${remaining} check(s) left this month`)}
        </p>
      </div>

      {!startedWithContent && intake}

      <div>
        <label htmlFor="pro-title" className="body-semi block mb-2">{t('Titre', 'Title')}</label>
        <input
          id="pro-title"
          className="field"
          maxLength={TITLE_MAX}
          value={draft.title}
          onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
          placeholder={t('Ex. : Salaire minimum, ce que prévoit la directive européenne', 'E.g. Minimum wage, what the EU directive says')}
        />
      </div>

      {/* Un titre dans la carte, pas un <legend> : sur téléphone, la légende d'un
          fieldset se posait à cheval sur le bord arrondi de la carte. */}
      <section className="card p-5 space-y-4" aria-labelledby="pro-scope-title">
        <h2 id="pro-scope-title" className="body-semi">{t('Comment tes sources sont-elles liées au texte ?', 'How are your sources linked to the text?')}</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="pro-scope-title">
          <button type="button" aria-pressed={!textScope} onClick={() => setScope('passage')}
            className={`badge ${!textScope ? 'badge-primary' : 'text-aw-muted border border-aw'}`}>
            {t('Une source par passage', 'One source per passage')}
          </button>
          <button type="button" aria-pressed={textScope} onClick={() => setScope('text')}
            className={`badge ${textScope ? 'badge-primary' : 'text-aw-muted border border-aw'}`}>
            {t('Sources pour tout le texte', 'Sources for the whole text')}
          </button>
        </div>
        <p className="text-sm text-aw-muted max-w-prose">
          {textScope
            ? t('Comme un article : tu donnes tes sources une fois, elles valent pour tous les passages.',
                'Like an article: you give your sources once, they apply to every passage.')
            : t('Comme une dépêche : chaque passage a ses propres liens, que tu attaches toi-même.',
                'Like a brief: each passage has its own links, which you attach yourself.')}
        </p>
        {textScope && (
          <div className="space-y-3">
            <p className="body-semi text-sm">{t('Sources du texte', 'Text sources')}</p>
            <LinkFields urls={textSources} max={MAX_SOURCES} onChange={(next) => update((d) => ({ ...d, sources: next }))} />
          </div>
        )}
      </section>

      <ol className="space-y-5">
        {draft.sections.map((section, i) => {
          const hasLink = section.sources.some((u) => u.trim());
          return (
            <li key={i} className="card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg">{t(`Passage ${i + 1}`, `Passage ${i + 1}`)}</h2>
                <div className="flex items-center gap-3">
                  {!textScope && !hasLink && (
                    <span className="inline-flex items-center gap-1 text-xs text-aw-muted">
                      <Link2Off className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('Sans lien : signalé, pas jugé', 'No link: flagged, not judged')}
                    </span>
                  )}
                  {draft.sections.length > 1 && (
                    <button type="button" className="text-aw-muted hover:text-red-600 p-1" aria-label={t('Retirer le passage', 'Remove passage')}
                      onClick={() => update((d) => ({ ...d, sections: d.sections.filter((_, j) => j !== i) }))}>
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <textarea
                  className="field min-h-[110px]"
                  aria-label={t(`Texte du passage ${i + 1}`, `Passage ${i + 1} text`)}
                  value={section.text}
                  maxLength={SECTION_MAX}
                  onChange={(e) => setSection(i, { text: e.target.value })}
                  placeholder={t('Le passage à vérifier.', 'The passage to check.')}
                />
                <p className="text-xs text-aw-muted text-right tabular mt-1">{section.text.length} / {SECTION_MAX}</p>
              </div>
              {!textScope && (
                <div className="space-y-3">
                  <p className="body-semi text-sm">{t('Liens de ce passage', 'Links in this passage')}</p>
                  <LinkFields urls={section.sources} max={MAX_SOURCES} onChange={(next) => setSection(i, { sources: next })} />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {draft.sections.length < MAX_SECTIONS && (
        <button type="button" className="btn-outline btn-sm" onClick={() => update((d) => ({ ...d, sections: [...d.sections, emptySection()] }))}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          {t('Ajouter un passage', 'Add a passage')}
        </button>
      )}

      {/* Texte déjà là en arrivant (contenu envoyé par l'app ou le Studio, brouillon
          repris) : on le montre d'abord, « Importer » et « Coller un article » passent en bas. */}
      {startedWithContent && intake}

      <div className="card p-5 space-y-3">
        <p className={`text-sm tabular ${distinct > MAX_DISTINCT_SOURCES ? 'text-red-600' : 'text-aw-muted'}`}>
          {t(`${distinct} / ${MAX_DISTINCT_SOURCES} sources différentes`, `${distinct} / ${MAX_DISTINCT_SOURCES} different sources`)}
        </p>
        {problems.length > 0 && (
          <ul className="text-sm text-aw-muted list-disc pl-5">
            {problems.slice(0, 5).map((p) => <li key={p.fr}>{isEnglish ? p.en : p.fr}</li>)}
          </ul>
        )}
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={problems.length > 0 || sending || remaining === 0}>
            {sending ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Send className="w-5 h-5" aria-hidden="true" />}
            {t('Lancer la vérification', 'Run the check')}
          </button>
          <button type="button" className="btn-outline btn-sm" onClick={() => setDraft(emptyDraft())}>
            {t('Tout effacer', 'Clear all')}
          </button>
        </div>
        <p className="text-xs text-aw-muted">
          {t(
            'Ton texte reste privé : il est gardé dans « Mes rapports » jusqu’à ce que tu le supprimes, et rien n’est publié.',
            'Your text stays private: it is kept in your history until you delete it, and nothing is published.',
          )}
        </p>
      </div>
    </form>
  );
}

export default function ProVerifyPage() {
  const { isEnglish } = useLanguage();
  return (
    <ProShell title={isEnglish ? 'Check a text' : 'Vérifier un texte'} path="/pro/verifier">
      {(access) => <VerifyForm access={access} />}
    </ProShell>
  );
}
