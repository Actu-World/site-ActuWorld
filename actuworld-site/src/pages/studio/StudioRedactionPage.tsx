import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AlarmClock, CalendarClock, CheckCircle2, ImageOff, Images, Lock, MapPin, Newspaper, Pencil, RefreshCw, ShieldCheck } from 'lucide-react';
import { Section } from '../../components/Section';
import { PageMeta } from '../../components/PageMeta';
import { PostPreview } from '../../components/studio/PostPreview';
import { ArticlePreview } from '../../components/studio/ArticlePreview';
import { RedactionCalendar } from '../../components/studio/RedactionCalendar';
import { EditPanel } from '../../components/studio/inlineEdit';
import { ScheduleControl } from '../../components/studio/ScheduleControl';
import { InlineEditContext, type EditDraft, type InlineEditApi } from '../../components/studio/inlineEditContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStudioSession } from '../../hooks/useStudioSession';
import { journalImageUrl, resolveAvatarUrl } from '../../lib/studio/images';
import { STUDIO_THEME_BY_KEY } from '../../lib/studio/themes';
import {
  PLAN_STEPS, byScheduleDate, clearRedactionReturn, editLimit, effectiveStatus, formatShort, getEditorialPlan, hasText,
  imageCount, itemTitle, readEditorialPlanCache, rememberRedactionReturn, saveEditorialEdit, withEdits,
  writeEditorialPlanCache,
  type PlanAccount, type PlanItem, type PlanItemData,
} from '../../lib/studio/redaction';
import type { PostDraftImage } from '../../types/post';
import { proApi } from '../../lib/pro/api';
import { buildPlanProCheck } from '../../lib/studio/proCheck';

// Page « Rédaction » : le plan éditorial des comptes officiels, chaque contenu
// rendu comme dans l'app (aperçus du Studio). Ce qui n'est pas encore fourni
// (texte, image) est signalé tel quel. Le contenu vient du dépôt
// actuworld-seed-content via api/seed/sync-plan.ts ; les membres autorisés
// (can_edit) peuvent retoucher les textes sur place (mode « Retoucher ») —
// retouches stockées à part, rapatriées dans le dépôt par api/seed/pull-edits.ts.

// Règle d'une session (cf. SOMMAIRE.txt du dépôt de contenu)
const SESSION_RULE = { posts: 5, articles: 3, reunion: 2 };
const ARTICLE_ACCENT = '#0EA5E9';
const ACCOUNT_KEY = 'studio-redaction-account';
const VIEW_KEY = 'studio-redaction-view';
const SORT_KEY = 'studio-redaction-sort';

type View = 'calendar' | 'accounts';
type Sort = 'session' | 'date';

const shortName = (name: string | null) => (name ?? '').replace(/^Rédaction ActuWorld · /, '');

function readStored(key = ACCOUNT_KEY): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(value: string, key = ACCOUNT_KEY) {
  try { localStorage.setItem(key, value); } catch { /* stockage indisponible */ }
}

/** Cartes au format de l'aperçu (une source par carte, comme le composer). */
function toPreviewCards(data: PlanItemData): PostDraftImage[] {
  const cards = data.images ?? [];
  if (!cards.length) return [{ image_url: '', subject: '', description: '', back_description: '', source: null }];
  return cards.map((c) => ({
    image_url: c.image_url ?? '',
    subject: c.subject ?? '',
    description: c.description ?? '',
    back_description: c.back_description ?? '',
    source: c.sources?.[0] ? { url: c.sources[0].url, title: c.sources[0].title ?? c.sources[0].publisher ?? null } : null,
    credit_kind: (c.credit_kind as PostDraftImage['credit_kind']) ?? (c.credit ? 'external' : null),
    credit: c.credit ?? null,
    credit_url: c.credit_url ?? null,
  }));
}

function StatusSteps({ status }: { status: string }) {
  const idx = Math.max(0, PLAN_STEPS.indexOf(status as (typeof PLAN_STEPS)[number]));
  return (
    <span className="inline-flex items-center gap-[3px]" title={status}>
      {PLAN_STEPS.map((step, i) => (
        <span key={step} className={`h-1 w-3.5 rounded-full ${i <= idx ? 'bg-aw-primary' : 'bg-aw-text/15'}`} />
      ))}
      <span className="ml-1.5 text-xs font-bold text-aw-primary">{status}</span>
    </span>
  );
}

