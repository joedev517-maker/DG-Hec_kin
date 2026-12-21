# DGHEC-v15 — Instructions de déploiement

## Variables d'environnement
| Variable | Obligatoire | Rôle |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` (ou `SUPABASE_URL`) | oui | URL du projet Supabase (lue côté serveur uniquement) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ou `SUPABASE_ANON_KEY`) | oui | clé **anon** uniquement. Jamais la clé `service_role`. |
| `NEXT_PUBLIC_SITE_URL` | oui en production | URL canonique (sitemap, canonical, Open Graph). Défaut du code **non validé**. |
| `RESEND_API_KEY`, `CONTACT_NOTIFY_TO`, `CONTACT_FROM_EMAIL` | optionnel | notification e-mail du secrétariat (domaine d'envoi à vérifier chez Resend). Sans elles : message enregistré, pas d'e-mail. |

## Étapes
1. **Sauvegarder** la base Supabase existante.
2. `supabase db push` (applique `20261218000000_content_modules_and_hardening.sql` **et** `20261219000000_admin_storage.sql`, qui crée le bucket public `content` et ses politiques réservées aux admins). Retours arrière : `supabase/rollbacks/*_down.sql` (celui de 20261218 supprime les 6 tables de contenu et leurs données).
3. Supabase Auth : **désactiver les inscriptions publiques** ; créer le(s) compte(s) administrateur(s) ; `insert into admins(user_id) values ('<UUID>');`. Vérifier dans *Storage* que le bucket `content` existe (public).
3bis. Netlify : `NEXT_PUBLIC_SUPABASE_URL` doit être défini **au build** (le CSP et l'optimisation d'images autorisent ce domaine pour les images téléversées).
4. Se connecter sur `/administration` ; saisir/valider biographie, publications et contenus (visibilité « Publié » pour qu'ils apparaissent). Guide : `docs/05_GUIDE_ADMINISTRATION.md`.
5. Netlify : variables ci-dessus ; commande `npx next build` ; Node 20+ (22 recommandé). `@netlify/plugin-nextjs` 5.16.
6. Définir le **vrai domaine** dans `NEXT_PUBLIC_SITE_URL`, puis vérifier `/sitemap.xml` et `/robots.txt`.
7. Après le premier déploiement : `npm audit`, test réel du formulaire (message en base + e-mail), test du 6ᵉ envoi (429).

## Commandes de contrôle
`npm ci` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm audit` · `npm run test:db` (PostgreSQL local jetable) · `npx playwright install chromium && npm run test:e2e` (build avec le faux Supabase en marche, voir `playwright.config.ts`).

## Notes
- Contenu mis en cache 5 min (ISR) : une publication apparaît sous 5 minutes.
- Ne pas héberger sur un serveur Windows (avis de sécurité Next).
- Google Fonts (Cabin Condensed) est téléchargé au build : le réseau de build doit y avoir accès.
