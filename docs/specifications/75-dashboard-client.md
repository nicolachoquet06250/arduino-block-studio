---
id: "SPEC-75"
titre: "Dashboard client — espace personnel de chaque inscrit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Dashboard client — espace personnel de chaque inscrit

## Contexte

Dans le SaaS proposé en [SPEC-73](73-saas-vue-ensemble-plans.md), chaque inscrit
dispose d'un espace personnel : le dashboard client. Il est **strictement distinct**
de l'administration super admin ([SPEC-76](76-administration-super-admin.md)) :
le dashboard client ne montre que les données de l'utilisateur connecté, jamais
celles d'autres comptes ni les indicateurs de la plateforme. La séparation est
décidée dans [ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md).
Implémenté au lot 2 (2026-12-16) ; cette spec décrit la cible,
à partir des maquettes validées par Nicolas le 2026-12-16.

## Objectifs

- Donner à chaque inscrit un point d'entrée unique vers ses projets cloud, son
  profil, son abonnement, ses factures et sa sécurité.
- Rendre l'upgrade de plan et la gestion de l'abonnement autonomes (Stripe hébergé,
  factures Abby), sans intervention manuelle.
- Garantir par construction qu'aucune donnée d'un autre utilisateur n'y est visible
  ni modifiable.

## Description

### Comportement

#### Mise en page

Les variantes [claire](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3/?node-id=1-4)
et [sombre](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3/?node-id=14-182)
du tableau de bord utilisent les mêmes composants et les données de la session connectée.
À 1 440 px, le menu occupe 264 px à gauche. La marge de 40 px de chaque côté
du contenu laisse 1 096 px pour la recherche et les sections.
Les colonnes se replient progressivement sur tablette.

Jusqu’à 760 px, un bouton dans l’en-tête ouvre le menu complet.
Les quatre raccourcis fixes donnent accès à la vue d’ensemble, aux projets, à la classe
(ou à l’abonnement pour les comptes sans gestion de classe) et au profil.
Les droits du compte déterminent la liste des liens sur les deux formats.
Une largeur de 390 px laisse 358 px pour le contenu et deux marges de 16 px.
La recherche de réglage affiche son exemple complet sur deux lignes à cette largeur.
Le champ passe de 68 à 51 px une fois la saisie commencée. Le mode de démonstration
du serveur identifie les données d’exemple. La production conserve les données du compte
sans cette indication.

#### Sections

- **Pages par onglet** (2026-12-19, [SPEC-89](89-navigation-dashboard-pages-onglets-connexion-connecte.md)) :
  chaque onglet est une page distincte (`/dashboard/vue-ensemble`,
  `/dashboard/projets`, `/dashboard/classe`, `/dashboard/projets-classe`,
  `/dashboard/profil`, `/dashboard/abonnement`, `/dashboard/factures`,
  `/dashboard/securite`, `/dashboard/preferences`, `/dashboard/aide`) ;
  rafraîchir retombe sur le même onglet, avant/arrière traverse les
  onglets, les anciennes URL `?onglet=…` sont migrées en `replace`.

- **Vue d'ensemble** : plan actuel, usage par rapport aux limites du plan
  (projets cloud, historique), derniers projets modifiés, état de l'abonnement
  (actif, essai, impayé, annulation programmée). Actions rapides : « + Nouveau
  projet » et « Importer .ino / .hex » uniquement — les boutons « Éditeur de
  câblage » et « Ouvrir l'éditeur » en ont été retirés le 2026-12-18 (la home,
  elle, conserve ses boutons câblage, voir [SPEC-68](68-landing-page.md)).
- **Navigation et pied de page**. L’en-tête commun donne accès à l’éditeur,
  au profil et à la déconnexion. Le pied de page regroupe la documentation
  et les liens légaux avec les coordonnées du site. La barre de navigation
  mobile laisse le pied de page accessible en fin de défilement.
