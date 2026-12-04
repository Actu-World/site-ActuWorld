import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, Loader2, LogOut, Trash2, UserPlus, Users } from 'lucide-react';
import { ProShell } from '../../components/pro/ProShell';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStudioSession } from '../../hooks/useStudioSession';
import { proApi } from '../../lib/pro/api';
import type { ProAccess } from '../../lib/pro/types';
import {
  canChangeRole, canCreateOrg, canRemove, canTransfer, invitableRoles, isEmail, isManager, leaveMode, memberName, roleWords,
  seatsWords, teamsOpen, type InviteResult, type MyOrg, type OrgDetail, type OrgMember, type OrgRole,
} from '../../lib/pro/team';

// ASV Pro (5.8) — /pro/equipe : créer l'équipe (formule Rédaction), inviter des
// comptes ActuWorld, voir les membres et leurs rôles, retirer, quitter.
// Lien d'invitation : /pro/equipe?rejoindre=<id de l'équipe>.

const CONTACT = 'mailto:contact@actuworld.fr?subject=ASV%20Pro%20%C3%A9quipe';

type Lang = 'fr' | 'en';
type Translate = (fr: string, en: string) => string;

function CreateOrg({ t, onCreated }: { t: Translate; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await proApi.org.create(name.trim());
      onCreated();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="card p-6 space-y-4 max-w-xl">
      <p className="text-sm text-aw-muted">
        {t(
          'Une équipe partage un quota de vérifications commun. Tu en es le responsable : tu invites des comptes ActuWorld, et toi et les admins voyez les rapports de toute l’équipe.',
          'A team shares a common check quota. You are its owner: you invite ActuWorld accounts, and you and the admins see the reports of the whole team.',
        )}
      </p>
      <div>
        <label htmlFor="pro-org-name" className="body-semi block mb-2">{t('Nom de l’équipe', 'Team name')}</label>
        <input id="pro-org-name" className="field" maxLength={120} value={name} onChange={(e) => setName(e.target.value)}
          placeholder={t('Ex. : Rédaction Ouest', 'E.g. West newsroom')} />
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button type="button" className="btn-primary btn-sm" disabled={!name.trim() || busy} onClick={create}>
        {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Users className="w-4 h-4" aria-hidden="true" />}
        {t('Créer l’équipe', 'Create the team')}
      </button>
    </div>
  );
}

