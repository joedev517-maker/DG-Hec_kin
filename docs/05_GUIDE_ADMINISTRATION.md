# Guide de l'administration du site — pour le secrétariat

Adresse : **votre-site.cd/administration** (non référencée par les moteurs de recherche).

## 1. Se connecter
Saisissez l'adresse e-mail et le mot de passe fournis par l'administrateur technique. Après 8 essais ratés, attendez 15 minutes. Pensez à cliquer sur **Déconnexion** sur un ordinateur partagé. La session se renouvelle seule pendant 7 jours ; si elle expire, un message vous invite à vous reconnecter (le texte non enregistré est perdu : enregistrez souvent).

## 2. Les modules (onglets)
| Onglet | Contenu | Page publique |
|---|---|---|
| **Messages** | messages envoyés via le formulaire de contact | — (privé) |
| **Actualités** | communiqués, annonces | /actualites |
| **Agenda** | événements | /agenda |
| **Discours** | allocutions + PDF officiel | /discours |
| **Réalisations** | projets documentés | /realisations |
| **Galerie** | photographies | /galerie *(à venir : voir limites)* |
| **Parcours** | étapes académiques et professionnelles | /parcours *(à venir)* |
| **Publications** | ouvrages et articles | /parcours |
| **Biographie** | profil du Directeur général | /a-propos |

## 3. Ajouter un contenu
1. Ouvrez l'onglet, cliquez sur le bouton en haut à droite (« Nouvelle actualité », etc.).
2. Remplissez les champs. Les champs marqués **\*** sont obligatoires. L'adresse de la page (slug) se génère toute seule depuis le titre.
3. Image : **Choisir une image** (JPEG, PNG ou WebP, 5 Mo max). Décrivez-la dans « Description de l'image » : c'est obligatoire (accessibilité).
4. **Visibilité** :
   - *Brouillon* : visible uniquement ici, jamais sur le site ;
   - *Publié* : visible sur le site **sous 5 minutes** ;
   - *Archivé* : retiré du site, conservé ici.
5. Cliquez sur **Enregistrer** (ou **Enregistrer et publier**).

Astuce : séparez les paragraphes du « Texte complet » par une ligne vide. Le texte est affiché tel quel (pas de gras ni de liens dans le texte).

## 4. Modifier, dépublier, supprimer
- **Modifier** : ouvre le formulaire ; changez la visibilité en *Brouillon* ou *Archivé* pour retirer un contenu du site sans le perdre.
- **Corbeille** : supprime **définitivement** après confirmation. Préférez *Archivé*.
- **Ne modifiez pas l'adresse (slug)** d'un contenu publié : les anciens liens partagés cesseraient de fonctionner.
- Icône ↗ : ouvre la page publique (contenus publiés).

## 5. Messages reçus
Onglet **Messages** : « Non lus » par défaut ; cliquer sur un message l'ouvre et le marque comme lu. **Répondre par e-mail** ouvre votre messagerie. **Archiver** le range ; **Supprimer** l'efface définitivement.

## 6. Bonnes pratiques
- Ne publiez rien sans validation du cabinet du Directeur général.
- Aucun mot de passe par e-mail ou message ; un compte par personne.
- Documents : PDF uniquement (10 Mo max). Photos : de préférence moins de 2 Mo.
- Une erreur ? Notez le message affiché et contactez l'administrateur technique.

## 7. Pour l'administrateur technique : gérer les comptes
- Créer un accès : Supabase → *Authentication → Users → Add user* (e-mail + mot de passe fort, « Auto Confirm »), puis dans le *SQL Editor* : `insert into admins(user_id) values ('<UUID de l'utilisateur>');`
- Retirer un accès : `delete from admins where user_id = '<UUID>';` (effet immédiat sur toutes les opérations ; supprimer aussi l'utilisateur dans *Authentication*).
- Mot de passe oublié : *Authentication → Users → Send password recovery* (pas de lien « mot de passe oublié » dans l'interface).
- **Désactiver les inscriptions publiques** : *Authentication → Providers → Email → désactiver « Allow new users to sign up »*.
