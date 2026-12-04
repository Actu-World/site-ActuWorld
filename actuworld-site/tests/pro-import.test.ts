/**
 * ASV Pro (F2) — importer un article par son adresse (src/lib/pro/articleImport.ts).
 * Lancement : voir l'en-tête de pro-report.test.ts (Vitest de l'API, config minimale).
 */
import { describe, it, expect } from 'vitest';
import {
  addFoundLink, draftFromArticle, foundLinks, importWarningWords, sectionsFromArticle, type ProArticleForm,
} from '../src/lib/pro/articleImport';
import { draftProblems, type Draft } from '../src/lib/pro/draft';

const form = (over: Partial<ProArticleForm> = {}): ProArticleForm => ({
  url: 'https://www.ladepeche.fr/article',
  final_url: 'https://www.ladepeche.fr/article',
  title: 'Piton des Neiges : le plus haut sommet de l’océan Indien',
  author: null,
  published_at: '2026-11-30',
  publisher_domain: 'ladepeche.fr',
  state: 'readable',
  sections: [
    { text: 'Le Piton des Neiges culmine à 3 070 mètres.', sources: [{ url: 'https://fr.wikipedia.org/wiki/Piton_des_Neiges', title: 'Wikipédia' }] },
    { text: 'Un paragraphe de transition, sans lien.', sources: [] },
    { text: '  ', sources: [{ url: 'https://ignore.example/x' }] },
  ],
  document_sources: [
    { url: 'https://www.ign.fr/carte', title: 'Carte IGN' },
    { url: 'https://fr.wikipedia.org/wiki/Piton_des_Neiges' },
    { url: 'https://www.ign.fr/carte' },
    { url: 'javascript:alert(1)' },
  ],
  warnings: [],
  ...over,
});

const empty: Draft = { title: '', sections: [{ text: '', sources: [''] }] };

describe('réponse de l’import → brouillon', () => {
  it('reprend titre et passages, liens compris, en mode « une source par passage »', () => {
    const d = draftFromArticle(empty, form())!;
    expect(d.title).toBe('Piton des Neiges : le plus haut sommet de l’océan Indien');
    expect(d.scope).toBe('passage');
    expect(d.sections).toEqual([
      { text: 'Le Piton des Neiges culmine à 3 070 mètres.', sources: ['https://fr.wikipedia.org/wiki/Piton_des_Neiges'] },
      { text: 'Un paragraphe de transition, sans lien.', sources: [''] },
    ]);
    expect(draftProblems(d)).toEqual([]);
  });

  it('garde le titre du brouillon quand la page n’en donne pas', () => {
    const d = draftFromArticle({ ...empty, title: 'Mon titre' }, form({ title: '' }))!;
    expect(d.title).toBe('Mon titre');
  });

  it('garde les sources du texte déjà saisies (rien ne se perd en changeant de mode)', () => {
    const d = draftFromArticle({ ...empty, scope: 'text', sources: ['https://a.example/'] }, form())!;
    expect(d.sources).toEqual(['https://a.example/']);
  });

  it('rend null quand l’article n’a donné aucun passage : le brouillon ne bouge pas', () => {
    expect(draftFromArticle(empty, form({ sections: [], state: 'blocked_403' }))).toBeNull();
  });

  it('retire les adresses invalides ou en double et garde 3 liens au plus', () => {
    const s = sectionsFromArticle({
      sections: [{
        text: 'Quatre liens.',
        sources: [{ url: 'https://a.fr/' }, { url: 'https://a.fr/' }, { url: 'ftp://b.fr/' }, { url: 'https://c.fr/' }, { url: 'https://d.fr/' }, { url: 'https://e.fr/' }],
      }],
    });
    expect(s[0].sources).toEqual(['https://a.fr/', 'https://c.fr/', 'https://d.fr/']);
  });
});

