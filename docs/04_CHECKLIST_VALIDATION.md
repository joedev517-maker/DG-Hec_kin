# Checklist avant présentation officielle au Directeur général

## Technique
- [ ] Migrations appliquées sur le vrai Supabase ; `admins` renseigné ; inscriptions publiques désactivées
- [ ] `NEXT_PUBLIC_SITE_URL` = domaine définitif ; sitemap/robots/canonical corrects
- [ ] Formulaire testé en réel : message en base, e-mail reçu (si activé), 6ᵉ envoi refusé
- [ ] Captcha ajouté (anti-saturation du plafond global)
- [ ] Parcours Playwright exécutés (desktop + mobile) et verts
- [ ] Lighthouse mobile (performance, accessibilité, SEO) ≥ 90 ; CLS/LCP/INP relevés
- [ ] `npm audit` relu (zod 4, ESLint) ; `npm ci && npm run build` sur l'hébergeur

## Administration (v16)
- [ ] Comptes créés, ajoutés dans `admins`, inscriptions publiques désactivées
- [ ] Connexion testée avec un compte admin ET un compte non admin (refus attendu)
- [ ] Téléversement d'une image et d'un PDF testés sur le vrai Storage ; l'URL publique s'affiche
- [ ] Création → publication → apparition sur le site (≤ 5 min) → archivage → disparition
- [ ] Mots de passe forts ; 2FA envisagée ; formation du secrétariat avec `docs/05_GUIDE_ADMINISTRATION.md`
- [ ] Pages Galerie et Parcours branchées sur la base (sinon masquer ces deux onglets)

## Contenu (validation obligatoire par le DG / son cabinet)
- [ ] Nom exact, fonction exacte, dates de mandat
- [ ] Biographie, parcours académique et professionnel, publications
- [ ] Coordonnées officielles (adresse, téléphone, e-mail du secrétariat)
- [ ] Photographies officielles à la place des images d'illustration
- [ ] Texte de confidentialité relu (mention de la notification e-mail)
- [ ] Aucune actualité/réalisation publiée sans validation

## Visuel et accessibilité
- [ ] Revue sur écran réel de l'identité Black & Gold (header, hero, footer, boutons, contrastes de l'or foncé)
- [ ] Navigation clavier complète ; test avec lecteur d'écran
- [ ] Test sur téléphone modeste (390 px) ; animations avec « réduire les animations » activé
- [ ] Logo : confirmer que l'emblème SVG convient (ce n'est pas le logo officiel HEC)
