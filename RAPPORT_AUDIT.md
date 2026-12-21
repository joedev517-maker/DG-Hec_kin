# Audit du site José Kaputa Lota (17 décembre 2026)

**Verdict : pas prêt pour la production.**

## Failles trouvées
| Gravité | Problème | Correction |
|---|---|---|
| Critique, si les inscriptions Supabase sont ouvertes | Tout compte connecté pouvait lire et supprimer les messages, et modifier profil et livres | Nouvelle migration : réservé à la table `admins` (testée sur PostgreSQL local) |
| Élevée | La limite d'envoi se contournait avec une fausse date `created_at` | Date imposée par le serveur, limite par e-mail et plafond global |
| Moyenne | Aucune limite de longueur en base | Contraintes ajoutées |
| Moyenne | Next.js 13.5.1, vulnérable | Passé en 14.2.35 (voir plus bas, encore signalé) |
| Faible | Pas d'en-têtes de sécurité | Ajoutés (pas de CSP) |

Autre défaut : la migration des profils annonce des données initiales mais n'en insère aucune. La page À propos affichait alors des rubriques vides (corrigé).

## Terminé et vérifié (en local)
- Compilation de production ; 13 adresses répondent 200.
- Pas de débordement horizontal à 390 et 1440 px sur accueil, à propos, parcours, galerie et contact.
- Politiques RLS : visiteur et compte non admin bloqués, admin autorisé à modifier le profil ; envoi anonyme accepté ; limite d'envoi déclenchée.

Les polices Google ont été neutralisées pendant le test (réseau bloqué).

## Configuration externe nécessaire
1. Variables Supabase (`.env.example`).
2. Appliquer les migrations (`supabase db push`).
3. Désactiver les inscriptions publiques dans Supabase Auth.
4. Créer le compte admin, puis : `insert into admins(user_id) values ('<UUID>');`
5. Saisir le profil et les livres dans Supabase.
6. Vérifier le domaine `josephkaputa.cd` (sitemap, métadonnées) et l'hébergement.

## À développer
- Espace d'administration : connexion, lecture des messages, création / modification / suppression des contenus.
- Uploads : aucun (ni bucket, ni politiques de stockage, ni interface).
- Actualités, agenda, discours, réalisations : listes vides ; les pages de détail renvoient toujours 404.
- Notification e-mail à la réception d'un message.
- Anti-robot (captcha) : le plafond global peut être saturé par un spammeur et bloquer les vrais visiteurs.
- Migration vers une version majeure récente de Next.js ; `npm audit` signale encore 28 alertes (2 critiques, 15 élevées).
- Réduction des animations : GSAP la respecte, mais plusieurs apparitions Framer Motion l'ignorent.

## Données fictives ou non validées
- Images de banque : galerie, aperçu galerie, réalisations, `lib/site.ts` (mention ajoutée sur les galeries et réalisations).
- Trois réalisations provisoires et les axes de la vision.
- Coordonnées officielles absentes.
- Parcours et livres tirés des couvertures : à faire valider.

## Non vérifié
Projet Supabase réel, formulaire de bout en bout, fluidité des animations, navigation clavier, lecteurs d'écran, Lighthouse, vrais téléphones, texte de confidentialité au regard de la loi.