function ItemCard({ item, onOpen }: { item: PlanItem; onOpen: () => void }) {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const d = item.data;
  const isPost = item.kind === 'post';
  const title = itemTitle(item);
  const written = hasText(item);
  const imgs = imageCount(item);
  const theme = d.primary_theme ? STUDIO_THEME_BY_KEY[d.primary_theme] : undefined;
  const visual = isPost ? d.images?.[0]?.image_url : d.cover_path ? journalImageUrl(d.cover_path) : null;
  const nEdits = Object.keys(item.edits ?? {}).length;
  const when = item.published?.at ?? d.scheduled_at ?? null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="card p-0 overflow-hidden text-left flex flex-col hover:ring-2 hover:ring-aw-primary/50 transition-shadow focus-visible:ring-2 focus-visible:ring-aw-primary"
    >
      <div className={`relative w-full ${isPost ? 'aspect-[3/4]' : 'aspect-[3/2]'} bg-neutral-800`}>
        {visual ? (
          <img src={visual} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white/45">
            <ImageOff className="w-7 h-7" />
            <span className="text-xs font-semibold">{t("Pas encore d'image", 'No image yet')}</span>
          </div>
        )}
        {isPost && (
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 45%, rgba(0,0,0,0.85) 100%)' }} />
        )}
        <span
          className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-[0.8px] text-white"
          style={{ backgroundColor: isPost ? 'var(--aw-primary)' : ARTICLE_ACCENT }}
        >
          {isPost ? t('Dépêche', 'Dispatch') : t('Article', 'Article')}
        </span>
        {nEdits > 0 && (
          <span
            className="absolute bottom-2 right-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[10.5px] font-bold"
            title={t('Retouches en attente de rapatriement dans les fichiers', 'Edits pending')}
          >
            <Pencil className="w-3 h-3" /> {nEdits}
          </span>
        )}
        {isPost && imgs.total > 1 && (
          <span className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/55 text-white text-[11px] font-bold">
            <Images className="w-3 h-3" /> {imgs.total}
          </span>
        )}
        {isPost && (
          <p className={`absolute bottom-0 inset-x-0 px-3 pb-3 text-white font-black text-[15px] leading-5 line-clamp-3 ${written ? '' : 'italic opacity-70'}`}>
            {written ? title : t('Pas encore de texte', 'No text yet')}
          </p>
        )}
      </div>

      <div className="p-3 flex flex-col gap-1.5 flex-1">
        {!isPost && (
          <p className={`body-semi leading-snug line-clamp-2 ${written ? '' : 'italic text-aw-muted'}`}>
            {written ? title : t('Pas encore de texte', 'No text yet')}
          </p>
        )}
        {!written && d.planned_subject && (
          <p className="text-xs text-aw-muted line-clamp-2">{t('Prévu', 'Planned')} : {d.planned_subject}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-aw-muted">
          {theme && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.color }} />
              {isEnglish ? theme.en : theme.fr}
            </span>
          )}
          {d.reunion && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-aw-primary">
              <MapPin className="w-3 h-3" /> Réunion
            </span>
          )}
          {imgs.total > 0 && imgs.ready < imgs.total && (
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {imgs.ready}/{imgs.total} {t('images', 'images')}
            </span>
          )}
        </div>
        {when && (
          <p className={`inline-flex items-center gap-1 text-xs font-semibold ${item.published ? 'text-emerald-700 dark:text-emerald-400' : 'text-aw-text'}`}>
            {item.published ? <CheckCircle2 className="w-3 h-3" /> : <CalendarClock className="w-3 h-3" />}
            {item.published ? t('Publié le', 'Published') : t('Sortie', 'Out')} {formatShort(when, isEnglish, !!item.published || d.scheduled_time !== false)}
          </p>
        )}
        {!when && d.to_publish && (
          <p className="inline-flex items-center gap-1 text-xs font-semibold text-aw-primary">
            <CalendarClock className="w-3 h-3" /> {t('À publier', 'To publish')}
          </p>
        )}
        {!item.published && item.publish_state === 'scheduled' && item.publish_at && (
          <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <AlarmClock className="w-3 h-3" /> {t('Programmé', 'Scheduled')} {formatShort(item.publish_at, isEnglish)}
          </p>
        )}
        {!item.published && item.publish_state === 'failed' && (
          <p className="inline-flex items-center gap-1 text-xs font-bold text-red-600" title={item.publish_error ?? ''}>
            <AlarmClock className="w-3 h-3" /> {t('Publication programmée échouée', 'Scheduled publishing failed')}
          </p>
        )}
        <div className="mt-auto pt-1 flex items-center justify-between gap-2">
          <StatusSteps status={effectiveStatus(item)} />
          <span className="font-mono text-[10.5px] text-aw-muted">{item.id}</span>
        </div>
      </div>
    </button>
  );
}

