'use client';

import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, ExternalLink, Images, LayoutDashboard, Loader2, LogOut, Mail, Menu, MessageSquareQuote, Mic, Newspaper, Route, ScrollText, Trophy, UserRound, Users, X, type LucideIcon } from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { RESOURCES } from '@/lib/admin-config';
import { can, ROLE_LABEL } from '@/lib/permissions';
import type { SessionInfo } from '@/lib/admin-server';
import { api } from './api';
import { ResourcePanel } from './resource-panel';
import { MessagesPanel } from './messages-panel';
import { OverviewPanel, type Intent } from './overview-panel';
import { AuditPanel } from './audit-panel';
import { TeamPanel } from './team-panel';

const ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard, profil: UserRound, parcours: Route, actualites: Newspaper, realisations: Trophy, agenda: CalendarDays,
  discours: Mic, publications: BookOpen, chapitres: ScrollText, citations: MessageSquareQuote, galerie: Images, messages: Mail, audit: ScrollText, team: Users,
};
type NavItem = { key: string; label: string };

/** Tableau de bord : barre latérale (tiroir sur mobile), en-tête avec l'utilisateur connecté, modules selon le rôle. */
export function AdminApp({ session }: { session: SessionInfo }) {
  const [tab, setTab] = useState('overview');
  const [intent, setIntent] = useState<Intent | undefined>();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const role = session.role;

  const lost = useCallback(() => { window.location.assign('/administration/connexion?raison=expiree'); }, []);

  const groups: { title: string; items: NavItem[] }[] = [
    { title: 'Pilotage', items: [{ key: 'overview', label: 'Vue d’ensemble' }] },
    {
      title: 'Contenus',
      items: RESOURCES.filter((r) => (r.singleton ? can(role, 'profile.edit') : can(role, 'content.read'))).map((r) => ({ key: r.key, label: r.label })),
    },
    ...(can(role, 'messages.manage') ? [{ title: 'Échanges', items: [{ key: 'messages', label: 'Messages' }] }] : []),
    ...(can(role, 'audit.read') || can(role, 'team.manage')
      ? [{ title: 'Administration', items: [
          ...(can(role, 'audit.read') ? [{ key: 'audit', label: 'Journal des actions' }] : []),
          ...(can(role, 'team.manage') ? [{ key: 'team', label: 'Équipe et rôles' }] : []),
        ] }]
      : []),
  ];

  function go(key: string, i?: Intent) { setTab(key); setIntent(i); setOpen(false); window.scrollTo({ top: 0 }); }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function logout() {
    setLeaving(true);
    await api('DELETE', '/api/admin/session');
    window.location.assign('/administration/connexion?raison=deconnexion');
  }

  const current = RESOURCES.find((r) => r.key === tab);
  const title = tab === 'overview' ? 'Vue d’ensemble' : tab === 'messages' ? 'Messages' : tab === 'audit' ? 'Journal des actions' : tab === 'team' ? 'Équipe et rôles' : current?.label ?? '';

  const nav = (
    <nav aria-label="Modules" className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g.title} className="mb-5">
          <p className="px-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gold/80">{g.title}</p>
          <ul className="mt-2 space-y-1">
            {g.items.map((t) => {
              const Icon = ICONS[t.key] ?? LayoutDashboard;
              const active = tab === t.key;
              return (
                <li key={t.key}>
                  <button type="button" onClick={() => go(t.key)} aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold transition-colors ${active ? 'bg-gold text-ink' : 'text-mist hover:bg-white/10'}`}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{t.label}</span>
                    {t.key === 'messages' && unread > 0 ? <span className="rounded-full bg-red-700 px-2 py-0.5 text-xs text-white">{unread}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
      <LogoMark className="h-11 w-11 shrink-0" />
      <div className="min-w-0">
        <p className="font-serif text-base font-bold leading-tight text-white">Administration</p>
        <p className="text-xs text-gold">José Kaputa Lota</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist text-ink lg:pl-64">
      {/* Barre latérale (ordinateur) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r-4 border-gold bg-navy lg:flex">{brand}{nav}</aside>

      {/* Tiroir (mobile) */}
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de l’administration">
          <button type="button" aria-label="Fermer le menu" className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r-4 border-gold bg-navy">
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="absolute right-2 top-3 p-2 text-mist hover:text-gold"><X className="h-5 w-5" aria-hidden /></button>
            {brand}{nav}
          </aside>
        </div>
      ) : null}

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-black/10 bg-navy px-4 py-3 text-mist lg:bg-white lg:text-ink">
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="p-2 hover:text-gold lg:hidden"><Menu className="h-6 w-6" aria-hidden /></button>
        <h1 className="min-w-0 flex-1 truncate font-serif text-lg font-bold lg:text-xl">{title}</h1>
        <div className="hidden min-w-0 text-right sm:block">
          <p className="truncate text-sm font-semibold" data-testid="user-name">{session.name}</p>
          <p className="truncate text-xs opacity-70">{ROLE_LABEL[role]}{session.email ? ` · ${session.email}` : ''}</p>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1 text-sm underline-offset-4 hover:underline md:inline-flex">Voir le site <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
        <button type="button" onClick={logout} disabled={leaving} aria-label="Déconnexion" className="inline-flex items-center gap-2 border border-current/30 px-3 py-2 text-sm font-semibold hover:bg-gold hover:text-ink disabled:opacity-60">
          {leaving ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />} <span className="hidden sm:inline">Déconnexion</span>
        </button>
      </header>

      <main id="contenu" className="mx-auto max-w-6xl px-4 py-8">
        {tab === 'overview' ? <OverviewPanel session={session} onNavigate={go} onSessionLost={lost} />
          : tab === 'messages' ? <MessagesPanel onSessionLost={lost} onUnread={setUnread} />
          : tab === 'audit' ? <AuditPanel onSessionLost={lost} />
          : tab === 'team' ? <TeamPanel selfEmail={session.email} onSessionLost={lost} />
          : current ? <ResourcePanel key={current.key} res={current} role={role} intent={intent} onSessionLost={lost} />
          : null}
      </main>
    </div>
  );
}