function Invite({ t, lang, myRole, onInvited }: { t: Translate; lang: Lang; myRole: OrgRole; onInvited: () => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OrgRole>('member');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(InviteResult & { email: string }) | null>(null);
  const [copied, setCopied] = useState(false);
  const roles = invitableRoles(myRole);

  const invite = async () => {
    if (!isEmail(email) || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await proApi.org.invite(email.trim().toLowerCase(), role);
      setResult({ ...r, email: email.trim() });
      setEmail('');
      onInvited();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.join_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* le lien reste sélectionnable à la main */ }
  };

  return (
    <section className="card p-6 space-y-3 text-sm" aria-labelledby="pro-invite">
      <h2 id="pro-invite" className="body-semi text-base">{t('Inviter quelqu’un', 'Invite someone')}</h2>
      <p className="text-aw-muted">
        {t(
          'La personne doit déjà avoir un compte ActuWorld (dans l’app ou sur cette page). Elle rejoint l’équipe à sa prochaine connexion à ASV Pro, ou par le lien d’invitation.',
          'The person must already have an ActuWorld account (in the app or on this page). They join the team the next time they sign in to ASV Pro, or through the invitation link.',
        )}
      </p>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[14rem]">
          <label htmlFor="pro-invite-email" className="block mb-1">{t('Adresse e-mail', 'Email address')}</label>
          <input id="pro-invite-email" className="field" type="email" inputMode="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="prenom@redaction.fr" />
        </div>
        {roles.length > 1 && (
          <div>
            <label htmlFor="pro-invite-role" className="block mb-1">{t('Rôle', 'Role')}</label>
            <select id="pro-invite-role" className="field py-2 w-auto" value={role} onChange={(e) => setRole(e.target.value as OrgRole)}>
              {roles.map((r) => <option key={r} value={r}>{roleWords(r, lang)}</option>)}
            </select>
          </div>
        )}
        <button type="button" className="btn-outline btn-sm" disabled={!isEmail(email) || busy} onClick={invite}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <UserPlus className="w-4 h-4" aria-hidden="true" />}
          {t('Inviter', 'Invite')}
        </button>
      </div>
      {error && <p className="text-red-600" role="alert">{error}</p>}
      {result && (
        <div className="space-y-2" role="status">
          <p>
            {result.mailed
              ? t(`Invitation envoyée à ${result.email}.`, `Invitation sent to ${result.email}.`)
              : t(`Invitation enregistrée pour ${result.email}, mais le mail n’est pas parti : envoie-lui ce lien.`,
                `Invitation saved for ${result.email}, but the email was not sent: send them this link.`)}
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <input readOnly value={result.join_url} className="field py-2 text-sm flex-1 min-w-0" aria-label={t('Lien d’invitation', 'Invitation link')}
              onFocus={(e) => e.target.select()} />
            <button type="button" className="btn-outline btn-sm" onClick={copy}>
              {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              {copied ? t('Copié', 'Copied') : t('Copier', 'Copy')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function MemberRow({ member, me, myRole, lang, t, onChange }: {
  member: OrgMember; me: string; myRole: OrgRole; lang: Lang; t: Translate; onChange: (refreshAccess?: boolean) => void;
}) {
  const [confirm, setConfirm] = useState<null | 'remove' | 'transfer'>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = memberName(member, lang);

  const run = async (fn: () => Promise<unknown>, refreshAccess = false) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setConfirm(null);
      onChange(refreshAccess);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="border-t border-aw pt-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="body-semi truncate">
            {name}{member.user_id === me && <span className="text-aw-muted font-normal"> {t('(toi)', '(you)')}</span>}
          </p>
          <p className="text-xs text-aw-muted">
            {roleWords(member.role, lang)}
            {!member.joined_at && <> · {t('Invitation en attente', 'Invitation pending')}</>}
            {member.invited_email && member.invited_email !== name && <> · {member.invited_email}</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canChangeRole(myRole, me, member) && (
            <select className="field py-1.5 w-auto text-sm" aria-label={t(`Rôle de ${name}`, `Role of ${name}`)} value={member.role} disabled={busy}
              onChange={(e) => run(() => proApi.org.setRole(member.user_id, e.target.value as OrgRole))}>
              <option value="member">{roleWords('member', lang)}</option>
              <option value="admin">{roleWords('admin', lang)}</option>
            </select>
          )}
          {canTransfer(myRole, me, member) && !confirm && (
            <button type="button" className="btn-outline btn-sm" onClick={() => setConfirm('transfer')}>{t('Transmettre la responsabilité', 'Hand over ownership')}</button>
          )}
          {canRemove(myRole, me, member) && !confirm && (
            <button type="button" className="btn-outline btn-sm" onClick={() => setConfirm('remove')}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />{member.joined_at ? t('Retirer', 'Remove') : t('Annuler l’invitation', 'Cancel invitation')}
            </button>
          )}
        </div>
      </div>
      {confirm === 'remove' && (
        <div className="mt-2 space-y-2">
          <p>
            {member.joined_at
              ? t(`${name} quitte l’équipe et ne voit plus ses rapports d’équipe, qui restent à l’équipe.`,
                `${name} leaves the team and no longer sees their team reports, which stay with the team.`)
              : t('L’invitation est retirée, le siège se libère.', 'The invitation is withdrawn, the seat is freed.')}
          </p>
          <span className="inline-flex flex-wrap gap-2">
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => run(() => proApi.org.remove(member.user_id))}>
              {member.joined_at ? t('Retirer de l’équipe', 'Remove from the team') : t('Annuler l’invitation', 'Cancel invitation')}
            </button>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setConfirm(null)}>{t('Garder', 'Keep')}</button>
          </span>
        </div>
      )}
      {confirm === 'transfer' && (
        <div className="mt-2 space-y-2">
          <p>
            {t(`${name} devient responsable de l’équipe ; tu deviens admin.`, `${name} becomes the team owner; you become an admin.`)}
          </p>
          <span className="inline-flex flex-wrap gap-2">
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => run(() => proApi.org.setRole(member.user_id, 'owner'), true)}>
              {t('Transmettre', 'Hand over')}
            </button>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setConfirm(null)}>{t('Annuler', 'Cancel')}</button>
          </span>
        </div>
      )}
      {error && <p className="text-red-600 mt-1" role="alert">{error}</p>}
    </li>
  );
}

function Leave({ t, myRole, memberCount, onLeft }: { t: Translate; myRole: OrgRole; memberCount: number; onLeft: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mode = leaveMode(myRole, memberCount);
  if (mode === 'transfer_first') {
    return (
      <p className="text-sm text-aw-muted">
        {t('Tu es responsable de l’équipe : pour la quitter, transmets d’abord ce rôle à un membre.',
          'You are the team owner: to leave it, first hand over this role to a member.')}
      </p>
    );
  }
  const leave = async () => {
    setBusy(true);
    setError(null);
    try {
      await proApi.org.leave();
      onLeft();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="text-sm space-y-2">
      {confirm ? (
        <>
          <p>
            {mode === 'dissolve'
              ? t('Tu es seul dans l’équipe : la quitter la dissout. Tes rapports d’équipe redeviennent les tiens.',
                'You are alone in the team: leaving dissolves it. Your team reports become yours again.')
              : t('Tes rapports faits pour l’équipe restent à l’équipe : tu ne les verras plus. Tu repars de ton propre quota.',
                'Your reports made for the team stay with the team: you will no longer see them. You go back to your own quota.')}
          </p>
          <span className="inline-flex flex-wrap gap-2">
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={leave}>
              {mode === 'dissolve' ? t('Dissoudre l’équipe', 'Dissolve the team') : t('Quitter pour de bon', 'Leave for good')}
            </button>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => setConfirm(false)}>{t('Annuler', 'Cancel')}</button>
          </span>
        </>
      ) : (
        <button type="button" className="btn-outline btn-sm" onClick={() => setConfirm(true)}>
          <LogOut className="w-4 h-4" aria-hidden="true" />{t('Quitter l’équipe', 'Leave the team')}
        </button>
      )}
      {error && <p className="text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function OrgView({ org, role, members, me, lang, t, reload }: {
  org: OrgDetail; role: OrgRole; members: OrgMember[]; me: string; lang: Lang; t: Translate; reload: (refreshAccess?: boolean) => void;
}) {
  const used = Math.min(org.used_this_month, org.quota);
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="card p-6 space-y-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          <dt className="text-aw-muted">{t('Équipe', 'Team')}</dt>
          <dd className="font-semibold">{org.name}</dd>
          <dt className="text-aw-muted">{t('Ton rôle', 'Your role')}</dt>
          <dd className="font-semibold">{roleWords(role, lang)}</dd>
          <dt className="text-aw-muted">{t('Ce mois-ci', 'This month')}</dt>
          <dd className="font-semibold tabular">
            {t(`${used} vérification(s) sur ${org.quota}, pour toute l’équipe`, `${used} check(s) out of ${org.quota}, for the whole team`)}
          </dd>
          <dt className="text-aw-muted">{t('Sièges', 'Seats')}</dt>
          <dd className="font-semibold tabular">{seatsWords(members.length, org.seats, lang)}</dd>
        </dl>
        <p className="text-sm text-aw-muted">
          {t('Plus de sièges ou de vérifications ?', 'More seats or checks?')}{' '}
          <a href={CONTACT} className="link">{t('Écris-nous', 'Write to us')}</a>
        </p>
      </div>
      {isManager(role) && members.length < org.seats && (
        <Invite t={t} lang={lang} myRole={role} onInvited={() => reload()} />
      )}
      {isManager(role) && members.length >= org.seats && (
        <p className="text-sm text-aw-muted">
          {t(`Les ${org.seats} sièges sont pris : retire un membre ou écris-nous pour en ajouter.`, `All ${org.seats} seats are taken: remove a member or write to us to add some.`)}
        </p>
      )}
      <section className="card p-6 space-y-3" aria-labelledby="pro-members">
        <h2 id="pro-members" className="body-semi text-base">{t('Membres', 'Members')}</h2>
        <ul className="space-y-3">
          {members.map((m) => <MemberRow key={m.user_id} member={m} me={me} myRole={role} lang={lang} t={t} onChange={reload} />)}
        </ul>
      </section>
      <Leave t={t} myRole={role} memberCount={members.length} onLeft={() => reload(true)} />
    </div>
  );
}

function Team({ access, refreshAccess }: { access: ProAccess; refreshAccess: () => void }) {
  const { isEnglish } = useLanguage();
  const lang: Lang = isEnglish ? 'en' : 'fr';
  const t: Translate = (fr, en) => (isEnglish ? en : fr);
  const { session } = useStudioSession();
  const me = session?.user?.id ?? '';
  const [params, setParams] = useSearchParams();
  const joinId = params.get('rejoindre');
  const [state, setState] = useState<MyOrg | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = teamsOpen(access);

  const load = useCallback(() => {
    proApi.org.get().then(setState).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => { if (open) load(); }, [open, load]);

  // Formule, quota et onglets changent avec l'équipe : on relit aussi les droits.
  const reload = (withAccess = false) => (withAccess ? refreshAccess() : load());

  const join = async (orgId: string) => {
    setBusy(true);
    setError(null);
    try {
      await proApi.org.join(orgId);
      setParams({}, { replace: true });
      refreshAccess();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const decline = async () => {
    setBusy(true);
    try {
      await proApi.org.leave();
      setParams({}, { replace: true });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const title = <h1 className="text-2xl sm:text-3xl">{t('Équipe', 'Team')}</h1>;

  if (!open) {
    return (
      <div className="space-y-6">
        {title}
        <div className="card p-8 text-center text-aw-muted max-w-xl">{t('Les comptes d’équipe ne sont pas encore ouverts.', 'Team accounts are not open yet.')}</div>
      </div>
    );
  }
  if (error && !state) return <div className="space-y-6">{title}<p className="text-sm text-red-600" role="alert">{error}</p></div>;
  if (!state) {
    return (
      <div className="flex justify-center py-16 text-aw-muted" role="status">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {title}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      {state.org === null && joinId && (
        <p className="card p-5 text-sm text-aw-muted max-w-xl">
          {t('Aucune invitation en attente pour ce compte. Vérifie que tu es connecté avec l’adresse qui a reçu l’invitation.',
            'No pending invitation for this account. Check that you are signed in with the address that received the invitation.')}
        </p>
      )}
      {state.org === null && (canCreateOrg(access) ? (
        <CreateOrg t={t} onCreated={refreshAccess} />
      ) : (
        <div className="card p-8 text-center max-w-xl">
          <Users className="w-6 h-6 mx-auto text-aw-muted" aria-hidden="true" />
          <p className="body-semi mt-4">{t('Les comptes d’équipe font partie de la formule Rédaction.', 'Team accounts come with the Newsroom plan.')}</p>
          <p className="text-sm text-aw-muted mt-2">
            {t('Quota commun, rapports visibles par les responsables. Pour rejoindre une équipe existante, demande à son responsable de t’inviter.',
              'Shared quota, reports visible to managers. To join an existing team, ask its owner to invite you.')}
          </p>
          <a href={CONTACT} className="btn-primary mt-6 inline-flex">{t('Nous écrire', 'Write to us')}</a>
        </div>
      ))}
      {state.org && state.pending && (
        <div className="card p-6 space-y-3 max-w-xl text-sm">
          <p className="body-semi">{t(`Tu es invité dans l’équipe « ${state.org.name} ».`, `You are invited to the team “${state.org.name}”.`)}</p>
          <p className="text-aw-muted">
            {t('En la rejoignant, tes vérifications comptent dans le quota de l’équipe, et son responsable et ses admins voient les rapports que tu fais pour elle.',
              'By joining, your checks count towards the team quota, and its owner and admins see the reports you make for it.')}
          </p>
          <span className="inline-flex flex-wrap gap-2">
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => join(state.org.id)}>{t('Rejoindre l’équipe', 'Join the team')}</button>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={decline}>{t('Refuser', 'Decline')}</button>
          </span>
        </div>
      )}
      {state.org && !state.pending && (
        <OrgView org={state.org} role={state.role} members={state.members} me={me} lang={lang} t={t} reload={reload} />
      )}
    </div>
  );
}

export default function ProTeamPage() {
  const { isEnglish } = useLanguage();
  return (
    <ProShell title={isEnglish ? 'Team' : 'Équipe'} path="/pro/equipe">
      {(access, refresh) => <Team access={access} refreshAccess={refresh} />}
    </ProShell>
  );
}
