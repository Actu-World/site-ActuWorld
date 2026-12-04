import { studioApi } from '../studio/api';
import type { StudioCheckRequest } from '../studio/proCheck';
import type {
  ProAccess, ProImportDetail, ProImportSummary, ProInput, ProVerificationDetail, ReportData, UrlCredibility,
} from './types';
import type { ProArticleForm } from './articleImport';
import type { DisputeBody } from './dispute';
import type { ApiKeyCreateBody, CreatedApiKey, ProApiKey } from './apiKeys';
import type { InviteResult, MyOrg, OrgRole, TeamReportSummary } from './team';

// ASV Pro — appels à /api/pro. Même client que le Studio (jeton Supabase,
// renouvellement sur 401) ; les lectures renvoient `{ data }`.

type Envelope<T> = { data: T };

export const proApi = {
  access: () => studioApi.get<Envelope<ProAccess>>('/pro/access').then((r) => r.data),

  create: (input: ProInput) =>
    studioApi.post<Envelope<{ id: string }>>('/pro/verifications', input).then((r) => r.data.id),

  get: (id: string) =>
    studioApi.get<Envelope<ProVerificationDetail>>(`/pro/verifications/${encodeURIComponent(id)}`).then((r) => r.data),

  /** `scope: 'team'` (5.8) : rapports de toute l'équipe, avec leur auteur (responsable et admins). */
  list: (before?: string, limit = 20, scope?: 'team') => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (before) params.set('before', before);
    if (scope) params.set('scope', scope);
    return studioApi.get<Envelope<TeamReportSummary[]>>(`/pro/verifications?${params}`).then((r) => r.data);
  },

  remove: (id: string) => studioApi.delete<{ success: boolean }>(`/pro/verifications/${encodeURIComponent(id)}`),

  rerun: (id: string) =>
    studioApi.post<Envelope<{ id: string }>>(`/pro/verifications/${encodeURIComponent(id)}/rerun`).then((r) => r.data.id),

  /** 3.8 : crée (ou rend) le jeton du lien de lecture seule. */
  share: (id: string) =>
    studioApi.post<Envelope<{ token: string }>>(`/pro/verifications/${encodeURIComponent(id)}/share`).then((r) => r.data.token),

  unshare: (id: string) => studioApi.delete<{ success: boolean }>(`/pro/verifications/${encodeURIComponent(id)}/share`),

  /** Lecture publique, sans compte. */
  shared: (token: string) =>
    studioApi.get<Envelope<ReportData>>(`/pro/shared/${encodeURIComponent(token)}`).then((r) => r.data),

  /** Contenus envoyés par l'app : déposés sans rien lancer, vérifiés à la demande. */
  imports: {
    /**
     * Dépose un brouillon brut sans rien lancer ; l'API le découpe en passages
     * (comme à la publication) et rend l'identifiant de sa page « À vérifier ».
     */
    create: ({ kind, locale, content }: StudioCheckRequest) =>
      studioApi.post<Envelope<{ id: string }>>('/pro/imports', { kind, locale, content }).then((r) => r.data.id),
    list: () => studioApi.get<Envelope<ProImportSummary[]>>('/pro/imports').then((r) => r.data),
    get: (id: string) =>
      studioApi.get<Envelope<ProImportDetail>>(`/pro/imports/${encodeURIComponent(id)}`).then((r) => r.data),
    /** Lance la vérification (compte dans le quota) et rend l'identifiant du rapport. */
    verify: (id: string) =>
      studioApi.post<Envelope<{ id: string }>>(`/pro/imports/${encodeURIComponent(id)}/verify`).then((r) => r.data.id),
    /** Comme `verify`, en disant aussi si un rapport existant a été rouvert (rien compté). */
    launch: (id: string) =>
      studioApi.post<Envelope<{ id: string; reused?: boolean }>>(`/pro/imports/${encodeURIComponent(id)}/verify`)
        .then((r) => ({ id: r.data.id, reused: r.data.reused === true })),
    remove: (id: string) => studioApi.delete<{ success: boolean }>(`/pro/imports/${encodeURIComponent(id)}`),
  },

  /**
   * F2 : fait lire un article par son adresse et rend le formulaire prêt à remplir.
   * Rien n'est enregistré ni compté : seule la vérification lancée ensuite compte.
   */
  importArticle: (url: string, locale: 'fr' | 'en') =>
    studioApi.post<Envelope<ProArticleForm>>('/pro/import-article', { url, locale }).then((r) => r.data),

  /**
   * H1 : conteste le verdict d'un passage (auteur du rapport, rapport terminé).
   * `reused` : la même contestation était déjà en attente, rien n'est doublé.
   */
  dispute: (id: string, body: DisputeBody) =>
    studioApi.post<Envelope<{ id: string; reused?: boolean }>>(`/pro/verifications/${encodeURIComponent(id)}/disputes`, body)
      .then((r) => ({ id: r.data.id, reused: r.data.reused === true })),

  /** 5.9 : clés API du compte (formules qui ouvrent l'API). La clé en clair n'est rendue qu'à la création. */
  apiKeys: {
    list: () => studioApi.get<Envelope<ProApiKey[]>>('/pro/api-keys').then((r) => r.data),
    create: (body: ApiKeyCreateBody) => studioApi.post<Envelope<CreatedApiKey>>('/pro/api-keys', body).then((r) => r.data),
    revoke: (id: string) =>
      studioApi.delete<{ success: boolean; revoked_at?: string }>(`/pro/api-keys/${encodeURIComponent(id)}`)
        .then((r) => r.revoked_at ?? new Date().toISOString()),
  },

  /** 5.8 : comptes d'équipe (404 tant que l'API ne les a pas ouverts). */
  org: {
    get: () => studioApi.get<Envelope<MyOrg>>('/pro/org').then((r) => r.data),
    create: (name: string) => studioApi.post<Envelope<{ id: string; name: string }>>('/pro/org', { name }).then((r) => r.data),
    invite: (email: string, role: OrgRole) =>
      studioApi.post<Envelope<InviteResult>>('/pro/org/invitations', { email, role }).then((r) => r.data),
    setRole: (userId: string, role: OrgRole) =>
      studioApi.patch<{ success: boolean }>(`/pro/org/members/${encodeURIComponent(userId)}`, { role }),
    remove: (userId: string) => studioApi.delete<{ success: boolean }>(`/pro/org/members/${encodeURIComponent(userId)}`),
    join: (orgId: string) => studioApi.post<{ success: boolean }>('/pro/org/join', { org_id: orgId }),
    leave: () => studioApi.post<{ success: boolean; dissolved?: boolean }>('/pro/org/leave'),
  },

  checkUrls: (urls: string[]) =>
    studioApi.post<Envelope<UrlCredibility[]>>('/pro/urls', { urls }).then((r) => r.data),
};
