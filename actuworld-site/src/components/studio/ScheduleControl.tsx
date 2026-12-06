import { useState } from 'react';
import { AlarmClock, Loader2, X } from 'lucide-react';
import {
  formatShort, isoToParisInput, parisInputToIso, scheduleEditorialItem, unscheduleEditorialItem,
  type PlanItem, type PublishState,
} from '../../lib/studio/redaction';

// Publication programmée d'un contenu de la rédaction (au-dessus de l'aperçu).
// L'API publie elle-même à l'heure dite, au nom du compte officiel, avec le texte
// du plan à ce moment-là : une retouche faite d'ici là part avec le contenu.

type Props = {
  item: PlanItem;
  isEnglish: boolean;
  onChange: (patch: Pick<PlanItem, 'publish_at' | 'publish_state' | 'publish_error'>) => void;
};

const BTN = 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold shadow-lg disabled:opacity-60';

export function ScheduleControl({ item, isEnglish, onChange }: Props) {
  const t = (fr: string, en: string) => (isEnglish ? en : fr);
  const [picking, setPicking] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const state: PublishState | null = item.publish_state ?? null;

  if (item.published || state === 'published') return null;

  const openPicker = () => {
    const base = item.publish_at ?? item.data.scheduled_at ?? new Date(Date.now() + 60 * 60 * 1000).toISOString();
    setValue(isoToParisInput(base));
    setError(null);
    setPicking(true);
  };

  const confirm = async () => {
    if (!value) return;
    setBusy(true);
    setError(null);
    try {
      const res = await scheduleEditorialItem(item.id, parisInputToIso(value));
      onChange({ publish_at: res.publish_at, publish_state: 'scheduled', publish_error: null });
      setPicking(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    setError(null);
    try {
      await unscheduleEditorialItem(item.id);
      onChange({ publish_at: null, publish_state: null, publish_error: null });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {state === 'publishing' && (
        <span className={`${BTN} bg-white text-black`}>
          <Loader2 className="w-4 h-4 animate-spin" /> {t('Publication en cours…', 'Publishing…')}
        </span>
      )}

      {state === 'scheduled' && item.publish_at && !picking && (
        <span className={`${BTN} bg-emerald-600 text-white`}>
          <AlarmClock className="w-4 h-4" />
          {t('Programmé', 'Scheduled')} · {formatShort(item.publish_at, isEnglish)}
          <button type="button" onClick={openPicker} disabled={busy} className="ml-1 underline font-semibold">
            {t('Changer', 'Change')}
          </button>
          <button type="button" onClick={cancel} disabled={busy} aria-label={t('Annuler la programmation', 'Cancel scheduling')} className="ml-1">
            <X className="w-4 h-4" />
          </button>
        </span>
      )}

      {state === 'failed' && !picking && (
        <span role="alert" className={`${BTN} bg-red-600 text-white max-w-md`}>
          {t('Échec de la publication programmée', 'Scheduled publishing failed')}
          {item.publish_error ? ` : ${item.publish_error}` : ''}
          <button type="button" onClick={openPicker} disabled={busy} className="ml-1 underline">{t('Reprogrammer', 'Reschedule')}</button>
        </span>
      )}

      {!state && !picking && (
        <button type="button" onClick={openPicker} className={`${BTN} bg-white text-black hover:bg-white/90`}
          title={t("L'API publie le contenu à l'heure choisie, avec le texte du moment (retouches comprises).", 'The API publishes the content at the chosen time, with its current text (edits included).')}>
          <AlarmClock className="w-4 h-4" /> {t('Programmer la publication', 'Schedule publishing')}
        </button>
      )}

      {picking && (
        <span className={`${BTN} bg-white text-black`}>
          <AlarmClock className="w-4 h-4" />
          <label className="sr-only" htmlFor={`schedule-${item.id}`}>{t('Date et heure (Paris)', 'Date and time (Paris)')}</label>
          <input
            id={`schedule-${item.id}`}
            type="datetime-local"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="border border-black/20 rounded-md px-2 py-1 text-sm font-normal"
          />
          <span className="text-xs font-normal">{t('heure de Paris', 'Paris time')}</span>
          <button type="button" onClick={confirm} disabled={busy || !value} className="px-2.5 py-1 rounded-md bg-emerald-600 text-white">
            {busy ? t('…', '…') : t('Programmer', 'Schedule')}
          </button>
          <button type="button" onClick={() => setPicking(false)} disabled={busy} aria-label={t('Fermer', 'Close')}>
            <X className="w-4 h-4" />
          </button>
        </span>
      )}

      {error && (
        <span role="alert" className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold max-w-md">{error}</span>
      )}
    </>
  );
}
