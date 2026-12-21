# DGHEC-v15 / v16 — Rapport des modifications

> **v16 (ajout)** : interface d'administration `/administration` — voir la section « 10. DGHEC-v16 » en fin de document.

## 1. Framework et dépendances (Phase C)
- **Next.js 14.2.35 → 15.5.31, React 18.2 → 19.3.1** (patch `migration-next15` appliqué, puis complété).
- Blocages réels trouvés et corrigés : `next-themes ^0.3 → ^0.4.6`, `vaul ^0.9 → ^1.1.2` (compatibilité React 19) ; `useRef()` dans `site-header.tsx` ; `tsconfig` cible `es5 → ES2017` ; `@types/node → ^22.13` (exigé par Vitest 5).
- Lockfile régénéré proprement ; `npm ci` vérifié **depuis zéro** (node_modules supprimé).
- Ajouts dev : vitest 5, @testing-library/react/jest-dom/user-event, jsdom, @vitejs/plugin-react, @playwright/test.
- `npm audit` : **10 → 6 alertes, 0 critique** (voir §8).

| Paquet | v14 | v15 |
|---|---|---|
| next | 14.2.35 | 15.5.31 |
| react / react-dom | 18.2.0 | 19.3.1 |
| @types/react, @types/react-dom | 18.2.x | ^19.3 |
| eslint-config-next | 14.2.35 | ^15.5.31 |
| @next/swc-wasm-nodejs | 14.2.33 | 15.5 |
| next-themes | ^0.3.0 | ^0.4.6 |
| vaul | ^0.9.9 | ^1.1.2 |
| @types/node | 20.6.2 | ^22.13.0 |

## 2. Sécurité et base de données (Phase D)
**Nouvelle migration additive** `20261218000000_content_modules_and_hardening.sql` (aucune migration existante modifiée) + retour arrière `supabase/rollbacks/…_down.sql` :
- 6 tables : `news_items`, `achievements`, `events`, `speeches`, `gallery_items`, `career_entries` — titre, description, image (+ alt), date, `status` (draft/published/archived), `created_at`, `updated_at` (trigger). Pas de doublon avec `profiles` (biographie) ni `publications`.
- RLS : le public ne lit **que** `published` ; écriture réservée à `public.is_admin()` ; `anon` sans aucun droit d'écriture. Contraintes : slug normalisé, `image_url` en `https://` ou relatif (bloque `javascript:`), longueur du titre.
- `profiles`/`publications` : colonnes de suivi ajoutées (publications gagne `status`, existantes = published).
- `messages` : limite d'envoi reprise avec **verrou transactionnel** (`pg_advisory_xact_lock`) ; contrôle de format d'e-mail.
- Aucune donnée fictive insérée.

