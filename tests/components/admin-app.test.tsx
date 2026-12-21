import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminApp } from '@/components/admin/admin-app';
import { LoginForm } from '@/components/admin/login-form';
import type { SessionInfo } from '@/lib/admin-server';
import { permissionsOf, type AdminRole } from '@/lib/permissions';

const push = vi.fn(); const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: push, refresh }) }));
const session = (role: AdminRole = 'admin'): SessionInfo => ({ name: 'Marie Kabila', email: 'admin@dghec.cd', role, permissions: permissionsOf(role) });

type Call = { method: string; url: string; body?: unknown };
const calls: Call[] = [];
let routes: (c: Call) => { status: number; json: unknown } | undefined = () => undefined;

const res = (status: number, json: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => json });

beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const isForm = init?.body instanceof FormData;
    const call: Call = { method: init?.method ?? 'GET', url, body: isForm ? '[formdata]' : init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(call);
    const r = routes(call) ?? { status: 404, json: {} };
    return res(r.status, r.json);
  }));
});
afterEach(() => vi.unstubAllGlobals());

const loggedIn = (extra: typeof routes = () => undefined): typeof routes => (c) =>
  c.url === '/api/admin/overview' ? { status: 200, json: { data: { counts: { actualites: { published: 3, draft: 2, archived: 0 } }, pendingReview: [{ resource: 'actualites', label: 'actualité', id: 'r1', title: 'Brouillon à relire', updated_at: '2026-12-01T10:00:00Z' }], unread: 4, activity: [] } } } : extra(c);

describe('connexion (formulaire)', () => {
  it('message générique en cas d’échec, champ conservé, bouton afficher/masquer', async () => {
    routes = () => ({ status: 401, json: { error: 'Identifiants invalides ou accès non autorisé.' } });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText('Adresse e-mail'), 'a@b.cd');
    await user.type(screen.getByLabelText('Mot de passe'), 'mauvais');
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }));
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides ou accès non autorisé.');
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('mauvais');
    expect(push).not.toHaveBeenCalled();
  });
  it('connexion réussie : redirection vers le tableau de bord', async () => {
    routes = () => ({ status: 200, json: { authenticated: true } });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText('Adresse e-mail'), 'admin@dghec.cd');
    await user.type(screen.getByLabelText('Mot de passe'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/administration'));
  });
  it('propose le parcours « mot de passe oublié »', () => {
    render(<LoginForm />);
    expect(screen.getByRole('link', { name: /Mot de passe oublié/ })).toHaveAttribute('href', '/administration/mot-de-passe-oublie');
  });
  it('affiche le message de session expirée', () => {
    render(<LoginForm notice="Votre session a expiré. Veuillez vous reconnecter." />);
    expect(screen.getByRole('status')).toHaveTextContent('Votre session a expiré');
  });
});

describe('tableau de bord', () => {
  it('affiche le nom, le rôle et de vraies statistiques', async () => {
    routes = loggedIn();
    render(<AdminApp session={session('admin')} />);
    expect(await screen.findByText('Bonjour, Marie Kabila')).toBeInTheDocument();
    expect(await screen.findByText('Brouillon à relire')).toBeInTheDocument();
    expect(screen.getByTestId('user-name')).toHaveTextContent('Marie Kabila');
    expect(screen.getByRole('button', { name: /Actualités : 3 publié/ })).toBeInTheDocument();
  });
  it('la navigation affiche les modules autorisés selon le rôle', () => {
    routes = loggedIn();
    const { unmount } = render(<AdminApp session={session('editor')} />);
    const nav = screen.getAllByRole('navigation', { name: 'Modules' })[0]!;
    expect(within(nav).getByRole('button', { name: /Actualités/ })).toBeInTheDocument();
    expect(within(nav).queryByRole('button', { name: /Messages/ })).toBeNull();
    expect(within(nav).queryByRole('button', { name: /Journal/ })).toBeNull();
    expect(within(nav).queryByRole('button', { name: /Équipe/ })).toBeNull();
    expect(within(nav).queryByRole('button', { name: /Biographie/ })).toBeNull();
    unmount();
    render(<AdminApp session={session('super_admin')} />);
    const nav2 = screen.getAllByRole('navigation', { name: 'Modules' })[0]!;
    for (const l of ['Messages', 'Actualités', 'Agenda', 'Discours', 'Réalisations', 'Galerie', 'Parcours', 'Publications', 'Biographie', 'Journal', 'Équipe']) {
      expect(within(nav2).getByRole('button', { name: new RegExp(l) })).toBeInTheDocument();
    }
  });
  it('déconnexion : appelle DELETE /api/admin/session puis retourne à la connexion', async () => {
    routes = loggedIn((c) => (c.method === 'DELETE' ? { status: 200, json: { ok: true } } : { status: 200, json: { data: [] } }));
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true });
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/admin/session')).toBe(true));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/administration/connexion?raison=deconnexion'));
  });
  it('session expirée pendant l’usage : retour à la connexion', async () => {
    routes = loggedIn((c) => (c.url === '/api/admin/actualites' ? { status: 401, json: { error: 'Connexion requise.' } } : { status: 200, json: { data: [] } }));
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true });
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click(screen.getAllByRole('button', { name: 'Actualités' })[0]!);
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/administration/connexion?raison=expiree'));
  });
});