- **Champs profil nullable** (2026-12-19) : nom facturé, adresse de
  facturation et TVA intracommunautaire sont optionnels (null en
  base). À l'écran ils restent vides quand la valeur est null,
  jamais « null » ; enregistrer vide reste null côté serveur
  (demande Nicolas : « garde le vide si la valeur est null »).
- **Jauges d'usage** (2026-12-18) : quand le nombre de projets maximum ou
  l'historique est illimité, aucune barre de progression n'est affichée
  pour cette limite — uniquement dans ce cas ; une limite finie conserve
  sa barre (projets cloud utilisés / maximum).
- **Import .ino / .hex** (2026-12-18) : le bouton « Importer .ino / .hex »
  de la Vue d'ensemble ouvre une modale avec un champ `input file`
  stylisé dans l'UI, `accept=".ino,.hex"`, un seul fichier, routage par
  extension, réservé aux plans Maker, Classe & Pro et au propriétaire
  (Découverte refusé, revérifié côté serveur). Erreur claire et visible
  dans la modale si la décompilation (.hex) échoue, si le code (.ino)
  n'est pas reconstitué intégralement, si le fichier est illisible ou
  si l'extension n'est pas supportée — sans aucun projet partiel créé ;
  la création du projet cloud n'a lieu qu'après reconstruction complète.
- **Projets**. La recherche filtre les projets sur leur nom, leur description ou
  leur classe. Les aperçus sur ordinateur reprennent les cinq premiers blocs
  dans l’ordre du projet. Les projets vides présentent les deux blocs de départ.
  Sur téléphone, la liste compacte conserve les actions. « Ouvrir » transmet
  l’identifiant serveur à l’éditeur via `/editor/?projet=<id>`.
  « Dupliquer » crée une copie via l’API de création habituelle. Les limites
  et la session de classe s’appliquent aussi à cette copie.
  La vue d’ensemble présente les trois derniers projets modifiés et accueille
  l’utilisateur par son prénom. Les raccourcis de création de l’accueil et de la
  vue d’ensemble placent le focus dans le champ de nom, même avec des projets
  existants. Le tableau de bord retire le paramètre `nouveau=1` de l’adresse
  sans ajouter d’entrée à l’historique.
  Dans Mes projets, ce champ est déplié par défaut pour un compte vide et
  accessible par « + Nouveau projet » sinon. Échap rend le focus à ce bouton.
  À 1 440 px la recherche mesure 758 px et chaque carte 532 px. Sur mobile le
  badge de visibilité suit la description et précède les actions.
- **Profil** : champs groupés en sections — **Identité** (nom affiché, email
  identité Cognito, voir [SPEC-74](74-comptes-cognito-mfa.md)),
  **Facturation** (champ « Nom facturé », colonne `billing_name` existante,
  TVA intracommunautaire le cas échéant) et **Adresse** (adresse de
  facturation). Le nom facturé, quand il est renseigné, est le nom transmis
  au contact Abby et au customer Stripe ; sinon repli sur le nom affiché.
- **Choix d’une offre**. Un lien comme
  `/dashboard/abonnement?plan=maker&periode=annuel` affiche le choix du plan
  et le récapitulatif côte à côte sur ordinateur ou l’un sous l’autre sur mobile.
  Le plan et la période suivent l’URL. Les comptes propriétaires conservent
  leur formule interne et les commandes de paiement restent indisponibles.
- **Abonnement / upgrade** : plan actuel, passage à Maker ou Classe & Pro,
  bascule mensuel/annuel, essai de 14 jours si retenu, annulation et réactivation ;
  paiement et moyens de paiement via Stripe Checkout et le portail client Stripe
  hébergés ([SPEC-77](77-abonnements-stripe-facturation-abby.md)) — aucune carte
  n'est saisie ni stockée chez nous.
- **Factures**. L’historique liste les factures et avoirs du compte.
  Les PDF émis sont téléchargeables ([SPEC-77](77-abonnements-stripe-facturation-abby.md)).
  Le formulaire de facturation enregistre les mêmes champs que le profil.
