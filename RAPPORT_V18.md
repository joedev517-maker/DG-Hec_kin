# DGHEC V18 — Rapport technique

Base : DGHEC-V17 (Next.js 15, React 19, TypeScript, Supabase). Architecture, authentification, rôles, RLS, migrations existantes et routes conservées.

## 1. Ce qui change
**Public** : accueil en récit vertical (hero monumental, portrait, formation, chronologie animée, engagement, HEC, pensée, bibliothèque, vision, galerie, pensées, actualités, agenda, contact). Nouvelles pages `/pensee`, `/publications`, `/publications/[slug]` (fiche + JSON-LD Book), `/mentions-legales` ; `/a-propos`, `/parcours`, `/vision`, `/galerie` refondues. Typographie Cormorant Garamond + Inter hébergées dans le projet (aucun appel à Google Fonts). Palette demandée par le DG : en-tête blanc, pied de page bleu (#0B2A5B), accents jaune (#F2C300) et noir, photos en couleur. Footer institutionnel. Galerie : catégories demandées, légendes, grand format, plein écran.
**Fiabilité** : aucune citation publiée ; ambitions présentées comme orientations ; dates inconnues affichées « Date à confirmer » ; anciennes cartes fictives « à compléter » supprimées ; pages de livres non utilisées comme couvertures.
**Administration** : éditeur à barre d'outils ; modules « Chapitres du site » et « Citations sourcées » ; parcours + responsabilité publique ; publications détaillées ; cases « à valider » et panneau « Informations à valider » ; aperçu fidèle.
**Base** : migration additive `20261221000000_v18_editorial_biography.sql` (tables `site_sections`, `quotes`, colonnes publications/parcours, contrainte « citation publiée ⇒ vérifiée »), retour arrière fourni.

## 2. Tests exécutés
| Contrôle | Résultat |
|---|---|
| `tsc --noEmit` | 0 erreur |
| `vitest run` | 16 fichiers, 152 tests réussis (138 en V17 + 14 nouveaux) |
| `next build` | réussi |
| `scripts/test-db.sh` (PostgreSQL 16) | réussi : assertions V15–V17 + V18, retour arrière puis ré-application |
| Parcours HTTP (`next start`) | pages principales 200, ouvrage inconnu 404 |

Non exécuté : tests Playwright et revue visuelle sur navigateur (aucun navigateur dans l'environnement). `eslint` signale une règle inconnue dans `tests/security/config-and-secrets.test.ts` (antérieure à la V18).

## 3. Déploiement
`npm ci` → `supabase db push` → `npm run check`. Aucune variable d'environnement nouvelle.

## 4. Limites
Textes rédigés à partir des seuls éléments fournis : à relire (`docs/07_INFORMATIONS_A_VALIDER_V18.md`, 22 points). Les deux pages de livres citées dans la demande n'étaient pas dans l'archive : les présentations reposent sur les éléments du projet et de la demande. L'anglais ne couvre que la navigation et le pied de page, comme en V17.
