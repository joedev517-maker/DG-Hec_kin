# Project memory

## Product intent & audience

- Site vitrine narratif + back-office d'administration complète (12 modules : statistiques réelles, profil, parcours, vision, réalisations, actualités, discours/documents, agenda, galerie, messages, utilisateurs/rôles RBAC, paramètres).
- Audience : visiteurs publics (storytelling progressif : identité, parcours, vision, réalisations) et administrateurs (gestion sans code, RBAC SUPER_ADMIN/ADMIN/EDITOR/DG).
- Phases : P1 accueil (fait), P2 pages publiques (fait), P3 dashboard UI, P4 Supabase + auth + permissions, P5 données réelles, P6 tests/optimisation/production.
- Règle forte : aucun contenu inventé (bio, coordonnées, chiffres) ; placeholders explicites ou champs administrables à la place. Statistiques uniquement réelles, jamais simulées.
- Sujet du site validé : José Kaputa Lota, universitaire, philosophe, écrivain et homme politique congolais (RDC), Directeur général de la HEC-Kinshasa (ex-ISC-Kinshasa) depuis janvier 2026.

## Brand personality & voice

- Produit numérique premium, storytelling immersif au scroll, style « Apple-like », ton sobre et institutionnel.
- Français comme langue du site et de l'interface.

## Visual design & UX direction

- Palette : blanc dominant, noir profond, or champagne en accent discret.
- Typographie : Playfair Display (titres), Inter (interface).
- Accueil en 9 scènes : hero cinématique, présentation, chronologie, vision (fond noir), réalisations, actualités, agenda, galerie, clôture « Continuons le dialogue. »
- Animations : Lenis, GSAP + ScrollTrigger, Framer Motion, parallaxe léger, barre de progression dorée, `prefers-reduced-motion` respecté, effets réduits sur mobile.
- Navigation : header fixe transformé au scroll, menu mobile animé, liens actifs soulignés d'or.
- Pages publiques : états vides élégants tant que les contenus ne sont pas validés ; galerie en mosaïque avec filtres, lightbox plein écran et navigation clavier.
- Images provisoires N&B libres de droits, étiquetées comme telles.

## Decisions, constraints & rationale

- Stack : Next.js App Router + TypeScript strict, Tailwind, shadcn/ui, Recharts, Lucide React, React Hook Form + Zod ; Supabase (Postgres, Auth, Storage, RLS), Server Actions.
- Données : tables prévues (profiles, biographies, education, experiences, visions, achievements, news, speeches, events, media, messages, users, roles, permissions, audit_logs, site_settings) + nouvelles tables profil et publications créées pour la biographie validée ; UUID, slugs uniques, statuts de publication, timestamps, index, migrations SQL versionnées (ne jamais en supprimer une).
- Sécurité : permissions vérifiées côté serveur et en base, validation serveur, upload validé, rate limiting, audit log, secrets jamais exposés (notamment service role key), aucun accès admin public. Formulaire de contact : écriture publique seule sur `messages`, lecture réservée aux administrateurs authentifiés (gestion en P3).
- Phase 2 livrée : pages À propos, Parcours (4 volets), Vision (5 axes indicatifs), listes Réalisations/Actualités/Discours/Agenda avec états vides, Galerie, Contact (max 5 messages/expéditeur/24h, bloqué côté serveur), Confidentialité (à compléter). Sitemap, robots, données structurées. Build validé.
- Biographie validée intégrée : nom « José Kaputa Lota » corrigé partout (accueil, header, footer, SEO/OG) ; DG de la HEC-Kinshasa depuis janvier 2026 ; docteur en philosophie (Institut Pontifical Saint-Anselme, Rome) ; enseigne à la HEC et à l'ISP-Gombe ; né le 14/12/1959 à Lubao, ex-député provincial du Lomami (mis en disponibilité début 2026). Ouvrages L'Harmattan affichés : « Identité africaine et occidentalité : Une rencontre dialectique » (2006) et « Révolution culturelle et développement en Afrique ». Contenus modifiables depuis le futur dashboard sans toucher au code.
- SEO : metadata par page, Open Graph, sitemap, robots, canonical ; préparation futur domaine indépendant.
- Qualité : build production doit passer ; pas de boutons fictifs ni de fonctionnalités simulées ; suppressions confirmées ; persistance après refresh ; signaler les configs externes manquantes ; statistiques dashboard alimentées uniquement par des données réelles.

## Open questions & assumptions

- Portrait officiel : visuel provisoire en place, à remplacer par une image validée.
- Coordonnées, liens sociaux : en attente de validation (placeholders en place).
- Solution d'analytics pour le trafic : non configurée ; graphiques dashboard dépendront de sa disponibilité.
- Intégration email pour répondre aux messages : non configurée.
- Publication programmée des actualités : à confirmer.
- Futur domaine du site : non communiqué.
- Prochaine étape proposée : Phase 3 (tableau de bord — connexion sécurisée, gestion des messages, profil, parcours, contenus) — confirmation utilisateur en attente.