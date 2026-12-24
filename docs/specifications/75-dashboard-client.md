---
id: "SPEC-75"
titre: "Dashboard client — espace personnel de chaque inscrit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Dashboard client — espace personnel de chaque inscrit

## Contexte

Le dashboard donne à chaque inscrit accès à ses projets, à son compte et à son
abonnement. Les écrans reprennent les maquettes Figma du dashboard client en
thèmes clair et sombre, sur ordinateur et sur mobile. Les informations affichées
proviennent de la session connectée. L’administration de la plateforme conserve
ses propres routes et autorisations ([ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md)).

## Objectifs

- Retrouver ses projets cloud et les ouvrir dans l’éditeur.
- Rejoindre une session de classe ou la gérer selon ses droits.
- Gérer son profil, son abonnement, ses factures, sa sécurité et ses préférences.
- Trouver une réponse dans l’aide ou ouvrir directement un réglage autorisé.

## Description

Dans Mon profil et Factures, une pause de 450 ms déclenche la recherche IGN via `POST /api/me/address-suggestions` sans enregistrement. Le numéro et la rue suffisent, même sans ville ni code postal. Une correspondance exacte et sans ambiguïté complète les champs vides. Sinon le client choisit une suggestion ou poursuit la saisie manuelle.
Le choix explicite d’une suggestion remplace la rue saisie par la voie proposée. Le remplissage automatique conserve le texte saisi.
Un indicateur de chargement apparaît à droite de la rue, du code postal et de la ville pendant la recherche et le traitement de l’adresse à l’enregistrement.

Mon profil et Mes factures partagent les mêmes champs pour la rue, le complément, le code postal, la ville, la région et le pays. Le code postal est du texte et le pays reste fixé à la France.
Le tableau de bord réutilise le contenu du rendu serveur uniquement pendant l’hydratation initiale. À chaque nouvelle entrée dans le dashboard, il charge les données de la session courante. Le navigateur et les proxys ne doivent pas mettre les réponses privées en cache.

### Comportement

