/**
 * ASV Pro (5.8) — comptes d'équipe (src/lib/pro/team.ts). Règles de l'API
 * (controllers/proOrgController.ts) reprises côté site pour n'afficher que les
 * actions permises. Lancement : voir l'en-tête de pro-report.test.ts.
 */
import { describe, it, expect } from 'vitest';
import {
  authorWords, canChangeRole, canCreateOrg, canRemove, canSeeTeamReports, canTransfer, invitableRoles, isEmail, leaveMode,
  memberName, roleWords, showTeamTab, teamsOpen, type ProAccessOrg,
} from '../src/lib/pro/team';

const org = (role: ProAccessOrg['role']): ProAccessOrg => ({ id: 'o', name: 'Rédaction Ouest', role, seats: 3, seat_quota: 150 });

describe('équipes ouvertes ou non', () => {
  it('sans champ `org` (PRO_TEAMS_ENABLED éteint) : rien ne s’affiche', () => {
    expect(teamsOpen({})).toBe(false);
    expect(showTeamTab({ plan: 'team', moderator: true })).toBe(false);
    expect(canSeeTeamReports({})).toBe(false);
  });
  it('ouvertes : onglet pour qui a une équipe ou peut en créer une', () => {
    expect(showTeamTab({ plan: 'pro', moderator: false, org: null })).toBe(false);
    expect(showTeamTab({ plan: 'team', moderator: false, org: null })).toBe(true);
    expect(showTeamTab({ plan: 'pro', moderator: true, org: null })).toBe(true);
    expect(showTeamTab({ plan: 'team', moderator: false, org: org('member') })).toBe(true);
  });
  it('créer : formule Rédaction ou modération, comme l’API', () => {
    expect(canCreateOrg({ plan: 'team', moderator: false })).toBe(true);
    expect(canCreateOrg({ plan: 'pro', moderator: false })).toBe(false);
    expect(canCreateOrg({ plan: 'discovery', moderator: true })).toBe(true);
  });
  it('filtre « L’équipe » : responsable et admins seulement', () => {
    expect(canSeeTeamReports({ org: org('owner') })).toBe(true);
    expect(canSeeTeamReports({ org: org('admin') })).toBe(true);
    expect(canSeeTeamReports({ org: org('member') })).toBe(false);
    expect(canSeeTeamReports({ org: null })).toBe(false);
  });
});

describe('actions sur les membres', () => {
  const me = 'me';
  const member = { user_id: 'u1', role: 'member' as const, joined_at: '2026-12-01' };
  const admin = { user_id: 'u2', role: 'admin' as const, joined_at: '2026-12-01' };
  const owner = { user_id: 'u3', role: 'owner' as const, joined_at: '2026-12-01' };
  const self = { user_id: me, role: 'owner' as const, joined_at: '2026-12-01' };
  const invited = { user_id: 'u4', role: 'member' as const, joined_at: null };

  it('retirer : responsable tout sauf lui-même ; admin les membres seulement ; membre rien', () => {
    expect(canRemove('owner', me, member)).toBe(true);
    expect(canRemove('owner', me, admin)).toBe(true);
    expect(canRemove('owner', me, self)).toBe(false);
    expect(canRemove('admin', me, member)).toBe(true);
    expect(canRemove('admin', me, admin)).toBe(false);
    expect(canRemove('admin', me, owner)).toBe(false);
    expect(canRemove('member', me, member)).toBe(false);
  });
  it('changer un rôle : le responsable, pour les autres', () => {
    expect(canChangeRole('owner', me, member)).toBe(true);
    expect(canChangeRole('owner', me, self)).toBe(false);
    expect(canChangeRole('admin', me, member)).toBe(false);
  });
  it('transmettre : à quelqu’un qui a rejoint', () => {
    expect(canTransfer('owner', me, member)).toBe(true);
    expect(canTransfer('owner', me, invited)).toBe(false);
  });
  it('inviter un admin : le responsable seulement', () => {
    expect(invitableRoles('owner')).toEqual(['member', 'admin']);
    expect(invitableRoles('admin')).toEqual(['member']);
  });
  it('quitter : le responsable transmet d’abord, ou dissout s’il est seul', () => {
    expect(leaveMode('member', 3)).toBe('leave');
    expect(leaveMode('admin', 3)).toBe('leave');
    expect(leaveMode('owner', 3)).toBe('transfer_first');
    expect(leaveMode('owner', 1)).toBe('dissolve');
  });
});

describe('en mots', () => {
  it('rôles', () => {
    expect(roleWords('owner', 'fr')).toBe('Responsable');
    expect(roleWords('member', 'en')).toBe('Member');
  });
  it('nom d’un membre : nom, pseudo, adresse, sinon mention générale', () => {
    expect(memberName({ display_name: 'Léa Martin', username: 'lea', invited_email: 'lea@x.fr' }, 'fr')).toBe('Léa Martin');
    expect(memberName({ display_name: ' ', username: 'lea', invited_email: null }, 'fr')).toBe('@lea');
    expect(memberName({ display_name: null, username: null, invited_email: 'lea@x.fr' }, 'fr')).toBe('lea@x.fr');
    expect(memberName({ display_name: null, username: null }, 'en')).toBe('ActuWorld account');
  });
  it('auteur d’un rapport d’équipe', () => {
    expect(authorWords({ mine: true }, 'fr')).toBe('Toi');
    expect(authorWords({ mine: false, author: { id: 'a', username: 'paul', display_name: null } }, 'fr')).toBe('@paul');
  });
  it('adresse e-mail', () => {
    expect(isEmail(' lea@redaction.fr ')).toBe(true);
    expect(isEmail('lea@redaction')).toBe(false);
  });
});