describe('modules de contenu', () => {
  const row = { id: 'r1', title: 'Cérémonie de rentrée', slug: 'ceremonie', status: 'draft', published_at: null };
  it('liste les éléments avec leur statut', async () => {
    routes = loggedIn((c) => (c.url === '/api/admin/actualites' ? { status: 200, json: { data: [row] } } : { status: 200, json: { data: [] } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    expect(await screen.findByText('Cérémonie de rentrée')).toBeInTheDocument();
    expect(screen.getByText('Brouillon')).toBeInTheDocument();
  });
  it('création : slug généré depuis le titre, envoi en JSON, confirmation', async () => {
    routes = loggedIn((c) => (c.method === 'POST' ? { status: 201, json: { data: { id: 'n1' } } } : { status: 200, json: { data: [] } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Nouvelle actualité/ }));
    await user.type(screen.getByLabelText(/^Titre/), 'Rentrée académique 2026');
    expect(screen.getByLabelText(/Adresse de la page/)).toHaveValue('rentree-academique-2026');
    await user.selectOptions(screen.getByLabelText('Visibilité'), 'published');
    await user.click(screen.getByRole('button', { name: 'Enregistrer et publier' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url === '/api/admin/actualites')).toBe(true));
    const post = calls.find((c) => c.method === 'POST')!;
    expect(post.body).toMatchObject({ title: 'Rentrée académique 2026', slug: 'rentree-academique-2026', status: 'published' });
    expect(await screen.findByRole('status')).toHaveTextContent('Créé avec succès.');
  });
  it('erreurs de validation du serveur affichées sous les champs', async () => {
    routes = loggedIn((c) => (c.method === 'POST' ? { status: 409, json: { error: 'Cette adresse (slug) existe déjà. Choisissez-en une autre.', fields: { slug: 'Déjà utilisée.' } } } : { status: 200, json: { data: [] } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Nouvelle actualité/ }));
    await user.type(screen.getByLabelText(/^Titre/), 'Doublon');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }));
    expect(await screen.findByText('Déjà utilisée.')).toBeInTheDocument();
    expect(screen.getAllByRole('alert').some((a) => a.textContent?.includes('existe déjà'))).toBe(true);
  });
  it('téléversement d’image : aperçu puis URL transmise à l’enregistrement', async () => {
    routes = loggedIn((c) => {
      if (c.url === '/api/admin/upload') return { status: 201, json: { url: 'https://x.supabase.co/storage/v1/object/public/content/2026/12/a.png' } };
      if (c.method === 'POST') return { status: 201, json: { data: {} } };
      return { status: 200, json: { data: [] } };
    });
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Nouvelle actualité/ }));
    await user.type(screen.getByLabelText(/^Titre/), 'Avec image');
    await user.upload(screen.getByLabelText(/^Image$/), new File([new Uint8Array([1, 2, 3])], 'photo.png', { type: 'image/png' }));
    expect(await screen.findByAltText('Aperçu')).toHaveAttribute('src', expect.stringContaining('/content/2026/12/a.png'));
    await user.type(screen.getByLabelText(/Description de l’image/), 'Vue du campus');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.url === '/api/admin/actualites')).toBeTruthy());
    expect(calls.find((c) => c.method === 'POST' && c.url === '/api/admin/actualites')!.body).toMatchObject({ image_url: expect.stringContaining('a.png'), image_alt: 'Vue du campus' });
  });
  it('suppression : demande de confirmation avant d’appeler le serveur', async () => {
    routes = loggedIn((c) => (c.method === 'DELETE' ? { status: 200, json: { ok: true } } : c.url === '/api/admin/actualites' ? { status: 200, json: { data: [row] } } : { status: 200, json: { data: [] } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Supprimer « Cérémonie/ }));
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Oui, supprimer' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/admin/actualites/r1')).toBe(true));
  });
  it('la biographie s’ouvre directement en édition (profil unique, sans suppression)', async () => {
    routes = loggedIn((c) => (c.url === '/api/admin/profil' ? { status: 200, json: { data: [{ id: 'p1', full_name: 'José Kaputa Lota', title: 'DG', institution: 'HEC', short_intro: 'x', bio_direction: 'x', bio_teaching: 'x', bio_politics: 'x' }] } } : { status: 200, json: { data: [] } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: 'Biographie' }))[0]!);
    expect(await screen.findByLabelText(/Nom complet/)).toHaveValue('José Kaputa Lota');
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();
  });
});

