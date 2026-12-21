# DGHEC-v14 → v15 — Rapport d'audit initial (18 décembre 2026)

**Périmètre** : dépôt DGHEC-v14 tel que reçu (Next.js 14.2.35, React 18.2, Supabase). Rien n'a été recréé de zéro ; aucune page, migration ni donnée n'a été supprimée (sauf le favicon `app/icon.png`, remplacé par `app/icon.svg`).

## État mesuré avant modification
| Contrôle | Résultat v14 |
|---|---|
| `npm ci` | OK |
| `npm run typecheck` | OK |
| `npm audit` | 10 alertes (1 critique `next`, 4 hautes, 5 modérées) |
| Tests automatisés | **aucun** |
| Migration Next 15 « préparée » (`migration-next15/`) | **ne s'installe pas** avec `npm ci` : `next-themes@0.3.0` et `vaul@0.9.9` refusent React 19 (ERESOLVE) ; `useRef()` sans argument casse le typecheck sous React 19 |

## Constats
### Architecture / fonctionnel
1. `lib/supabase.ts` **levait une exception à l'import** si les variables manquaient → build impossible sans configuration.
2. Pages de détail (actualités, agenda, discours, réalisations) : `notFound()` **inconditionnel** → toujours 404, même avec du contenu.
3. Listes (actualités, agenda, discours, réalisations) : textes « vide » en dur, aucune lecture en base.
4. Aucune table pour actualités, réalisations, agenda, discours, galerie, parcours (seulement `profiles`, `publications`, `messages`, `admins`).
5. Incohérence de nom : « Joseph Kaputa » dans les métadonnées de 8 pages vs « José Kaputa Lota » dans les données validées (migration, layout, logo).
6. Domaine `josephkaputa.cd` codé en dur (sitemap, robots, layout) et **non validé**.

### Sécurité
7. Formulaire de contact : insertion directe depuis le navigateur vers Supabase (clé anon exposée au client, aucune validation serveur, aucun anti-robot).
8. Limite d'envoi (trigger) **non atomique** : des requêtes simultanées pouvaient dépasser 5 messages / e-mail.
9. Aucun CSP ; pas de HSTS ; pas de COOP.
10. `images.unoptimized: true` (contournement de la faille RCE de l'optimiseur sous Next < 15.5.28) : images non redimensionnées.
11. RLS d'origine saine après la migration `20261217` (réservée aux `admins`) ; messages bien protégés en lecture.
12. Aucune clé privée trouvée dans les sources.

### Identité visuelle
13. Design system hérité (bleu marine, jaune, rouge) : boutons rouges `#C8423B`, kickers bleus, bande tricolore, header blanc, logo = photo recadrée.

### Accessibilité / UX
14. Animations Framer Motion n'honoraient pas `prefers-reduced-motion` (seul le footer l'activait). Pas de lien d'évitement. Erreurs de formulaire non annoncées.

### SEO
15. Pas de canonical ; Open Graph sans image ni URL ; sitemap sans pages dynamiques ; JSON-LD sérialisé sans échappement de `<`.

### Non audité en profondeur (à signaler honnêtement)
Les scènes animées de la page d'accueil (GSAP/Lenis/Framer) n'ont pas été relues ligne par ligne ; aucune mesure Lighthouse/CLS/LCP/INP n'a pu être faite ici.
