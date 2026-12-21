# DGHEC V17 — Rapport de livraison

**Parcours de démonstration** : site public → pied de page « Espace administration » → connexion → publication → contenu visible sur le site → déconnexion. Ce parcours est automatisé et passe (voir « Tests »).

## 1. Adresses et accès

| Élément | Valeur |
|---|---|
| Page de connexion | **`/administration/connexion`** (ex. `https://votre-domaine/administration/connexion`) |
| Tableau de bord | `/administration` (renvoie à la connexion si non connecté) |
| Mot de passe oublié | `/administration/mot-de-passe-oublie` → lien e-mail → `/administration/reinitialiser` |
| Bouton d’accès | Pied de page de **toutes** les pages publiques, ligne du bas : « **Espace administration** » (discret, 44 px de haut, mobile et ordinateur) |

Constat V16 : l’administration existait déjà (`/administration`, API, RLS) mais **aucun lien ne y menait** et la connexion n’était qu’un formulaire intégré. Elle a été réparée et complétée, pas reconstruite.

## 2. Procédure sécurisée pour créer le premier administrateur

Aucun mot de passe n’est dans le code ni dans les migrations.

1. Appliquer les migrations (section 5).
2. Supabase → **Authentication → Sign In / Providers** : désactiver « Allow new users to sign up ».
3. Supabase → **Authentication → URL Configuration** : renseigner *Site URL* et ajouter `<site>/administration/reinitialiser` aux *Redirect URLs*.
4. Supabase → **Authentication → Users → Add user / Invite user** : saisir l’e-mail de la personne ; elle choisit son mot de passe via le lien reçu (ou vous en définissez un robuste, à changer ensuite).
5. Supabase → **SQL Editor** (une seule fois, par le propriétaire du projet) :
   ```sql
   insert into public.admins (user_id, role)
   select id, 'super_admin' from auth.users where email = 'adresse@du.proprietaire';
   ```
6. Se connecter sur `/administration/connexion`. Les personnes suivantes : les inviter dans Supabase, puis les ajouter depuis **Administration → Équipe et rôles** (super administrateur uniquement).

Un compte Supabase **sans ligne dans `admins`** est refusé à la connexion, par le serveur et par la base.

## 3. Rôles (appliqués dans l’interface, dans les API ET dans PostgreSQL)

| Action | Super admin | Admin | Éditeur | Validateur |
|---|:-:|:-:|:-:|:-:|
| Voir tous les contenus, brouillons compris | ✔ | ✔ | ✔ | ✔ |
| Créer / modifier | ✔ | ✔ | brouillons seulement | ✘ |
| Publier, dépublier, archiver | ✔ | ✔ | ✘ | ✔ (statut seul) |
| Supprimer | ✔ | ✔ | ✘ | ✘ |
| Téléverser des fichiers | ✔ | ✔ | ✔ | ✘ |
| Biographie | ✔ | ✔ | ✘ | ✘ |
| Messages de contact | ✔ | ✔ | ✘ | ✘ |
| Journal des actions | ✔ | ✔ | ✘ | ✘ |
| Équipe et rôles | ✔ | ✘ | ✘ | ✘ |

Un nouveau compte ajouté sans rôle reçoit « éditeur » (moindre privilège). Les administrateurs déjà présents lors de la migration deviennent super administrateurs (une seule fois). Le dernier super administrateur ne peut être ni rétrogradé ni retiré.

## 4. Variables d’environnement

| Variable | Rôle | Obligatoire |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | URL et clé *publique* (anon) du projet | oui |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | (optionnel) mêmes valeurs côté serveur seul | non |
| `RESEND_API_KEY`, `CONTACT_NOTIFY_TO`, `CONTACT_FROM_EMAIL` | Notifications e-mail du formulaire de contact | non — **si absentes, les messages sont enregistrés et lisibles dans l’administration, mais aucun e-mail n’est envoyé** ; le tableau de bord l’indique par un bandeau « Notifications e-mail non configurées ». Aucune adresse n’est inventée. |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique (SEO) | recommandé |

Aucune clé `service_role` n’est utilisée ; aucune clé privée n’atteint le navigateur (test automatique).

## 5. Migrations à appliquer

