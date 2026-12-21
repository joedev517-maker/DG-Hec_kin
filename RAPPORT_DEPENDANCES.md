# Dépendances DGHEC : audit et stabilisation (17 décembre 2026)

## Conclusion
Prêt pour l'étape suivante (recette avec un vrai Supabase), **pas pour la production** en l'état : Next 14.2.35 reste signalé critique. Recommandation : appliquer la migration Next 15 préparée.

## 1. Audit initial (avant modification)
28 alertes : 2 critiques, 15 élevées, 11 moyennes, 0 faible. npm avec package-lock.json ; scripts dev, build, start, lint, typecheck ; aucun test automatisé. eslint-config-next et @next/swc-wasm-nodejs en 13.5.1 avec Next 14.
Paquets élevés ou critiques : next, cross-spawn, postcss, zod, ws, lodash, nanoid, glob, minimatch, brace-expansion, picomatch, js-yaml, flatted, browserslist, source-map-js, @typescript-eslint/parser et typescript-estree.

## 2. Mises à jour
Versions installées des dépendances directes (315 paquets changent au total, voir le lockfile) :

| Paquet | Avant | Après |
|---|---|---|
| @hookform/resolvers | 3.9.0 | 3.10.0 |
| @netlify/plugin-nextjs | 5.15.1 | 5.16.12 |
| @next/swc-wasm-nodejs | 13.5.1 | 14.2.33 |
| @radix-ui/react-accordion | 1.2.1 | 1.3.5 |
| @radix-ui/react-alert-dialog | 1.1.2 | 1.2.5 |
| @radix-ui/react-aspect-ratio | 1.1.0 | 1.2.3 |
| @radix-ui/react-avatar | 1.1.1 | 1.3.4 |
| @radix-ui/react-checkbox | 1.1.2 | 1.4.5 |
| @radix-ui/react-collapsible | 1.1.1 | 1.2.5 |
| @radix-ui/react-context-menu | 2.2.2 | 2.5.0 |
| @radix-ui/react-dialog | 1.1.2 | 1.3.5 |
| @radix-ui/react-dropdown-menu | 2.1.2 | 2.3.0 |
| @radix-ui/react-hover-card | 1.1.2 | 1.3.0 |
| @radix-ui/react-label | 2.1.0 | 2.1.20 |
| @radix-ui/react-menubar | 1.1.2 | 1.3.0 |
| @radix-ui/react-navigation-menu | 1.2.1 | 1.4.5 |
| @radix-ui/react-popover | 1.1.2 | 1.4.0 |
| @radix-ui/react-progress | 1.1.0 | 1.2.4 |
| @radix-ui/react-radio-group | 1.2.1 | 1.5.5 |
| @radix-ui/react-scroll-area | 1.2.0 | 1.4.4 |
| @radix-ui/react-select | 2.1.2 | 2.5.0 |
| @radix-ui/react-separator | 1.1.0 | 1.2.3 |
| @radix-ui/react-slider | 1.2.1 | 1.7.0 |
| @radix-ui/react-slot | 1.1.0 | 1.5.3 |
| @radix-ui/react-switch | 1.1.1 | 1.4.5 |
| @radix-ui/react-tabs | 1.1.1 | 1.2.5 |
| @radix-ui/react-toast | 1.2.2 | 1.3.5 |
| @radix-ui/react-toggle | 1.1.0 | 1.2.4 |
| @radix-ui/react-toggle-group | 1.1.0 | 1.2.5 |
| @radix-ui/react-tooltip | 1.1.3 | 1.5.0 |
| @supabase/supabase-js | 2.58.0 | 2.120.1 |
| class-variance-authority | 0.7.0 | 0.7.1 |
| cmdk | 1.0.0 | 1.1.1 |
| embla-carousel-react | 8.3.0 | 8.6.0 |
| eslint-config-next | 13.5.1 | 14.2.35 |
| input-otp | 1.2.4 | 1.5.0 |
| postcss | 8.4.30 | 8.5.35 |
| react-day-picker | 8.10.1 | 8.10.2 |
| react-hook-form | 7.53.0 | 7.93.0 |
| react-resizable-panels | 2.1.4 | 2.1.9 |
| recharts | 2.12.7 | 2.15.4 |
| sonner | 1.5.0 | 1.7.4 |
| tailwind-merge | 2.5.3 | 2.6.2 |
| zod | 3.23.8 | 3.25.76 |

