import { useState } from 'react';
import { Check, Flag, Loader2, Send } from 'lucide-react';
import { proApi } from '../../lib/pro/api';
import {
  DISPUTE_EXPECTED, DISPUTE_REASON_MAX, disputeBody, disputeProblem, expectedWords, type DisputeDraft,
} from '../../lib/pro/dispute';
import type { Lang, SectionView } from '../../lib/pro/report';

// ASV Pro (H1) — « Contester ce verdict », sous un passage du rapport privé.
// Formulaire court : ce qui ne va pas, et, si tu veux, le verdict attendu (et la
// source visée quand le passage en a plusieurs). Jamais sur un rapport partagé.

const emptyDraft = (): DisputeDraft => ({ reason: '', expected: '', sourceUrl: '' });

const domainOf = (u: string) => {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; }
};

export function DisputePassage({ reportId, view, lang }: { reportId: string; view: SectionView; lang: Lang }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DisputeDraft>(emptyDraft);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<null | { reused: boolean }>(null);
  const passage = view.index + 1;
  const sources = [...new Set(view.input.sources.map((s) => s.url))];
  const problem = disputeProblem(draft, lang);
  const ids = { reason: `dispute-reason-${passage}`, expected: `dispute-expected-${passage}`, source: `dispute-source-${passage}` };

  if (done) {
    return (
      <p className="mt-5 border-t border-aw pt-4 text-sm inline-flex items-start gap-2 w-full" role="status">
        <Check className="w-4 h-4 mt-0.5 shrink-0 text-aw-primary" aria-hidden="true" />
        {done.reused
          ? t('Tu as déjà contesté ce verdict : ta contestation est en cours de relecture.',
            'You have already disputed this verdict: your dispute is being reviewed.')
          : t('Merci, ta contestation est enregistrée. L’équipe ASV la relit ; si elle est retenue, elle sert à corriger le moteur.',
            'Thanks, your dispute is saved. The ASV team reviews it; if it is upheld, it is used to correct the engine.')}
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mt-5 border-t border-aw pt-3 print:hidden">
        <button type="button" className="btn-link text-sm text-aw-muted" onClick={() => setOpen(true)}>
          <Flag className="w-4 h-4" aria-hidden="true" />
          {t('Contester ce verdict', 'Dispute this verdict')}
        </button>
      </div>
    );
  }

  const send = async () => {
    if (problem || sending) return;
    setSending(true);
    setError(null);
    try {
      setDone(await proApi.dispute(reportId, disputeBody(view.index, draft)));
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  };

  return (
    <div className="mt-5 border-t border-aw pt-4 space-y-3 text-sm print:hidden">
      <p className="body-semi">{t(`Contester le verdict du passage ${passage}`, `Dispute the verdict of passage ${passage}`)}</p>
      <div>
        <label htmlFor={ids.reason} className="block mb-1">{t('Qu’est-ce qui ne va pas dans ce verdict ?', 'What is wrong with this verdict?')}</label>
        <textarea
          id={ids.reason}
          className="field min-h-[90px]"
          maxLength={DISPUTE_REASON_MAX}
          value={draft.reason}
          onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))}
          placeholder={t('Ex. : la source dit bien 3 070 mètres, au deuxième paragraphe.', 'E.g. the source does say 3,070 metres, in the second paragraph.')}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <div>
          <label htmlFor={ids.expected} className="block mb-1">{t('Verdict attendu (facultatif)', 'Expected verdict (optional)')}</label>
          <select
            id={ids.expected}
            className="field py-1.5 w-auto"
            value={draft.expected}
            onChange={(e) => setDraft((d) => ({ ...d, expected: e.target.value as DisputeDraft['expected'] }))}
          >
            <option value="">{t('Je ne sais pas', 'I don’t know')}</option>
            {DISPUTE_EXPECTED.map((value) => <option key={value} value={value}>{expectedWords(value, lang)}</option>)}
          </select>
        </div>
        {sources.length > 1 && (
          <div>
            <label htmlFor={ids.source} className="block mb-1">{t('Source visée (facultatif)', 'Source concerned (optional)')}</label>
            <select
              id={ids.source}
              className="field py-1.5 w-auto"
              value={draft.sourceUrl}
              onChange={(e) => setDraft((d) => ({ ...d, sourceUrl: e.target.value }))}
            >
              <option value="">{t('Tout le passage', 'The whole passage')}</option>
              {sources.map((url) => <option key={url} value={url}>{domainOf(url)}</option>)}
            </select>
          </div>
        )}
      </div>
      {error && <p className="text-red-600" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary btn-sm" disabled={!!problem || sending} onClick={send}>
          {sending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Send className="w-4 h-4" aria-hidden="true" />}
          {t('Envoyer la contestation', 'Send the dispute')}
        </button>
        <button type="button" className="btn-outline btn-sm" disabled={sending} onClick={() => { setOpen(false); setDraft(emptyDraft()); setError(null); }}>
          {t('Annuler', 'Cancel')}
        </button>
      </div>
      <p className="caption text-aw-muted">
        {t('Seule l’équipe ASV lit ta contestation, avec le passage et ses sources. Le rapport ne change pas.',
          'Only the ASV team reads your dispute, along with the passage and its sources. The report does not change.')}
      </p>
    </div>
  );
}
