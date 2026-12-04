// ASV Pro (H1) — « Contester ce verdict » : l'auteur d'un rapport terminé dit, pour
// un passage, ce qui ne va pas dans le verdict et, s'il le veut, ce qu'il
// attendait. La modération relit ; une contestation retenue devient un cas de la
// série de référence du moteur. Contrat : POST /pro/verifications/:id/disputes
// (api-actuWorld, controllers/disputesController.ts). Pur et testé
// (tests/pro-dispute.test.ts).

import { isUrl } from './draft';

/** Même borne que l'API (DISPUTE_REASON_MAX). */
export const DISPUTE_REASON_MAX = 2000;

/** Ce que l'auteur attendait, dans le vocabulaire de l'app (colonne `expected`). */
export const DISPUTE_EXPECTED = ['confirme', 'contredit', 'non_verifiable', 'hors_sujet'] as const;
export type DisputeExpected = (typeof DISPUTE_EXPECTED)[number];

export type DisputeBody = {
  card_index: number;
  source_url?: string;
  reason: string;
  expected?: DisputeExpected;
};

export type DisputeDraft = {
  reason: string;
  /** '' : l'auteur ne dit pas ce qu'il attendait. */
  expected: DisputeExpected | '';
  /** '' : tout le passage. */
  sourceUrl: string;
};

type Lang = 'fr' | 'en';

/**
 * Réponse attendue en mots : les libellés du rapport (stanceWords), pour que
 * l'auteur choisisse entre les verdicts qu'il voit déjà.
 */
export function expectedWords(value: DisputeExpected, lang: Lang): string {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  switch (value) {
    case 'confirme': return t('Confirmée par la source', 'Confirmed by the source');
    case 'contredit': return t('La source dit le contraire', 'The source says the opposite');
    case 'non_verifiable': return t('Non vérifiable', 'Not verifiable');
    case 'hors_sujet': return t('Source hors sujet', 'Off-topic source');
  }
}

/** Ce qui empêche d'envoyer, en mots ; null si la contestation peut partir. */
export function disputeProblem(draft: DisputeDraft, lang: Lang): string | null {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const reason = draft.reason.trim();
  if (!reason) return t('Explique en quelques mots ce qui ne va pas dans ce verdict.', 'Say in a few words what is wrong with this verdict.');
  if (reason.length > DISPUTE_REASON_MAX) return t(`${DISPUTE_REASON_MAX} caractères au plus.`, `${DISPUTE_REASON_MAX} characters at most.`);
  return null;
}

/** Corps de la requête : champs facultatifs omis quand ils sont vides. */
export function disputeBody(cardIndex: number, draft: DisputeDraft): DisputeBody {
  const body: DisputeBody = { card_index: cardIndex, reason: draft.reason.trim() };
  if (draft.expected) body.expected = draft.expected;
  if (draft.sourceUrl.trim() && isUrl(draft.sourceUrl)) body.source_url = draft.sourceUrl.trim();
  return body;
}

/**
 * Peut-on contester ce passage ? Rapport terminé (l'API refuse avant), et un
 * verdict à contester : un passage sans lien n'a pas été jugé.
 */
export function canDispute(status: string | null | undefined, passageStance: string): boolean {
  return status === 'done' && passageStance !== 'none';
}