Aussi : postcss imbriqué dans Next forcé sur la version du projet (`overrides`). Aucune dépendance supprimée. `npm audit fix --force` non utilisé.
Sans import direct mais nécessaires : types, outils de build, react-dom, plugin Netlify, date-fns (requis par react-day-picker), SWC WASM (environnement Bolt). Les composants `components/ui` inutilisés sont conservés.

## 3. Ce qui reste (10 alertes)
| Paquet | Version | Gravité |
|---|---|---|
| @next/eslint-plugin-next | 14.2.35 | high |
| eslint | 8.49.0 | moderate |
| eslint-config-next | 14.2.35 | high |
| file-entry-cache | 6.0.1 | moderate |
| flat-cache | 3.2.0 | moderate |
| glob | 10.3.10 | high |
| minimatch | 3.1.5 | moderate |
| next | 14.2.35 | critical |
| rimraf | 3.0.2 | moderate |
| zod | 3.25.76 | high |

- **next** : corrigé seulement à partir de la 15.5. L'API d'optimisation d'images est désactivée (`unoptimized: true`, `/_next/image` répond 404), ce qui ferme cette voie pour les deux failles RCE liées aux images. Elle ne corrige pas les autres avis : ne pas héberger sur un serveur Windows (RCE), et les dénis de service App Router restent à évaluer. Contrepartie : images non redimensionnées.
- **zod** : l'avis vise la validation de collections contraintes surdimensionnées ; le formulaire ne valide que des chaînes. Correctif en version 4 (majeure).
- **eslint-config-next, glob, minimatch** : outils de développement ; correctif lié à une version majeure.

## 4. Fichiers modifiés
package.json, package-lock.json, next.config.js ; ajouts : ce rapport et `migration-next15/`.
Incompatibilités corrigées : versions de eslint-config-next et SWC alignées sur Next 14.

## 5. Tests réellement exécutés
| Test | Next 14 (livré) | Next 15.5.31 (copie) |
|---|---|---|
| Installation | `npm ci` OK | `npm install` OK |
| lint, tsc, build | OK | OK après patch |
| 13 routes publiques en 200, article inconnu en 404 | OK | OK |
| Menu mobile, galerie (ouverture, Échap) | OK | OK |
| Formulaire : champs vides bloqués, envoi | OK | OK |
| npm audit | 10 alertes | 6 (5 moyennes, 1 élevée), 0 critique |

Conditions : Supabase **simulé** en local, polices Google neutralisées pendant le build, navigateur Chromium à 390 px. Les politiques RLS et migrations n'ont pas été modifiées ni retestées.

## 6. Migration Next 15 (séparée, non appliquée)
Changements : Next 15.5.31, React 19, `params` asynchrones dans les 4 pages de détail, export `viewport`.
Appliquer sur une branche : `patch -p1 < migration-next15/next15.patch`, copier `migration-next15/package-lock.json` à la racine, puis `npm ci && npm run build`.
À vérifier ensuite : rendu visuel, animations, composants UI sous React 19, hébergeur. `next lint` est déprécié. `unoptimized` peut alors être réévalué.

## 7. Secrets
Aucun secret trouvé dans les sources ; seules NEXT_PUBLIC_SUPABASE_URL et ANON_KEY sont lues (publiques par conception, protégées par RLS). `.env.example` inchangé.

## 8. Avant la production
Appliquer la migration Next 15 ; tester avec le vrai Supabase et la migration des droits admin ; vérifier les polices et le rendu sur un vrai téléphone ; relancer `npm audit` à chaque livraison.