Dans l’ordre, via `supabase db push` ou l’éditeur SQL : les 6 existantes (inchangées) puis **`20261220000000_v17_roles_audit_media.sql`** (additive : rôles, politiques RLS par rôle, déclencheurs de contrôle, journal d’audit, fonctions d’équipe, bucket privé `documents`, colonne `gallery_items.category`). Retour arrière : `supabase/rollbacks/20261220000000_v17_roles_audit_media_down.sql`. Si la migration n’est pas appliquée, le site se rabat sur le comportement V16 (tout administrateur = « admin ») et le journal d’audit sera vide ; appliquez-la avant la démonstration.

## 6. Corrections et ajouts

**Connexion** : nouvelle page Black & Gold (logo vectoriel, accents or champagne, e-mail, mot de passe avec afficher/masquer, indicateur de chargement, erreurs claires, « Mot de passe oublié » fonctionnel, « Retour au site »). Pas d’inscription publique. Garde **côté serveur** de `/administration` (rien n’est envoyé au navigateur sans session valide), renouvellement de session automatique sans boucle (témoin anti-boucle de 30 s), page « accès refusé » pour un compte sans rôle. Déconnexion : journalisée, session révoquée côté Supabase (au mieux) et cookies purgés (y compris l’ancien cookie V16 — un bug sur ce point a été trouvé par les tests et corrigé).

**Tableau de bord** : barre latérale (tiroir sur mobile), en-tête avec nom + rôle, vue d’ensemble avec **statistiques réelles**, accès rapides, « À relire avant publication », activité récente, états chargement/erreur/vide/succès, aperçu avant validation (également depuis le formulaire), Publier/Dépublier en un clic, suppression avec confirmation, Journal, Équipe.

**Site public branché sur l’administration** (constat de l’audit confirmé, puis corrigé) : galerie (`gallery-browser`, `gallery-scene`), parcours (`parcours-list`, `timeline-scene`), portrait (`a-propos`, hero et identité de l’accueil utilisent `profile.photo_url`), et aussi actualités, agenda, réalisations et publications **sur l’accueil**. Tant que rien n’est publié, les visuels/textes provisoires historiques restent affichés et signalés comme tels ; dès la première publication, le contenu réel les remplace. Les brouillons restent invisibles (liste et URL directe → 404). Chaque écriture déclenche `revalidatePath('/', 'layout')` : publication et dépublication sont visibles **immédiatement**. Rien de biographique n’a été inventé.

**Sécurité** : contrôle d’`Origin` + cookies `SameSite=Strict` + `HttpOnly` ; limitation des tentatives par IP **et** par e-mail (échecs seulement, ralentis), des demandes de réinitialisation et des téléversements ; réponse identique pour compte connu/inconnu au « mot de passe oublié » ; jeton de récupération retiré de la barre d’adresse ; PDF dans un bucket **privé** servi par `/api/documents/…` uniquement si un discours **publié** le référence (sinon 404) ; type réel des fichiers vérifié sur leurs octets, tailles limitées ; liens média restreints au stockage du projet ; journal d’audit alimenté par des déclencheurs (non falsifiable : aucun droit d’écriture accordé) ; garde-fou : un `route.ts` ne peut exporter que des handlers (erreur de build trouvée et corrigée).

Contact : messages enregistrés (RLS) et consultables dans « Messages » (admin et super admin), inchangé et testé.

## 7. Tests exécutés — résultats réels

| Contrôle | Résultat |
|---|---|
| `tsc --noEmit` | 0 erreur |
| `next lint` | 0 avertissement |
| Vitest (unitaires, API, composants, sécurité) | **138 / 138** |
| SQL sur **PostgreSQL 16 réel** (`scripts/test-db.sh` : 7 migrations, assertions RLS/rôles/déclencheurs/journal/documents privés, retour arrière puis ré-application) | **66 assertions OK**, 0 échec |
| E2E Playwright, Chromium, ordinateur + mobile (Pixel 7 émulé), faux Supabase | **71 / 71** |
| `next build` | réussi **dans une copie où seule la police Google a été neutralisée** (le bac à sable n’a pas accès à `fonts.googleapis.com`). Sur votre machine/hébergeur avec Internet, `npm run build` n’a pas cette contrainte. |

