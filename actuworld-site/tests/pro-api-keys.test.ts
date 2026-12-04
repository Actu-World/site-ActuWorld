/**
 * ASV Pro (5.9) — clés API dans « Compte » (src/lib/pro/apiKeys.ts).
 * Lancement : voir l'en-tête de pro-report.test.ts (Vitest de l'API, config minimale).
 */
import { describe, it, expect } from 'vitest';
import {
  activeKeys, apiKeysAllowed, keyQuotaWords, keyStatusWords, lastUsedWords, parseKeyForm, sortKeys, type ProApiKey,
} from '../src/lib/pro/apiKeys';

const key = (over: Partial<ProApiKey>): ProApiKey => ({
  id: 'k', name: 'CMS', prefix: 'asv_live_AbCd1234', scopes: ['verifications:write', 'verifications:read'],
  monthly_quota: null, created_at: '2026-12-01T10:00:00.000Z', last_used_at: null, revoked_at: null, ...over,
});

describe('la formule ouvre-t-elle l’API ?', () => {
  it('comme l’API : toutes les formules sauf Découverte', () => {
    expect(apiKeysAllowed({ plan: 'discovery' })).toBe(false);
    expect(apiKeysAllowed({ plan: null })).toBe(false);
    for (const plan of ['beta', 'pro', 'team', 'staff']) expect(apiKeysAllowed({ plan })).toBe(true);
  });
  it('suit `features.api` quand l’API l’envoie', () => {
    const features = { history: true, export: true, share: true, review: true };
    expect(apiKeysAllowed({ plan: 'pro', features: { ...features, api: false } })).toBe(false);
    expect(apiKeysAllowed({ plan: 'discovery', features: { ...features, api: true } })).toBe(true);
    expect(apiKeysAllowed({ plan: 'pro', features })).toBe(true);
  });
});

describe('formulaire « Créer une clé »', () => {
  it('nom seul : pas de quota propre', () => {
    expect(parseKeyForm('  CMS Ouest ', '', 'fr')).toEqual({ ok: true, body: { name: 'CMS Ouest' } });
  });
  it('quota entier de 1 à 10 000', () => {
    expect(parseKeyForm('Recette', '200', 'fr')).toEqual({ ok: true, body: { name: 'Recette', monthly_quota: 200 } });
    for (const bad of ['0', '10001', '2.5', '-3', 'abc']) expect(parseKeyForm('Recette', bad, 'fr').ok).toBe(false);
  });
  it('nom vide ou trop long', () => {
    expect(parseKeyForm('  ', '', 'fr')).toEqual({ ok: false, error: 'Donne un nom à ta clé (par exemple le nom de ton CMS).' });
    expect(parseKeyForm('x'.repeat(81), '', 'en').ok).toBe(false);
  });
});

describe('liste des clés', () => {
  const list = [
    key({ id: 'old-revoked', created_at: '2026-11-01T00:00:00Z', revoked_at: '2026-11-20T00:00:00Z' }),
    key({ id: 'old', created_at: '2026-11-02T00:00:00Z' }),
    key({ id: 'new', created_at: '2026-12-02T00:00:00Z' }),
    key({ id: 'new-revoked', created_at: '2026-12-03T00:00:00Z', revoked_at: '2026-12-03T10:00:00Z' }),
  ];
  it('actives d’abord, les plus récentes en tête', () => {
    expect(sortKeys(list).map((k) => k.id)).toEqual(['new', 'old', 'new-revoked', 'old-revoked']);
  });
  it('compte les clés actives (plafond de 10)', () => {
    expect(activeKeys(list).map((k) => k.id)).toEqual(['old', 'new']);
  });
  it('en mots', () => {
    expect(lastUsedWords(key({}), 'fr')).toBe('Jamais utilisée');
    expect(lastUsedWords(key({ last_used_at: '2026-12-02T09:00:00Z' }), 'fr')).toMatch(/^Dernière utilisation le 2 déc/);
    expect(keyStatusWords(key({ revoked_at: '2026-12-03T10:00:00Z' }), 'fr')).toMatch(/^Révoquée le 3 déc/);
    expect(keyStatusWords(key({}), 'en')).toBe('Active');
    expect(keyQuotaWords(key({}), 'fr')).toBe('Quota du compte');
    expect(keyQuotaWords(key({ monthly_quota: 200 }), 'en')).toBe('200 checks / month');
  });
});
