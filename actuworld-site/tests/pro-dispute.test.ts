/**
 * ASV Pro (H1) — « Contester ce verdict » (src/lib/pro/dispute.ts).
 * Lancement : voir l'en-tête de pro-report.test.ts (Vitest de l'API, config minimale).
 */
import { describe, it, expect } from 'vitest';
import {
  canDispute, DISPUTE_EXPECTED, DISPUTE_REASON_MAX, disputeBody, disputeProblem, expectedWords,
} from '../src/lib/pro/dispute';
import { stanceWords } from '../src/lib/pro/report';

describe('corps de la contestation', () => {
  it('envoie le passage et la raison, sans champ facultatif vide', () => {
    expect(disputeBody(2, { reason: '  La source dit bien 3 070 m.  ', expected: '', sourceUrl: '' }))
      .toEqual({ card_index: 2, reason: 'La source dit bien 3 070 m.' });
  });

  it('ajoute le verdict attendu et la source visée quand ils sont donnés', () => {
    expect(disputeBody(0, { reason: 'x', expected: 'confirme', sourceUrl: 'https://eures.europa.eu/a' }))
      .toEqual({ card_index: 0, reason: 'x', expected: 'confirme', source_url: 'https://eures.europa.eu/a' });
  });

  it('n’envoie pas une source qui n’est pas une adresse web', () => {
    expect(disputeBody(0, { reason: 'x', expected: '', sourceUrl: 'pas une adresse' })).not.toHaveProperty('source_url');
  });

  it('les valeurs attendues sont celles de l’API', () => {
    expect([...DISPUTE_EXPECTED]).toEqual(['confirme', 'contredit', 'non_verifiable', 'hors_sujet']);
  });
});

describe('ce qui empêche d’envoyer', () => {
  it('une raison vide ou faite d’espaces', () => {
    expect(disputeProblem({ reason: '   ', expected: 'contredit', sourceUrl: '' }, 'fr')).toMatch(/ce qui ne va pas/);
  });
  it('une raison trop longue', () => {
    expect(disputeProblem({ reason: 'a'.repeat(DISPUTE_REASON_MAX + 1), expected: '', sourceUrl: '' }, 'en')).toMatch(/2000/);
  });
  it('rien sinon', () => {
    expect(disputeProblem({ reason: 'ok', expected: '', sourceUrl: '' }, 'fr')).toBeNull();
  });
});

describe('quand proposer « Contester ce verdict »', () => {
  it('rapport terminé et passage jugé seulement', () => {
    expect(canDispute('done', 'contradicts')).toBe(true);
    expect(canDispute('done', 'opinion')).toBe(true);
    expect(canDispute('done', 'none')).toBe(false);
    expect(canDispute('pending', 'supports')).toBe(false);
    expect(canDispute('failed', 'supports')).toBe(false);
  });
});

describe('mots du verdict attendu', () => {
  it('reprennent les libellés du rapport', () => {
    expect(expectedWords('confirme', 'fr')).toBe(stanceWords('supports', 'fr'));
    expect(expectedWords('contredit', 'en')).toBe(stanceWords('contradicts', 'en'));
    expect(expectedWords('non_verifiable', 'fr')).toBe(stanceWords('unverifiable', 'fr'));
    expect(expectedWords('hors_sujet', 'en')).toBe(stanceWords('unrelated', 'en'));
  });
  it('ne disent jamais « vrai » ni « faux »', () => {
    for (const v of DISPUTE_EXPECTED) for (const lang of ['fr', 'en'] as const) {
      expect(expectedWords(v, lang)).not.toMatch(/\b(vrai|faux|true|false)\b/i);
    }
  });
});