- **Sécurité**. L’utilisateur peut modifier son mot de passe, gérer le MFA TOTP
  (obligatoire pour les administrateurs) et exporter ses données personnelles.
  Le nouveau mot de passe doit être confirmé localement avant l’envoi.
  Le support traite les demandes de suppression pendant la bêta.
- **Préférences** : thème (clair/système/sombre, cohérent avec le sélecteur de la
  home), suffixe personnalisé du titre réservé Classe & Pro /
  propriétaire ([SPEC-91](91-marque-unique-suffixe-titre-dashboard-ssr.md)),
  langue et notifications si retenues dans les lots ultérieurs. Les trois aperçus
  du thème s’empilent sur mobile. Les critères de compatibilité de l’IA restent
  visibles et le détail de chaque mesure se déplie à la demande.
- **Rendu SSR** (2026-12-20, [SPEC-91](91-marque-unique-suffixe-titre-dashboard-ssr.md)) :
  les données de tous les onglets sont chargées côté serveur, le HTML
  initial contient déjà le contenu de l'onglet, aucun chargement
  visible après l'affichage ; déconnecté redirigé côté serveur.
- **Ma classe** (plan Classe & Pro uniquement) : classes de l'enseignant, codes de
  session temporaires, participants ; invisible et inaccessible pour les autres
  plans. **Projets par classe** : projets des élèves regroupés par classe.
  **Session à plusieurs** (tous plans : Découverte, Maker, Classe & Pro,
  propriétaire) : bouton « Rejoindre une session à plusieurs » visible
  quel que soit le plan, saisie du code enseignant. **Préférences** : cartes de thème
  Clair/Système/Sombre. **Aide / Support** : page aérée, FAQ en accordéons.
  Jamais de cartes imbriquées. Détail : [SPEC-81](81-sessions-classe-plusieurs.md).

### Données et règles métier

- Toutes les données affichées sont filtrées côté serveur par l'identité du jeton
  Cognito (`cognito_sub` → table `users`) ; un identifiant de projet, de facture ou
  de classe appartenant à autrui renvoie une erreur, jamais la donnée.
- Les limites du plan sont appliquées côté serveur à la création (projet, version,
  membre de classe), pas seulement masquées dans l'interface.
- L'export des données et la suppression du compte suivent les règles de rétention
  à préciser dans le lot dashboard (factures légales conservées selon l'obligation
  comptable, projets supprimés ou anonymisés) ; la suppression exige une
  confirmation explicite et, si le MFA est actif, un code TOTP.
- Le modèle de données complet (users, projects, project_versions, subscriptions,
  invoices, classes, class_members…) est dans
  [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md).

### Erreurs et cas limites

- Session expirée : retour à la connexion maison ([SPEC-74](74-comptes-cognito-mfa.md)),
  sans perte des modifications déjà enregistrées côté serveur.
- Abonnement impayé ou expiré : bandeau explicite, retombée Découverte, projets
  cloud conservés en lecture selon les règles de
  [SPEC-73](73-saas-vue-ensemble-plans.md) ; aucun blocage de l'éditeur gratuit.
- Limite de plan atteinte : message nommant la limite et le plan qui la lève,
  lien vers l'upgrade, aucune suppression automatique.

## Contraintes et limites

- Le dashboard client ne contient **aucun** écran d'administration de la plateforme
  (pas de liste d'utilisateurs, pas de KPI globaux, pas de codes promo à créer) :
  tout cela relève de [SPEC-76](76-administration-super-admin.md), et la home ne
  lie jamais vers l'administration.
- Interface dans le thème du produit, visuels exacts uniquement, comme la home en
  ligne ([SPEC-73](73-saas-vue-ensemble-plans.md)).
- L’ouverture d’un projet personnel utilise `/editor/?projet=<id>` après vérification de la session. Le mode de consultation enseignant conserve son parcours distinct.

## Validation

Les tests Vitest des routes serveur contrôlent le cloisonnement par utilisateur, les limites de plan et les refus inter-comptes. Playwright vérifie les onglets, les projets, le passage à l’offre payante avec un double local et les liens vers les factures.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](../adr/0029-separation-dashboard-client-super-admin.md)