describe('messages', () => {
  const msgs = [
    { id: 'm1', name: 'Jean', email: 'j@e.cd', phone: null, subject: 'Demande urgente', body: 'Bonjour le contenu du message.', status: 'unread', created_at: '2026-12-01T10:00:00Z' },
    { id: 'm2', name: 'Marie', email: 'm@e.cd', phone: null, subject: 'Ancien', body: 'x'.repeat(30), status: 'read', created_at: '2026-11-01T10:00:00Z' },
  ];
  it('affiche d’abord les non lus, marque « lu » à l’ouverture et propose de répondre', async () => {
    routes = loggedIn((c) => (c.url === '/api/admin/messages' && c.method === 'GET' ? { status: 200, json: { data: msgs } } : { status: 200, json: { data: {} } }));
    const user = userEvent.setup();
    render(<AdminApp session={session()} />);
    await user.click((await screen.findAllByRole('button', { name: /Messages/ }))[0]!);
    expect(await screen.findByText('Demande urgente')).toBeInTheDocument();
    expect(screen.queryByText('Ancien')).toBeNull();
    await user.click(screen.getByText('Demande urgente'));
    expect(await screen.findByText('Bonjour le contenu du message.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Répondre par e-mail/ })).toHaveAttribute('href', expect.stringContaining('mailto:j@e.cd'));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH' && c.url === '/api/admin/messages/m1' && (c.body as { status: string }).status === 'read')).toBe(true));
  });
});

describe('rôles dans l’interface', () => {
  const draft = { id: 'r1', title: 'Brouillon A', slug: 'a', status: 'draft' };
  const pub = { id: 'r2', title: 'Publié B', slug: 'b', status: 'published' };
  const list = (c: Call) => (c.url === '/api/admin/actualites' ? { status: 200, json: { data: [draft, pub] } } : { status: 200, json: { data: [] } });
  it('validateur : Publier / Dépublier et Aperçu, sans Modifier, Supprimer ni création', async () => {
    routes = loggedIn(list);
    const user = userEvent.setup();
    render(<AdminApp session={session('validator')} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    expect(await screen.findByRole('button', { name: /Publier « Brouillon A »/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Dépublier « Publié B »/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Modifier/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Nouvelle actualité/ })).toBeNull();
  });
  it('validateur : publier envoie uniquement le statut', async () => {
    routes = loggedIn((c) => (c.method === 'PATCH' ? { status: 200, json: { data: {} } } : list(c)));
    const user = userEvent.setup();
    render(<AdminApp session={session('validator')} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Publier « Brouillon A »/ }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    expect(calls.find((c) => c.method === 'PATCH')!.body).toEqual({ status: 'published' });
    expect(await screen.findByRole('status')).toHaveTextContent('Publié');
  });
  it('éditeur : peut modifier un brouillon mais pas un contenu publié ; ni publier ni supprimer', async () => {
    routes = loggedIn(list);
    const user = userEvent.setup();
    render(<AdminApp session={session('editor')} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await screen.findByText('Brouillon A');
    expect(screen.getAllByRole('button', { name: /Modifier/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Publier|Dépublier/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();
  });
  it('aperçu d’un brouillon : bandeau « invisible pour les visiteurs » et bouton de validation', async () => {
    routes = loggedIn(list);
    const user = userEvent.setup();
    render(<AdminApp session={session('admin')} />);
    await user.click((await screen.findAllByRole('button', { name: 'Actualités' }))[0]!);
    await user.click(await screen.findByRole('button', { name: /Aperçu de « Brouillon A »/ }));
    const dlg = await screen.findByRole('dialog', { name: /Aperçu : Brouillon A/ });
    expect(dlg).toHaveTextContent('invisible pour les visiteurs');
    expect(within(dlg).getByRole('button', { name: /Valider et publier/ })).toBeInTheDocument();
  });
});