export default function StudioRedactionPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const { session, isLoading } = useStudioSession();

  const userId = session?.user.id ?? null;
  const cached = userId ? readEditorialPlanCache(userId) : null;
  const [accounts, setAccounts] = useState<PlanAccount[]>(cached?.accounts ?? []);
  const [items, setItems] = useState<PlanItem[]>(cached?.items ?? []);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'forbidden' | 'error'>(cached ? 'ready' : 'loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | null>(readStored());
  const [filter, setFilter] = useState<'all' | 'post' | 'article' | 'reunion'>('all');
  const [view, setView] = useState<View>(readStored(VIEW_KEY) === 'accounts' ? 'accounts' : 'calendar');
  const [sort, setSort] = useState<Sort>(readStored(SORT_KEY) === 'session' ? 'session' : 'date');
  const [openId, setOpenId] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(!!cached?.canEdit);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [proBusy, setProBusy] = useState(false);
  const [proError, setProError] = useState<string | null>(null);
  const openItem = openId ? items.find((it) => it.id === openId) ?? null : null;

  const load = () => {
    setLoadState('loading');
    getEditorialPlan()
      .then((res) => {
        setAccounts(res.accounts);
        setItems(res.items);
        setCanEdit(!!res.canEdit);
        setLoadState('ready');
        if (userId) writeEditorialPlanCache(userId, res);
      })
      .catch((err: Error) => {
        if (/interdit|forbidden/i.test(err.message)) setLoadState('forbidden');
        else { setErrorMsg(err.message); setLoadState('error'); }
      });
  };

  // Chargement une seule fois par utilisateur : la session Supabase change
  // d'objet à chaque rafraîchissement de jeton (retour sur l'onglet), ce qui
  // relançait le chargement. Si le plan est en cache, on l'affiche tel quel ;
  // il se recharge via « Actualiser », une retouche ou après un envoi.
  useEffect(() => {
    if (!userId) return;
    clearRedactionReturn();
    if (!readEditorialPlanCache(userId)) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const closePreview = () => {
    if (draft && draft.value !== draft.initial && !window.confirm(t('Abandonner la retouche en cours ?', 'Discard the current edit?'))) return;
    setDraft(null);
    setSaveError(null);
    setProError(null);
    setOpenId(null);
  };

  // Le contenu du plan (retouches comprises) est DÉPOSÉ dans « À vérifier » : sa
  // page s'ouvre, et c'est là qu'on décide de lancer la vérification.
  // L'onglet s'ouvre avant l'appel, sinon le navigateur le bloque comme pop-up.
  const checkWithPro = async (item: PlanItem) => {
    const built = buildPlanProCheck(item, withEdits(item), isEnglish);
    if (!built.ok) {
      setProError(isEnglish ? built.en : built.fr);
      return;
    }
    setProError(null);
    setProBusy(true);
    const tab = window.open('', '_blank');
    try {
      const id = await proApi.imports.create(built.request);
      const url = `/pro/app/${encodeURIComponent(id)}`;
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (e) {
      tab?.close();
      setProError((e as Error).message || t("ASV Pro n'a pas répondu, réessaie.", 'ASV Pro did not answer, try again.'));
    } finally {
      setProBusy(false);
    }
  };

  /** Enregistre (value) ou annule (null) la retouche du champ ouvert. */
  const commit = async (value: string | null) => {
    if (!openItem || !draft) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await saveEditorialEdit(openItem.id, draft.path, value);
      setItems((prev) => {
        const next = prev.map((it) => (it.id === openItem.id ? { ...it, edits: res.edits } : it));
        if (userId) writeEditorialPlanCache(userId, { accounts, items: next, canEdit });
        return next;
      });
      setDraft(null);
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const editApi: InlineEditApi | null = openItem && canEdit ? {
    active: editMode,
    openPath: draft?.path ?? null,
    isEdited: (path) => !!openItem.edits?.[path],
    open: (path, label, value) => {
      if (draft && draft.path !== path && draft.value !== draft.initial
        && !window.confirm(t('Abandonner la retouche en cours ?', 'Discard the current edit?'))) return;
      setSaveError(null);
      setDraft({ path, label, initial: value, value, limit: editLimit(path), edited: !!openItem.edits?.[path] });
    },
    textFor: (path, value) => (draft?.path !== path ? value : draft.value),
  } : null;

  const countByAccount = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((it) => m.set(it.account_id, (m.get(it.account_id) ?? 0) + 1));
    return m;
  }, [items]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-aw-bg flex items-center justify-center">
        <p className="text-aw-muted">{t('Connexion…', 'Signing in…')}</p>
      </div>
    );
  }
  if (!session) {
    rememberRedactionReturn();
    return <Navigate to="/studio" replace />;
  }

  const account =
    accounts.find((a) => a.slug === activeSlug) ??
    accounts.find((a) => countByAccount.get(a.id)) ??
    accounts[0];
  const accountItems = account ? items.filter((it) => it.account_id === account.id) : [];
  const visible = accountItems.filter((it) =>
    filter === 'all' ? true : filter === 'reunion' ? !!it.data.reunion : it.kind === filter,
  );
  const sessions = [...new Set(accountItems.map((it) => it.session ?? '—'))].sort();
  const totals = accountItems.reduce(
    (acc, it) => {
      const img = imageCount(it);
      acc[it.kind] += 1;
      acc.images += img.total;
      acc.ready += img.ready;
      if (effectiveStatus(it) === 'publié') acc.published += 1;
      return acc;
    },
    { post: 0, article: 0, images: 0, ready: 0, published: 0 },
  );
  // L'aperçu prend le compte du contenu ouvert (la vue Calendrier mélange les comptes).
  const previewAccount = (openItem && accounts.find((a) => a.id === openItem.account_id)) || account;
  const authorName = previewAccount?.display_name || previewAccount?.username || '';
  const avatarSrc = resolveAvatarUrl(previewAccount?.avatar_url);
  const byDate = [...visible].sort(byScheduleDate);

  return (
    <div className="min-h-screen bg-aw-bg text-aw-text">
      <PageMeta
        title={t('Studio — Rédaction', 'Studio — Newsroom')}
        description={t('Plan éditorial des comptes officiels ActuWorld.', 'Editorial plan of the official ActuWorld accounts.')}
        path="/studio/redaction"
      />

      <Section className="pt-10 pb-16">
        <div className="max-w-6xl mx-auto flex flex-col gap-7">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold" style={{ fontFamily: '"Platypi", Georgia, serif' }}>
                {t('Rédaction', 'Newsroom')}
              </h1>
              <p className="text-aw-muted mt-1">
                {t('Les contenus des comptes officiels, tels qu’ils apparaîtront dans l’app.', 'Official accounts’ content, as it will look in the app.')}
              </p>
            </div>
            <button type="button" onClick={load} className="btn-outline inline-flex items-center text-sm">
              <RefreshCw className="w-4 h-4 mr-1.5" /> {t('Actualiser', 'Refresh')}
            </button>
          </header>

          {loadState === 'loading' && <p className="text-aw-muted">{t('Chargement du plan…', 'Loading the plan…')}</p>}

          {loadState === 'forbidden' && (
            <div className="card p-10 text-center">
              <Lock className="w-9 h-9 text-aw-muted mx-auto mb-3" />
              <p className="body-semi">{t('Cette page est réservée à la rédaction.', 'This page is reserved for the newsroom.')}</p>
            </div>
          )}

          {loadState === 'error' && (
            <div className="card p-6">
              <p className="body-semi mb-1">{t('Impossible de charger le plan.', 'Could not load the plan.')}</p>
              <p className="text-aw-muted text-sm">{errorMsg}</p>
            </div>
          )}

          {loadState === 'ready' && account && (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t('Vue', 'View')}>
              {([
                ['calendar', t('Calendrier', 'Calendar'), CalendarClock],
                ['accounts', t('Par compte', 'By account'), Newspaper],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={view === key}
                  onClick={() => { setView(key); store(key, VIEW_KEY); }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                    view === key ? 'bg-aw-primary border-aw-primary text-on-primary' : 'border-aw hover:border-aw-primary'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
          )}

          {loadState === 'ready' && view === 'calendar' && (
            <RedactionCalendar items={items} accounts={accounts} onOpen={setOpenId} />
          )}

          {loadState === 'ready' && view === 'accounts' && account && (
            <>
              <nav className="flex flex-wrap gap-2" aria-label={t('Comptes', 'Accounts')}>
                {accounts.map((a) => {
                  const active = a.slug === account.slug;
                  return (
                    <button
                      key={a.slug}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { setActiveSlug(a.slug); store(a.slug); setFilter('all'); }}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                        active ? 'bg-aw-primary border-aw-primary text-on-primary' : 'border-aw hover:border-aw-primary'
                      }`}
                    >
                      {shortName(a.display_name) || a.username}
                      <span className={`min-w-[22px] px-1.5 rounded-md text-xs tabular-nums ${active ? 'bg-white/25' : 'bg-aw-surface text-aw-muted'}`}>
                        {countByAccount.get(a.id) ?? 0}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="rounded-2xl bg-aw-surface p-5 flex flex-wrap gap-x-10 gap-y-4 items-start justify-between">
                <div className="min-w-0 max-w-xl">
                  <p className="text-lg font-bold" style={{ fontFamily: '"Platypi", Georgia, serif' }}>{account.display_name}</p>
                  <p className="text-aw-muted text-sm font-mono">@{account.username}</p>
                  {account.bio && <p className="text-sm mt-2">{account.bio}</p>}
                </div>
                <dl className="grid grid-cols-4 gap-x-6 gap-y-1 tabular-nums">
                  {[
                    [totals.post, t('Dépêches', 'Dispatches')],
                    [totals.article, t('Articles', 'Articles')],
                    [`${totals.ready}/${totals.images}`, t('Images', 'Images')],
                    [totals.published, t('Publiés', 'Published')],
                  ].map(([value, label]) => (
                    <div key={String(label)}>
                      <dd className="text-2xl font-bold" style={{ fontFamily: '"Platypi", Georgia, serif' }}>{value}</dd>
                      <dt className="text-[11px] uppercase tracking-wider text-aw-muted">{label}</dt>
                    </div>
                  ))}
                </dl>
              </div>

              {accountItems.length === 0 ? (
                <div className="card p-10 text-center text-aw-muted">
                  <Newspaper className="w-9 h-9 mx-auto mb-3" />
                  <p className="body-semi text-aw-text">{t('Rien de prévu pour ce compte pour l’instant.', 'Nothing planned for this account yet.')}</p>
                  <p className="text-sm mt-1">{t('Ses contenus apparaîtront ici dès qu’ils seront ajoutés au plan.', 'Its content will show up here once added to the plan.')}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Filtrer', 'Filter')}>
                    {([
                      ['all', t('Tout', 'All')],
                      ['post', t('Dépêches', 'Dispatches')],
                      ['article', t('Articles', 'Articles')],
                      ['reunion', 'Réunion'],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={filter === key}
                        onClick={() => setFilter(key)}
                        className={`px-3 py-1.5 rounded-lg border text-sm font-semibold ${
                          filter === key ? 'bg-aw-text text-aw-bg border-aw-text' : 'border-aw hover:border-aw-primary'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                    <span className="mx-1 w-px self-stretch bg-aw-text/15" aria-hidden />
                    {([
                      ['date', t('Par date de sortie', 'By release date')],
                      ['session', t('Par session', 'By session')],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={sort === key}
                        onClick={() => { setSort(key); store(key, SORT_KEY); }}
                        className={`px-3 py-1.5 rounded-lg border text-sm font-semibold ${
                          sort === key ? 'bg-aw-text text-aw-bg border-aw-text' : 'border-aw hover:border-aw-primary'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {sort === 'date' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 items-start">
                      {byDate.map((it) => (
                        <ItemCard key={it.id} item={it} onOpen={() => setOpenId(it.id)} />
                      ))}
                    </div>
                  )}

                  {sort === 'session' && sessions.map((s) => {
                    const all = accountItems.filter((it) => (it.session ?? '—') === s);
                    const shown = visible.filter((it) => (it.session ?? '—') === s);
                    if (!shown.length) return null;
                    const nPosts = all.filter((it) => it.kind === 'post').length;
                    const nArts = all.length - nPosts;
                    const nReu = all.filter((it) => it.data.reunion).length;
                    const rule = (n: number, target: number, label: string) => (
                      <span className={`px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                        n >= target ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      }`}>
                        {n}/{target} {label}
                      </span>
                    );
                    return (
                      <section key={s} className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 pb-2 border-b border-aw">
                          <h2 className="text-xl font-bold" style={{ fontFamily: '"Platypi", Georgia, serif' }}>
                            {t('Session', 'Session')} {s.replace(/^s0*/i, '')}
                          </h2>
                          <div className="flex flex-wrap gap-1.5">
                            {rule(nPosts, SESSION_RULE.posts, t('dépêches', 'dispatches'))}
                            {rule(nArts, SESSION_RULE.articles, t('articles', 'articles'))}
                            {rule(nReu, SESSION_RULE.reunion, 'Réunion')}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 items-start">
                          {shown.map((it) => (
                            <ItemCard key={it.id} item={it} onOpen={() => setOpenId(it.id)} />
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
      </Section>

      <InlineEditContext.Provider value={editApi}>
        {openItem?.kind === 'post' && (() => {
          const d = withEdits(openItem);
          return (
            <PostPreview
              cards={toPreviewCards(d)}
              tags={d.tags ?? []}
              authorName={authorName}
              authorHandle={previewAccount?.username ?? null}
              authorExpertise={null}
              avatarSrc={avatarSrc}
              onClose={closePreview}
              showMissing
            />
          );
        })()}
        {openItem?.kind === 'article' && (() => {
          const d = withEdits(openItem);
          return (
            <ArticlePreview
              title={d.title ?? ''}
              dek={d.dek ?? ''}
              coverPath={d.cover_path ?? null}
              coverCredit={{
                credit_kind: d.cover_credit_kind ?? (d.cover_credit ? 'external' : null),
                credit: d.cover_credit ?? null,
                credit_url: d.cover_credit_url ?? null,
              }}
              authorHandle={previewAccount?.username ?? null}
              blocks={d.blocks ?? []}
              sources={d.sources ?? []}
              onClose={closePreview}
              showMissing
            />
          );
        })()}
      </InlineEditContext.Provider>

      {/* Au-dessus de l'aperçu : retouche (membres can_edit) et vérification ASV Pro avant publication */}
      {openItem && (
        <div className="fixed z-[60] top-4 left-4 right-4 sm:right-auto flex flex-wrap items-center gap-2">
          {canEdit && (<>
          <button
            type="button"
            onClick={() => { setEditMode((v) => !v); setDraft(null); setSaveError(null); }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold shadow-lg ${
              editMode ? 'bg-amber-400 text-black' : 'bg-white text-black hover:bg-white/90'
            }`}
          >
            <Pencil className="w-4 h-4" /> {editMode ? t('Retouche activée', 'Editing on') : t('Retoucher', 'Edit')}
          </button>
          {editMode && (
            <span className="px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-semibold">
              {t('Clique sur un texte du téléphone', 'Click any text on the phone')}
              {Object.keys(openItem.edits ?? {}).length > 0 && ` · ${Object.keys(openItem.edits ?? {}).length} ${t('retouche(s)', 'edit(s)')}`}
            </span>
          )}
          </>)}
          {canEdit && (
            <ScheduleControl
              item={openItem}
              isEnglish={isEnglish}
              onChange={(patch) => setItems((prev) => {
                const next = prev.map((it) => (it.id === openItem.id ? { ...it, ...patch } : it));
                if (userId) writeEditorialPlanCache(userId, { accounts, items: next, canEdit });
                return next;
              })}
            />
          )}
          {!openItem.published && (
            <button
              type="button"
              onClick={() => checkWithPro(openItem)}
              disabled={proBusy}
              title={t("La page de vérification s'ouvre dans un nouvel onglet. Rien n'est publié, et rien n'est compté avant ton clic.", 'The check page opens in a new tab. Nothing is published, and nothing is counted before you click.')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold shadow-lg bg-white text-black hover:bg-white/90 disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {proBusy ? t('Envoi à ASV Pro…', 'Sending to ASV Pro…') : t('Vérifier les sources avant de publier', 'Check sources before publishing')}
            </button>
          )}
          {proError && (
            <span role="alert" className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold max-w-md">
              {proError}
            </span>
          )}
        </div>
      )}
      {openItem && draft && (
        <EditPanel
          draft={draft}
          onChange={(value) => setDraft((d) => (d ? { ...d, value } : d))}
          onSave={() => commit(draft.value)}
          onCancel={() => { setDraft(null); setSaveError(null); }}
          onRevert={() => commit(null)}
          saving={saving}
          error={saveError}
        />
      )}
    </div>
  );
}