Les 12 parcours demandés sont couverts : lien du footer (1), page de connexion (2), mot de passe refusé (3), administrateur autorisé (4), compte sans rôle refusé (5), tableau de bord (6), actualité créée/publiée (7) et retrouvée sur le site (8), modification de la biographie visible sur « À propos » (9), photo publiée dans la galerie (10), brouillon inaccessible (11), déconnexion puis administration de nouveau protégée (12) — en plus des rôles, des PDF privés, des requêtes intersites et du « mot de passe oublié ».

## 8. Ce qui n’a PAS été vérifié / problèmes restants

- **Aucun test contre un vrai projet Supabase.** Les E2E utilisent un faux serveur (`e2e/mock-supabase.mjs`) ; le SQL a été exécuté sur un vrai PostgreSQL avec une imitation minimale de `auth`/`storage`. À faire avant la démonstration : appliquer la migration sur votre projet, créer le premier administrateur, et rejouer le parcours à la main (≈ 10 minutes).
- **E-mail « mot de passe oublié »** : dépend de la configuration Supabase (SMTP, *Redirect URLs*) ; non testé en réel. Pour une démonstration fiable, configurez un SMTP personnalisé (le SMTP de test de Supabase est très limité).
- Mobile : émulation Playwright, pas d’appareil physique.
- Limiteur de tentatives **en mémoire, par instance** (hébergement serverless : plusieurs instances = compteurs séparés). Supabase Auth applique en plus ses propres limites. Pour une protection renforcée, ajouter un stockage partagé (ex. Upstash Redis).
- Les **images** restent dans un bucket public (adresses à UUID non devinables) : l’image d’un brouillon n’est pas listée mais reste accessible à qui connaît son lien exact. Seuls les PDF sont privés.
- Les échecs de connexion ne sont pas dans le journal d’audit (seules les connexions réussies, déconnexions et actions le sont) ; ils figurent dans les limites ci-dessus.
- Avec un Supabase **local** (http://127.0.0.1), les contraintes SQL de la V16 exigent des URL `https://` : le téléversement local nécessiterait d’assouplir ces contraintes. Sans effet en production.
- Visuels d’illustration, textes de parcours « à faire valider » et images libres de droits de la V16 : inchangés (provisoires tant que rien n’est publié).
- `npm audit` et la CSP (`'unsafe-inline'` conservé pour Next.js) n’ont pas été retravaillés.

## 9. Commandes

```bash
npm ci
cp .env.example .env.local        # renseigner les variables Supabase
npm run dev                        # développement : http://localhost:3000
npm run lint && npx tsc --noEmit && npm test
npm run build && npm start         # production
bash scripts/test-db.sh            # tests SQL (PostgreSQL local requis ; PGHOST / PGUSER à définir)
npx playwright install chromium && npm run test:e2e   # E2E avec faux Supabase (aucun compte réel nécessaire)
```

## 10. Fichiers modifiés ou ajoutés (par rapport à la V16)

**Ajoutés** — pages : `app/administration/{connexion,mot-de-passe-oublie,reinitialiser}/page.tsx` · API : `app/api/admin/{audit,overview,team,team/[id],password/forgot,password/reset,session/refresh}/route.ts`, `app/api/documents/[...path]/route.ts` · composants : `components/admin/{auth-shell,login-form,forgot-form,reset-form,logout-button,overview-panel,preview-dialog,audit-panel,team-panel}.tsx` · lib : `permissions, admin-server, admin-labels, admin-redirect, password, revalidate, gallery, parcours, home-data` · base : `supabase/migrations/20261220000000_v17_roles_audit_media.sql`, `supabase/rollbacks/…_down.sql`, `supabase/tests/20_v17_roles_assertions.sql` · tests : `tests/unit/permissions.test.ts`.

**Modifiés** — `app/administration/page.tsx`, `app/api/admin/{[resource],[resource]/[id],session,upload}/route.ts`, `app/{a-propos,galerie,page,parcours}`, `components/admin/{admin-app,resource-panel}.tsx`, `components/{books,gallery-browser,parcours-list,site-footer}.tsx`, `components/home/{achievements,agenda,gallery,hero,identity,news,timeline}-scene.tsx`, `lib/{admin-auth,admin-config,content,i18n,rate-limit,site}.ts(x)`, `.env.example`, `playwright.config.ts`, `scripts/test-db.sh`, `supabase/tests/{00,10}_*.sql`, `e2e/{admin.spec,contact.spec,mock-supabase}`, `tests/{setup.ts,api/admin-routes,components/admin-app,security/config-and-secrets}`.
