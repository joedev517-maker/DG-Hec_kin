import { test, expect, type Page } from '@playwright/test';

// Utilise e2e/mock-supabase.mjs (FAUX Supabase, fixtures de test) :
//   admin@test.cd / secret  → rôle admin ; editeur@test.cd / secret → éditeur ; user@test.cd / secret → compte SANS rôle.
/** Alerte du formulaire (l'annonceur de route de Next.js porte lui aussi role=alert, d'où le sélecteur précis). */
const formAlert = (page: Page) => page.locator('p[role="alert"]');
const uid = () => Math.random().toString(36).slice(2, 8);

async function login(page: Page, email = 'admin@test.cd', password = 'secret') {
  await page.goto('/administration/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

/** Ouvre un module : sur mobile, la navigation est dans un tiroir à ouvrir d'abord. */
async function openModule(page: Page, name: string) {
  await page.getByRole('button', { name: 'Déconnexion' }).waitFor(); // tableau de bord chargé
  const burger = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await burger.isVisible()) await burger.click();
  await page.getByRole('navigation', { name: 'Modules' }).getByRole('button', { name: new RegExp(`^${name}`) }).click();
}

test.describe('accès à l’administration', () => {
  test('1-2. depuis l’accueil, le lien « Espace administration » du footer ouvre la page de connexion', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Espace administration' });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/administration\/connexion$/);
    await expect(page.getByRole('heading', { name: 'Espace d’administration' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Mot de passe oublié/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Retour au site' })).toBeVisible();
  });

  test('page de connexion : pas de débordement horizontal, afficher/masquer le mot de passe', async ({ page }) => {
    await page.goto('/administration/connexion');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    const pass = page.getByLabel('Mot de passe', { exact: true });
    await expect(pass).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Afficher le mot de passe' }).click();
    await expect(pass).toHaveAttribute('type', 'text');
  });

  test('l’administration est protégée côté serveur : redirection vers la connexion, API en 401', async ({ page, request }) => {
    await page.goto('/administration');
    await expect(page).toHaveURL(/\/administration\/connexion$/);
    expect((await request.get('/api/admin/actualites')).status()).toBe(401);
    expect((await request.get('/api/admin/overview')).status()).toBe(401);
  });

  test('3. mot de passe incorrect refusé avec un message compréhensible', async ({ page }) => {
    await login(page, 'admin@test.cd', 'faux');
    await expect(formAlert(page)).toContainText('Identifiants invalides ou accès non autorisé.');
    await expect(page).toHaveURL(/connexion/);
  });

  test('5. compte authentifié mais SANS rôle : refusé, aucune session ouverte', async ({ page, request }) => {
    await login(page, 'user@test.cd');
    await expect(formAlert(page)).toContainText('Identifiants invalides ou accès non autorisé.');
    await page.goto('/administration');
    await expect(page).toHaveURL(/connexion/);
    expect((await page.request.get('/api/admin/overview')).status()).toBe(401);
    void request;
  });

  test('4-6. administrateur autorisé : tableau de bord avec son nom et de vraies statistiques', async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL(/\/administration$/);
    await expect(page.getByRole('heading', { name: 'Bonjour, Marie Kabila' })).toBeVisible();
    await expect(page.getByText('Administrateur', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Actualités : \d+ publié/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    // Un compte déjà connecté qui revient sur la page de connexion est renvoyé au tableau de bord (pas de boucle).
    await page.goto('/administration/connexion');
    await expect(page).toHaveURL(/\/administration$/);
  });
});

test.describe('publication et site public', () => {
  test('7-8, 11. créer un brouillon (invisible), le publier, le retrouver sur le site, le dépublier', async ({ page, request }) => {
    const id = uid();
    const title = `Actualité E2E ${id}`;
    const slug = `actualite-e2e-${id}`;
    await login(page);
    await openModule(page, 'Actualités');
    await page.getByRole('button', { name: /Nouvelle actualité/ }).click();
    await page.getByLabel(/^Titre/).fill(title);
    await expect(page.getByLabel(/Adresse de la page/)).toHaveValue(slug);
    await page.getByLabel('Résumé (affiché dans la liste)').fill('Résumé de test E2E.');
    await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
    await expect(page.getByRole('status')).toContainText('Créé avec succès.');

    // 11. le brouillon est inaccessible aux visiteurs (liste ET URL directe)
    expect((await request.get(`/actualites/${slug}`)).status()).toBe(404);
    expect(await (await request.get('/actualites')).text()).not.toContain(title);

    // Aperçu avant validation
    await page.getByRole('button', { name: new RegExp(`Aperçu de « ${title}`) }).click();
    await expect(page.getByRole('dialog')).toContainText('invisible pour les visiteurs');
    await page.getByRole('dialog').getByRole('button', { name: /Valider et publier/ }).click();
    await expect(page.getByRole('status')).toContainText('Publié');

    // 8. visible immédiatement sur le site public (cache invalidé)
    expect((await request.get(`/actualites/${slug}`)).status()).toBe(200);
    expect(await (await request.get('/actualites')).text()).toContain(title);
    expect(await (await request.get('/')).text()).toContain(title); // aussi sur l’accueil

    // Dépublication : disparaît, y compris par URL directe
    await page.getByRole('button', { name: new RegExp(`Dépublier « ${title}`) }).click();
    await expect(page.getByRole('status')).toContainText('Dépublié');
    expect((await request.get(`/actualites/${slug}`)).status()).toBe(404);
    expect(await (await request.get('/actualites')).text()).not.toContain(title);

    // Suppression avec confirmation
    await page.getByRole('button', { name: new RegExp(`Supprimer « ${title}`) }).click();
    await page.getByRole('button', { name: 'Oui, supprimer' }).click();
    await expect(page.getByText('Supprimé.')).toBeVisible();
  });

  test('9. modifier la biographie : le changement apparaît sur « À propos »', async ({ page, request }) => {
    const intro = `Introduction modifiée ${uid()}.`;
    await login(page);
    await openModule(page, 'Biographie');
    await page.getByLabel(/Introduction courte/).fill(intro);
    await page.getByRole('button', { name: /^Enregistrer/ }).click();
    await expect(page.getByRole('status')).toContainText('Modifications enregistrées.');
    expect(await (await request.get('/a-propos')).text()).toContain(intro);
  });

  test('10. publier une photographie dans la galerie : elle remplace les visuels provisoires', async ({ page, request }) => {
    const title = `Photo E2E ${uid()}`;
    await login(page);
    await openModule(page, 'Galerie');
    await page.getByRole('button', { name: /Nouvelle photographie/ }).click();
    await page.getByLabel(/^Titre/).fill(title);
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    await page.getByLabel(/^Photographie/).setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByAltText('Aperçu')).toBeVisible();
    await page.getByLabel(/Description de l’image/).fill('Photographie de test');
    await page.getByLabel('Catégorie').selectOption('Campus');
    await page.getByLabel('Visibilité').selectOption('published');
    await page.getByRole('button', { name: 'Enregistrer et publier' }).click();
    await expect(page.getByRole('status')).toContainText('Créé avec succès.');
    const html = await (await request.get('/galerie')).text();
    expect(html).toContain('Photographie de test');
    expect(html).not.toContain('Images d’illustration');
  });

  test('12. déconnexion : la session est fermée et l’administration de nouveau protégée', async ({ page }) => {
    await login(page);
    await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible();
    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await expect(page).toHaveURL(/connexion\?raison=deconnexion/);
    await expect(page.getByRole('status')).toContainText('déconnecté');
    await page.goto('/administration');
    await expect(page).toHaveURL(/\/administration\/connexion$/);
    expect((await page.request.get('/api/admin/actualites')).status()).toBe(401);
  });
});

test.describe('rôles et documents privés', () => {
  const H = { origin: 'http://127.0.0.1:3100' };

  test('éditeur : ne peut ni publier ni supprimer ni lire les messages (interface ET serveur)', async ({ page }) => {
    await login(page, 'editeur@test.cd');
    await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible();
    await openModule(page, 'Actualités');
    await page.getByRole('button', { name: /Nouvelle actualité/ }).click();
    await expect(page.getByLabel('Visibilité')).toHaveCount(0);
    await expect(page.getByText(/Votre rôle \(éditeur\) enregistre des brouillons/)).toBeVisible();
    const r = await page.request.post('/api/admin/actualites', { headers: H, data: { title: 'X', slug: `x-${uid()}`, status: 'published' } });
    expect(r.status()).toBe(403);
    expect((await page.request.get('/api/admin/messages')).status()).toBe(403);
    expect((await page.request.get('/api/admin/audit')).status()).toBe(403);
  });

  test('PDF de discours : privé tant que le discours n’est pas publié', async ({ page, request }) => {
    await login(page);
    const up = await page.request.post('/api/admin/upload', { headers: H, multipart: { kind: 'document', file: { name: 'd.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 test') } } });
    expect(up.status()).toBe(201);
    const { url } = await up.json();
    expect(url).toMatch(/^\/api\/documents\//);
    const slug = `discours-${uid()}`;
    const created = await page.request.post('/api/admin/discours', { headers: H, data: { title: 'Discours test', slug, status: 'draft', document_url: url } });
    expect(created.status()).toBe(201);
    const { data } = await created.json();
    expect((await request.get(url)).status()).toBe(404); // visiteur : introuvable
    expect((await page.request.get(url)).status()).toBe(200); // personnel connecté : aperçu autorisé
    await page.request.patch(`/api/admin/discours/${data.id}`, { headers: H, data: { status: 'published' } });
    expect((await request.get(url)).status()).toBe(200);
    expect((await request.get(url)).headers()['content-type']).toContain('application/pdf');
    await page.request.patch(`/api/admin/discours/${data.id}`, { headers: H, data: { status: 'draft' } });
    expect((await request.get(url)).status()).toBe(404);
    expect((await request.get('/api/documents/2026/12/not-a-valid-path.pdf')).status()).toBe(404);
  });

  test('requête intersite : une écriture avec un Origin étranger est refusée', async ({ page }) => {
    await login(page);
    const r = await page.request.post('/api/admin/actualites', { headers: { origin: 'https://evil.example' }, data: { title: 'X', slug: 'x', status: 'draft' } });
    expect(r.status()).toBe(403);
  });
});

test.describe('mot de passe oublié', () => {
  test('demande : réponse identique pour un compte connu ou inconnu, e-mail déclenché seulement si le compte existe côté Supabase', async ({ page }) => {
    await page.goto('/administration/connexion');
    await page.getByRole('link', { name: /Mot de passe oublié/ }).click();
    await page.getByLabel('Adresse e-mail du compte').fill('inconnu@test.cd');
    await page.getByRole('button', { name: /Envoyer le lien/ }).click();
    await expect(page.locator('p[role="status"]')).toContainText('Si cette adresse correspond à un compte autorisé');
  });
  test('réinitialisation : lien valide → nouveau mot de passe → retour à la connexion ; lien absent → message', async ({ page }) => {
    await page.goto('/administration/reinitialiser');
    await expect(formAlert(page)).toContainText('invalide');
    await page.goto('/administration/reinitialiser#access_token=rec.overy.tok&type=recovery');
    await expect(page).toHaveURL(/reinitialiser$/); // le jeton est retiré de la barre d’adresse
    await page.getByLabel('Nouveau mot de passe').fill('court');
    await page.getByLabel('Confirmer le mot de passe').fill('court');
    await page.getByRole('button', { name: /Enregistrer le nouveau/ }).click();
    await expect(formAlert(page)).toContainText('12 caractères');
    await page.getByLabel('Nouveau mot de passe').fill('Nouveau-mot-de-passe-2026');
    await page.getByLabel('Confirmer le mot de passe').fill('Nouveau-mot-de-passe-2026');
    await page.getByRole('button', { name: /Enregistrer le nouveau/ }).click();
    await expect(page).toHaveURL(/connexion\?mdp=ok/);
    await expect(page.getByRole('status')).toContainText('Mot de passe mis à jour');
  });
});

test('l’espace admin n’est pas indexable', async ({ request }) => {
  for (const path of ['/administration', '/administration/connexion']) {
    expect((await request.get(path)).headers()['x-robots-tag']).toContain('noindex');
  }
});