**Application**
- Formulaire → **`POST /api/contact`** : validation Zod serveur (mêmes bornes que SQL), honeypot, délai minimal 3 s / expiration 24 h, contrôle d'origine, JSON obligatoire, corps ≤ 16 Ko, limite par IP (première ligne), erreurs génériques (aucun détail technique renvoyé), 429 lisible si limite SQL atteinte.
- Le navigateur **ne contacte plus Supabase** ; client serveur tolérant (plus de plantage sans variables).
- **En-têtes** : CSP (frame-ancestors 'none', object-src 'none', base-uri/form-action 'self', connect-src 'self'), HSTS, COOP, Permissions-Policy étendue.
- Optimisation d'images **réactivée** (Next ≥ 15.5.28) + AVIF/WebP.
- JSON-LD échappé ; contenus rendus en texte (jamais en HTML) ; URLs de documents filtrées (`https://` ou relatif).
- Notification e-mail du secrétariat prête (`lib/notify.ts`, Resend, variables d'environnement, aucune adresse codée) — **non testée avec un vrai fournisseur**.

## 3. Fonctionnalités réparées (Phase E)
- Pages de détail actualités / agenda / discours / réalisations : affichent le contenu publié, sinon **vraie page 404** (`app/not-found.tsx`, `noindex`). Slugs mal formés rejetés avant toute requête.
- Pages liste : lisent la base (ISR 5 min) et conservent l'état vide honnête.
- Aucune fausse actualité/réalisation créée.

## 4. Identité Black & Gold (Phase F)
Palette officielle en jetons Tailwind/CSS (#080808, #C5A052, #FFFFFF, #573B20, #EAE6DE). Header noir et or, footer noir, bouton principal or (texte noir), kickers ivoire/brun, bande tricolore → dégradé brun-or-ivoire, dégradés bleus de la scène « chapitre » remplacés. **Logo = SVG vectoriel** (anneau + colonnade) : emblème propre au site, *pas* le logo de la HEC. Favicon SVG. Photographies inchangées (couleur). Couleur d'erreur du formulaire (rouge) conservée volontairement pour la sémantique.
Teinte dérivée ajoutée : `#7A5C24` (or foncé) pour le texte doré sur fond clair (contraste), et `#D9BC7C` (survol).

## 5. UX / accessibilité
`MotionConfig reducedMotion="user"` global (Framer Motion) ; lien « Aller au contenu » ; erreurs de formulaire en `role="alert"` ; focus visible doré ; champ leurre masqué aux lecteurs d'écran.

## 6. SEO (Phase G)
`pageMetadata()` central : canonical, Open Graph (+ image, URL), Twitter Cards sur toutes les pages ; sitemap dynamique (pages + contenus publiés) ; robots (bloque `/api/`, `/administration`) ; `viewport`/`themeColor` ; JSON-LD Person + helper BreadcrumbList. **URL du site via `NEXT_PUBLIC_SUPABASE_…` → `NEXT_PUBLIC_SITE_URL` à définir** (le domaine par défaut n'est pas validé). Nom unifié « José Kaputa Lota » dans les métadonnées.

## 7. Fichiers modifiés (vs v14)
Ajouts : `app/api/contact/route.ts`, `app/not-found.tsx`, `app/icon.svg`, `components/{content-views,providers}.tsx`, `lib/{contact,format,notify,rate-limit,seo}.ts`, `supabase/migrations/20261218000000_*.sql`, `supabase/rollbacks/`, `supabase/tests/`, `scripts/test-db.sh`, `tests/`, `e2e/`, `vitest.config.ts`, `playwright.config.ts`, `docs/`.
Modifiés : `.env.example`, `.gitignore`, `app/{layout,globals.css,robots,sitemap}`, toutes les pages (`a-propos, actualites(+[slug]), agenda(+[slug]), confidentialite, contact, discours(+[slug]), galerie, parcours, realisations(+[slug]), vision`), `components/{contact-form,logo,page-shell,site-footer,site-header,site-search,language-switch}.tsx`, `components/home/{chapter,vision}-scene.tsx`, `lib/{content,supabase}.ts`, `next.config.js`, `tailwind.config.ts`, `tsconfig.json`, `package.json`, `package-lock.json`.
Supprimé : `app/icon.png` (favicon photographique, remplacé par SVG).

## 8. Tests réellement exécutés
| Test | Résultat |
|---|---|
| `npm ci` depuis zéro | OK |
| `npm run lint` | OK, 0 avertissement |
| `npm run typecheck` | OK |
| `npm test` (Vitest 5) | **52/52 réussis**, 9 fichiers : schéma, limiteur, notification (échappement HTML), format/SEO, route API (10 cas), accès contenu, formulaire (5 cas), en-têtes/secrets/migrations, palette |
| `npm run build` | OK, sans aucune variable Supabase (polices Google simulées : le bac à sable bloque le réseau) |
| PostgreSQL 16 local — 5 migrations | OK |
| `npm run test:db` | 15 assertions RLS/contraintes OK ; **20 insertions simultanées → exactement 5 acceptées** ; retour arrière puis ré-application OK |
| Serveur Next + faux Supabase (curl) | 11 pages + détail existant = 200 ; détails inexistants/slug piégé/`/administration` = 404 ; `/_next/image` = 200 ; API : valide 200 (message reçu), trop rapide 400, origine étrangère 403, limite 429, champ invalide 400, GET 405 ; sitemap et liste avec contenu OK |
| `npm audit` | 6 alertes (5 modérées, 1 haute), **0 critique** |

**NON exécutés** (à ne pas considérer comme validés) : parcours Playwright (écrits dans `e2e/`, Chromium non téléchargeable ici) ; tests responsive réels ; Lighthouse / CLS / LCP / INP ; vrai projet Supabase (GoTrue/PostgREST/stockage) ; envoi d'e-mail réel ; déploiement Netlify ; revue visuelle sur écran (aucune capture n'a été examinée) ; lecteurs d'écran.

## 9. Problèmes non résolus / limites
1. **Parcours, galerie, scènes de l'accueil** restent alimentés par des données statiques (`lib/biography.ts`, composants). Tables `career_entries` / `gallery_items`, getters ET écrans d'administration sont prêts, mais les pages publiques **ne les lisent pas encore** : ce que le secrétariat saisit dans « Galerie » et « Parcours » n'apparaîtra pas tant que ces deux pages ne sont pas branchées.
2. ~~Pas d'interface d'administration~~ → **ajoutée en v16** (section 10).
3. **zod 3 — alerte haute** : correctif en v4 (majeure, impose `@hookform/resolvers` 5). Exposition limitée : chaînes uniquement, corps ≤ 16 Ko. 5 alertes modérées : chaîne ESLint 8 / `glob` (outils de développement).
4. `next lint` est déprécié (retiré en Next 16) : migrer vers l'ESLint CLI.
5. **CSP avec `'unsafe-inline'`** pour scripts/styles (amorçage Next et JSON-LD). Passage aux nonces possible mais rend toutes les pages dynamiques.
6. **Anti-spam** : limiteur IP en mémoire (par instance) ; autorité = SQL. Un spammeur peut saturer le plafond global (60/h) : **ajouter un captcha (Cloudflare Turnstile/hCaptcha)** avant la mise en production.
7. Images d'illustration (Pexels) toujours présentes en galerie/réalisations/`lib/site.ts`, signalées comme illustratives.
8. Pages liste/détail/404 en français seulement (le dictionnaire EN existe pour le reste).
9. Données à faire valider par le DG : biographie, parcours, livres, coordonnées officielles (absentes), **nom du domaine**, orthographe « José Kaputa Lota » (les anciennes métadonnées disaient « Joseph Kaputa »), fonction (« Directeur général » vs « Directeur général académique » : harmonisée en « Directeur général » dans les métadonnées de pages, `keywords` du layout non modifiés).
10. Texte de confidentialité : non revu juridiquement ; il doit mentionner l'e-mail du secrétariat si la notification est activée.
11. `@next/swc-wasm-nodejs: "15.5"` (hérité du patch, plage non exacte) : à figer si l'hébergeur ne l'utilise pas.


## 10. DGHEC-v16 — Interface d'administration

**Ce qui est livré** (`/administration`, non indexée, `no-store`) : connexion e-mail + mot de passe Supabase ; 8 modules (Actualités, Agenda, Discours, Réalisations, Galerie, Parcours, Publications, Biographie) + boîte de **Messages** (non lus / archivés, marquer lu, répondre par e-mail, supprimer) ; création, modification, brouillon/publié/archivé, suppression avec confirmation ; slug généré depuis le titre ; téléversement d'images (JPEG/PNG/WebP ≤ 5 Mo) et de PDF (≤ 10 Mo) vers le bucket public `content` ; messages d'erreur par champ.

**Modèle de sécurité (défense en profondeur)**
1. L'accès réel repose sur la **base** : toutes les opérations s'exécutent avec le jeton de l'utilisateur ; la RLS exige `public.is_admin()`. Même une faille de l'application ne donne pas de droits.
2. Cookies `httpOnly`, `SameSite=Strict`, `Secure` en production, limités à `/api/admin` ; jetons jamais lisibles par le JavaScript de la page ; renouvellement transparent (7 jours).
3. Connexion refusée si le compte n'est pas dans `admins` (même message que pour un mauvais mot de passe : pas d'énumération) ; limite 8 essais / 15 min / IP.
4. Toute requête modifiante exige un en-tête `Origin` valide (protection CSRF en plus de SameSite).
5. Validation Zod côté serveur générée depuis la même configuration que les formulaires : clés inconnues supprimées (impossible de forger `id`, `created_at`…), URLs `https://`/relatives seulement, image ⇒ texte alternatif obligatoire.
6. Téléversements : type déterminé par la **signature des octets** (pas le nom ni le type annoncé) ; SVG/HTML/exécutables refusés ; nom de fichier généré (UUID) ; politiques Storage réservées aux admins.
7. Aucune clé privée ; le navigateur n'importe pas Supabase (testé).

**Nouvelle migration** `20261219000000_admin_storage.sql` (+ retour arrière).

**Tests v16 exécutés** : Vitest **108/108** (12 → 13 fichiers : schémas admin, signatures de fichiers, 28 cas de routes d'administration, 10 cas de l'interface React, contrôles de sécurité des en-têtes) ; `npm run test:db` : 19 assertions dont 4 Storage ; parcours complet **contre le vrai serveur Next + faux Supabase** (20 étapes : connexion/refus, création, doublon 409, validation 400, brouillon invisible, publication, téléversement, faux PNG refusé, falsification d'Origin, suppression, déconnexion, renouvellement de session) ; lint, typecheck, build, audit.
**Non exécutés** : navigateur réel (Playwright `e2e/admin.spec.ts` écrit, non lancé), vrai Supabase Auth/Storage, revue visuelle de l'interface, lecteur d'écran.

**Limites v16**
- Pas d'authentification à deux facteurs (activable côté Supabase, non intégrée à l'écran de connexion) ; pas de lien « mot de passe oublié » (récupération via Supabase).
- Pas d'éditeur de texte riche (texte brut en paragraphes), pas d'aperçu avant publication, pas de journal des modifications, pas de gestion des comptes dans l'interface (voir guide §7).
- Rôle unique : tout administrateur peut tout faire.
- Les fichiers téléversés puis retirés d'un contenu restent dans le bucket (pas de nettoyage automatique).
- Modules Galerie et Parcours : écrans prêts mais pages publiques non encore branchées (voir §9, point 1).
- La clé `anon` et l'URL du projet ne sont plus utilisées par le navigateur, mais l'URL doit être connue au build pour les images téléversées (CSP).