describe('liens trouvés dans l’article', () => {
  it('écarte les doublons, les liens déjà cités par un passage et les adresses non web', () => {
    expect(foundLinks(form())).toEqual([{ url: 'https://www.ign.fr/carte', title: 'Carte IGN' }]);
  });

  it('ajoute un lien à un passage, dans le champ vide d’abord', () => {
    const d = draftFromArticle(empty, form())!;
    const r = addFoundLink(d, 'https://www.ign.fr/carte', 1);
    expect(r.added).toBe(true);
    expect(r.draft.sections[1].sources).toEqual(['https://www.ign.fr/carte']);
    expect(r.draft.sections[0].sources).toEqual(['https://fr.wikipedia.org/wiki/Piton_des_Neiges']);
  });

  it('« tout le texte » en mode passage : chaque passage qui a de la place, les pleins sont nommés', () => {
    const d: Draft = {
      title: 'T',
      sections: [
        { text: 'a', sources: ['https://1.fr/', 'https://2.fr/', 'https://3.fr/'] },
        { text: 'b', sources: [''] },
        { text: 'c', sources: ['https://1.fr/'] },
      ],
    };
    const r = addFoundLink(d, 'https://ign.fr/', 'text');
    expect(r.added).toBe(true);
    expect(r.full).toEqual([1]);
    expect(r.draft.sections.map((s) => s.sources)).toEqual([
      ['https://1.fr/', 'https://2.fr/', 'https://3.fr/'],
      ['https://ign.fr/'],
      ['https://1.fr/', 'https://ign.fr/'],
    ]);
  });

  it('« tout le texte » en mode texte : rejoint les sources du texte', () => {
    const d: Draft = { title: 'T', scope: 'text', sources: ['https://1.fr/'], sections: [{ text: 'a', sources: [''] }] };
    const r = addFoundLink(d, 'https://ign.fr/', 'text');
    expect(r.draft.sources).toEqual(['https://1.fr/', 'https://ign.fr/']);
    expect(r.draft.sections[0].sources).toEqual(['']);
  });

  it('refuse un passage déjà plein et ne double pas un lien présent', () => {
    const d: Draft = { title: 'T', sections: [{ text: 'a', sources: ['https://1.fr/', 'https://2.fr/', 'https://3.fr/'] }] };
    const full = addFoundLink(d, 'https://ign.fr/', 0);
    expect(full.added).toBe(false);
    expect(full.full).toEqual([1]);
    expect(full.draft).toBe(d);
    const again = addFoundLink(d, 'https://2.fr/', 0);
    expect(again.draft.sections[0].sources).toEqual(['https://1.fr/', 'https://2.fr/', 'https://3.fr/']);
  });
});

describe('avertissements en mots', () => {
  it('traduit chaque code avec ses paramètres, au tutoiement', () => {
    expect(importWarningWords({ code: 'passages_truncated', params: { found: 42, kept: 30 } }, 'fr'))
      .toBe('Ton article compte 42 passages : seuls les 30 premiers sont repris (borne d\'une vérification).');
    expect(importWarningWords({ code: 'sources_truncated', params: { found: 14, kept: 10 } }, 'en'))
      .toBe('Your article cites 14 different sources: only the first 10 are kept (limit of one check).');
    expect(importWarningWords({ code: 'paywall' }, 'fr')).toMatch(/réservé aux abonnés/);
  });

  it('couvre tous les codes du moteur sans retomber sur le repli', () => {
    const codes = ['address_refused', 'unsupported_type', 'not_found', 'blocked', 'waiting_page', 'timeout', 'no_article_text',
      'error', 'paywall', 'no_links', 'passages_truncated', 'sources_truncated', 'passage_sources_moved'];
    for (const code of codes) {
      expect(importWarningWords({ code, message: 'REPLI' }, 'fr')).not.toBe('REPLI');
      expect(importWarningWords({ code }, 'en')).not.toBe('Something went wrong while reading the article.');
    }
  });

  it('un code inconnu reprend le message de l’API en français', () => {
    expect(importWarningWords({ code: 'nouveau', message: 'Message du moteur.' }, 'fr')).toBe('Message du moteur.');
    expect(importWarningWords({ code: 'nouveau', message: 'Message du moteur.' }, 'en')).toBe('Something went wrong while reading the article.');
  });

  it('ne dit jamais « vrai » ni « faux »', () => {
    for (const code of ['paywall', 'no_links', 'blocked', 'error']) {
      for (const lang of ['fr', 'en'] as const) expect(importWarningWords({ code }, lang)).not.toMatch(/\b(vrai|faux|true|false)\b/i);
    }
  });
});