[La page parente](../../app/pages/dashboard.vue) utilise les URL de
[`shared/saas/dashboardTabs.ts`](../../shared/saas/dashboardTabs.ts). Chaque
onglet a son URL, conservée au rechargement et dans l’historique. La migration
des anciens liens `/dashboard?onglet=…` conserve les autres paramètres et
l’ancre ([SPEC-89](89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

Sur ordinateur, l’en-tête présente le logo complet de 52 × 45 px,
le nom, l’adresse email et le plan du compte. La colonne
de navigation mesure 264 px, puis 215 px entre 801 et 1 100 px. Jusqu’à
800 px, le pictogramme de 28 × 28 px
accompagne le titre. Une barre défilante en bas de l’écran permet de voir
quatre entrées à la fois. Le menu donne aussi accès aux sections. L’utilisateur peut se déconnecter dans les deux présentations.
Le pied de page commun donne accès à la documentation et aux pages légales.

L’action « Ouvrir » cible toujours un projet. Les aperçus de projets personnels et les consultations de classe réutilisent `WorkspaceBlock` en lecture seule. Ils conservent les imbrications, les valeurs et les expressions. Le contenu défile sur les petits écrans et les fonctions sont résolues dans le projet affiché. Une liste ordonnée imbriquée restitue aux lecteurs d’écran les noms, états, champs et unités des blocs, en dehors du rendu visuel inerte.

Le tableau décrit les dix écrans Figma. Le choix de l’offre est une vue de
l’abonnement identifiée par le paramètre `plan`. La consultation des projets par
classe conserve sa propre page en complément.

| Écran | URL | Actions et données |
|---|---|---|
| Vue d’ensemble | `/dashboard/vue-ensemble` | Consulter le plan, son usage et les projets récents. Créer ou importer un projet, gérer l’abonnement et consulter les factures. L’activité récente reprend les données des projets et des factures. |
| Mes projets | `/dashboard/projets` | Rechercher par nom, description ou classe. Créer, importer, ouvrir, dupliquer, gérer le partage selon les droits et supprimer après confirmation. Chaque lien `/editor/?projet=<id>` cible le projet choisi. |
| Ma classe | `/dashboard/classe` | Créer, renommer ou supprimer une classe, gérer les codes de session, suivre les participants et ouvrir le canal vocal. L’accès enseignant dépend du plan. |
| Mon profil | `/dashboard/profil` | Modifier le nom affiché, le nom facturé, le numéro de TVA et l’adresse de facturation. L’adresse email de l’identité Cognito reste en lecture seule. |
| Mon abonnement | `/dashboard/abonnement` | Consulter le plan, l’état de l’abonnement, les échéances disponibles et les factures récentes. Comparer les offres et ouvrir le portail Stripe pour gérer le moyen de paiement ou confirmer une résiliation. |
| Choisir ou changer d’offre | `/dashboard/abonnement?plan=maker&periode=annuel` | Choisir le plan et la période, consulter le récapitulatif et accepter les conditions. La recherche de réglage disparaît pendant ce parcours. |
| Factures | `/dashboard/factures` | Consulter les montants TTC et l’état des factures et avoirs. Télécharger le PDF des pièces émises par Abby et modifier les coordonnées des prochaines factures. |
| Sécurité | `/dashboard/securite` | Modifier ou réinitialiser son mot de passe, gérer la double authentification TOTP (obligatoire pour les administrateurs), se déconnecter de tous les appareils et télécharger ses données en JSON. |
| Préférences | `/dashboard/preferences` | Enregistrer le thème Clair, Système ou Sombre et, selon les droits, le suffixe du titre. Gérer la recherche par IA dans le navigateur. |
| Aide / Support | `/dashboard/aide` | Rechercher une réponse, déplier les questions fréquentes, accéder aux guides, aux projets, à l’abonnement, aux factures et à la sécurité. |

**Projets et classes.** Dans la vue d’ensemble et dans « Mes projets », la
modale d’import accepte un seul fichier `.ino` ou `.hex`. Un échec de lecture,
de décompilation ou de reconstruction empêche la création d’un projet partiel.
Une duplication reprend la dernière version cloud sans réutiliser l’identifiant
local de l’original. Le partage modifie la visibilité en lecture seule après
confirmation. Il ne génère pas de lien public.

Les utilisateurs de tous les plans peuvent rejoindre une session à l’aide du
code enseignant. Pendant une session active, les nouveaux projets sont affectés
à la classe et soumis au plafond de la session, hors quota personnel. La page
`/dashboard/projets-classe` permet à l’enseignant de consulter les projets de
ses classes en lecture seule et d’ouvrir une copie locale dans l’éditeur.
Les projets des élèves sont conservés à la fin de la session
([SPEC-81](81-sessions-classe-plusieurs.md)).

**Paiement.** [DashboardBilling.vue](../../app/components/saas/DashboardBilling.vue)
propose les périodes `mensuel` et `annuel` selon les tarifs du serveur. Pour
une souscription, le serveur vérifie l’éligibilité à l’essai et au code promo.
Stripe Checkout héberge la saisie des données de paiement. Pour un abonnement
payant en cours, un aperçu du prorata précède la confirmation du changement
immédiat, sans second abonnement ni nouvel essai. Le compte propriétaire
dispose d’un plan interne gratuit. Le détail HT et TVA des pièces figure dans
les PDF ([SPEC-77](77-abonnements-stripe-facturation-abby.md)).

**Recherche et préférences.** La recherche de réglage propose les onglets
accessibles au compte. La recherche par mots-clés fonctionne sans IA. Si
l’utilisateur active l’IA, le modèle local est prioritaire et Gemini peut
prendre le relais via le serveur en cas d’indisponibilité. La préférence IA
reste dans le navigateur. Le téléchargement du modèle nécessite un clic et
les indicateurs de compatibilité distinguent mesures, estimations et critères
non mesurables. Seule la recherche de l’aide peut produire des exemples de
câblage et des diagrammes Mermaid à partir du catalogue réel
([SPEC-87](87-ia-aide-svg-mermaid-blocs.md)).

### Données et règles métier

- `fetchDashboardData` dans [dashboard.vue](../../app/pages/dashboard.vue)
  charge la session, la vue d’ensemble, les projets, les factures, l’abonnement
  et la version des CGV pour le rendu serveur. Les requêtes d’enseignement
  nécessitent les droits de classe. Le contenu de l’onglet et le thème du
  compte sont présents dans le HTML initial.
- [L’API personnelle](../../server/api/me/[...path].ts) filtre les données par
  identité et applique les quotas et autorisations. L’accès enseignant aux
  projets des élèves passe par des routes spécifiques contrôlées et journalisées.
- L’import de sketch et l’activation du partage sont réservés aux offres
  Maker, Classe & Pro et au propriétaire, sous réserve des fonctionnalités
  activées. La gestion d’une classe et le suffixe du titre sont réservés à
  Classe & Pro et au propriétaire.
- Un champ facultatif du profil sans valeur reste vide à l’écran. Le nom
  facturé renseigné est transmis à Abby et à Stripe, avec repli sur le nom
  affiché. Le thème et le suffixe sont enregistrés avec le profil.
- Un quota illimité est indiqué en texte. Les jauges concernent les
  limites finies pour lesquelles l’usage est connu.

### Erreurs et cas limites

- Une session expirée renvoie à la connexion avec l’URL de retour.
- Une page enseignant hors plan redirige vers l’abonnement. Un dépassement
  du quota de création conserve les projets existants et affiche le refus.
- En cas d’impayé, l’utilisateur peut ouvrir le portail Stripe pour régulariser.
  Un document en attente d’émission n’a pas encore de bouton PDF.
- Une erreur de recherche IA laisse les résultats par mots-clés disponibles.
  Si le téléchargement du modèle se bloque, l’utilisateur peut le relancer.

## Contraintes et limites

- Le dashboard ne présente aucun indicateur global de plateforme. Les projets
  et factures alimentent l’activité récente sans simuler de compilations ni
  de téléversements.
- La suppression de compte reste sur demande pendant la bêta. La vue Sécurité
  permet de se déconnecter partout. Elle ne fournit ni inventaire des autres
  appareils ni révocation individuelle.
- Les réglages de notifications email, de sauvegarde et de compilation
  automatiques représentés dans les maquettes n’ont pas de commande dans le
  dashboard. L’aide ne propose ni envoi ni suivi de tickets de support.
- Les sections sont plates. Seuls les panneaux terminaux portent un fond
  et une bordure, y compris les trois choix de thème.

## Validation

- Vérifier les URL directes, le rendu serveur, la navigation et les droits des
  différents plans dans [saasSmoke.spec.ts](../../tests/e2e/saasSmoke.spec.ts).
- Contrôler l’isolation des formulaires, l’export JSON et le changement de mot
  de passe avec [E2E-SAAS-54](../exigences-tests/e2e-saas-54.md).
- Contrôler les dix écrans à 1 440 et 390 px en thèmes clair et sombre, le
  défilement de la barre mobile et l’absence de débordement horizontal.
- Vérifier les choix de thème et l’aide avec
  [saasClassSession.test.ts](../../tests/components/saasClassSession.test.ts).
  Les tests [saasLocalAiSearch](../../tests/components/saasLocalAiSearch.test.ts),
  [saasGeminiSearch](../../tests/components/saasGeminiSearch.test.ts) et
  [saasHelpAi](../../tests/components/saasHelpAi.test.ts) couvrent les moteurs,
  le repli par mots-clés, les sources et les schémas.

## Références

[Styles du dashboard](../../app/assets/css/dashboard.module.css) ·
[SPEC-73 — Plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-79 — Synchronisation cloud](79-editeur-cloud-synchronisation.md) ·
[SPEC-83 — IA locale](83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85 — Gemini](85-ia-gemini-serveur-interactions-streaming.md) ·
[SPEC-91 — Marque et SSR](91-marque-unique-suffixe-titre-dashboard-ssr.md)
