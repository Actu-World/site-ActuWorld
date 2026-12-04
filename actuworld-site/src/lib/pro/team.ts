// ASV Pro (5.8) — comptes d'équipe (offre « Rédaction »). Contrat : GET/POST
// /pro/org, POST /pro/org/invitations, PATCH|DELETE /pro/org/members/:userId,
// POST /pro/org/join, POST /pro/org/leave, GET /pro/verifications?scope=team
// (api-actuWorld, controllers/proOrgController.ts). Tout est éteint côté API sans
// PRO_TEAMS_ENABLED : `GET /pro/access` n'envoie alors pas de champ `org`.
// Pur et testé (tests/pro-team.test.ts).

import type { ProAccess, ProVerificationSummary } from './types';

export type OrgRole = 'owner' | 'admin' | 'member';

/** `GET /pro/access` → `org` : l'équipe rejointe, ou null. */
export type ProAccessOrg = { id: string; name: string; role: OrgRole; seats: number; seat_quota: number };

export type OrgMember = {
  user_id: string;
  role: OrgRole;
  username: string | null;
  display_name: string | null;
  /** Montrée au responsable et aux admins seulement. */
  invited_email?: string | null;
  invited_at: string;
  joined_at: string | null;
};

export type OrgDetail = {
  id: string;
  name: string;
  plan: string;
  seats: number;
  seat_quota: number;
  quota: number;
  used_this_month: number;
};

/** `GET /pro/org` : pas d'équipe, invitation en attente, ou équipe rejointe. */
export type MyOrg =
  | { org: null }
  | { org: { id: string; name: string }; pending: true }
  | { org: OrgDetail; role: OrgRole; pending: false; members: OrgMember[] };

export type InviteResult = { user_id: string; role: OrgRole; join_url: string; mailed: boolean };

/** Rapport de l'équipe (`scope=team`) : son auteur en plus. */
export type TeamReportSummary = ProVerificationSummary & {
  mine?: boolean;
  author?: { id: string; username: string | null; display_name: string | null };
};

type Lang = 'fr' | 'en';
type AccessWithOrg = Pick<ProAccess, 'plan' | 'moderator'> & { org?: ProAccessOrg | null };

/** Les comptes d'équipe sont-ils ouverts côté API ? (champ `org` présent, même nul). */
export function teamsOpen(access: { org?: ProAccessOrg | null }): boolean {
  return access.org !== undefined;
}

/** Onglet « Équipe » : équipes ouvertes, et une équipe rejointe ou le droit d'en créer une. */
export function showTeamTab(access: AccessWithOrg): boolean {
  return teamsOpen(access) && (!!access.org || canCreateOrg(access));
}

/** Créer une équipe : formule Rédaction (`team`, donnée par la modération) ou modération, comme l'API. */
export function canCreateOrg(access: Pick<ProAccess, 'plan' | 'moderator'>): boolean {
  return access.moderator || access.plan === 'team';
}

export const isManager = (role: OrgRole | null | undefined) => role === 'owner' || role === 'admin';

/** Filtre « L'équipe » sur Mes rapports : responsable et admins d'une équipe rejointe. */
export function canSeeTeamReports(access: { org?: ProAccessOrg | null }): boolean {
  return isManager(access.org?.role);
}

export function roleWords(role: OrgRole, lang: Lang): string {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  if (role === 'owner') return t('Responsable', 'Owner');
  if (role === 'admin') return t('Admin', 'Admin');
  return t('Membre', 'Member');
}

/** Nom affiché d'un membre : nom, pseudo, adresse d'invitation, sinon une mention générale. */
export function memberName(m: Pick<OrgMember, 'display_name' | 'username' | 'invited_email'>, lang: Lang): string {
  return m.display_name?.trim() || (m.username ? `@${m.username}` : '') || m.invited_email?.trim() || (lang === 'en' ? 'ActuWorld account' : 'Compte ActuWorld');
}

/** Auteur d'un rapport d'équipe en mots. */
export function authorWords(r: Pick<TeamReportSummary, 'mine' | 'author'>, lang: Lang): string {
  if (r.mine) return lang === 'en' ? 'You' : 'Toi';
  if (!r.author) return '—';
  return memberName({ display_name: r.author.display_name, username: r.author.username, invited_email: null }, lang);
}

/** Peut-on retirer ce membre ? Mêmes règles que l'API (removeOrgMember). */
export function canRemove(myRole: OrgRole, myId: string, target: Pick<OrgMember, 'user_id' | 'role'>): boolean {
  if (!isManager(myRole) || target.user_id === myId || target.role === 'owner') return false;
  return target.role !== 'admin' || myRole === 'owner';
}

/** Changer le rôle (membre ↔ admin) : le responsable seulement, pas le sien. */
export function canChangeRole(myRole: OrgRole, myId: string, target: Pick<OrgMember, 'user_id' | 'role'>): boolean {
  return myRole === 'owner' && target.user_id !== myId && target.role !== 'owner';
}

/** Transmettre la responsabilité : à un membre qui a rejoint l'équipe. */
export function canTransfer(myRole: OrgRole, myId: string, target: Pick<OrgMember, 'user_id' | 'role' | 'joined_at'>): boolean {
  return canChangeRole(myRole, myId, target) && !!target.joined_at;
}

/** Inviter un admin : le responsable seulement. */
export const invitableRoles = (myRole: OrgRole): OrgRole[] => (myRole === 'owner' ? ['member', 'admin'] : ['member']);

/** Quitter : un responsable ne part qu'en dernier (l'équipe est alors dissoute). */
export type LeaveMode = 'leave' | 'dissolve' | 'transfer_first';
export function leaveMode(myRole: OrgRole, memberCount: number): LeaveMode {
  if (myRole !== 'owner') return 'leave';
  return memberCount > 1 ? 'transfer_first' : 'dissolve';
}

/** Sièges pris (invitations comprises) sur sièges achetés. */
export function seatsWords(members: number, seats: number, lang: Lang): string {
  return lang === 'en' ? `${members} of ${seats} seats taken` : `${members} siège(s) pris sur ${seats}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (value: string) => value.trim().length <= 254 && EMAIL_RE.test(value.trim());
