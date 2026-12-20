---
id: "SPEC-75"
titre: "Dashboard client — espace personnel de chaque inscrit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-20"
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

Sections du dashboard client (proposées, routes à fixer dans le lot dashboard) :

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
- **Navigation et footer du dashboard** (2026-12-18) : l'en-tête du dashboard
  ne porte ni lien « Éditeur » ni lien « Documentation » (vignette profil
  seulement ; l'administration, elle, conserve ces liens) et le bas de page
  affiche le footer du site, le même que la home et `/abonnements`
  (`LandingFooter` / `AppFooter`), où Documentation reste présente :
  aucun doublon dans la navigation. Dans ce footer, « Mentions légales »,
  « CGV / CGU » et « Confidentialité » sont placés du côté du lien
  Documentation, à droite (orthographe correcte à l'écran). En mobile,
  ce groupe retourne à la ligne en restant aligné à droite : chaque
  ligne wrappée est collée au bord droit, le retour à la ligne ne
  ramène jamais les liens à gauche (demande Nicolas 2026-12-19,
  capture à l'appui ; desktop inchangé, footer éditeur sans
  Documentation inchangé).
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
- **Projets** : liste des projets cloud de l'utilisateur, création, ouverture dans
  l'éditeur, renommage, duplication, suppression, historique des versions selon le
  plan, partage selon le plan ([SPEC-73](73-saas-vue-ensemble-plans.md)).
- **Profil** : champs groupés en sections — **Identité** (nom affiché, email
  identité Cognito, voir [SPEC-74](74-comptes-cognito-mfa.md)),
  **Facturation** (champ « Nom facturé », colonne `billing_name` existante,
  TVA intracommunautaire le cas échéant) et **Adresse** (adresse de
  facturation). Le nom facturé, quand il est renseigné, est le nom transmis
  au contact Abby et au customer Stripe ; sinon repli sur le nom affiché.
- **Abonnement / upgrade** : plan actuel, passage à Maker ou Classe & Pro,
  bascule mensuel/annuel, essai de 14 jours si retenu, annulation et réactivation ;
  paiement et moyens de paiement via Stripe Checkout et le portail client Stripe
  hébergés ([SPEC-77](77-abonnements-stripe-facturation-abby.md)) — aucune carte
  n'est saisie ni stockée chez nous.
- **Factures** : liste des factures légales Abby de l'utilisateur, téléchargement
  du PDF, avoirs éventuels ([SPEC-77](77-abonnements-stripe-facturation-abby.md)).
- **Sécurité** : activation/désactivation du MFA TOTP (optionnel pour les clients),
  changement de mot de passe, sessions actives et révocation, export des données
  personnelles, suppression du compte.
- **Préférences** : thème (clair/système/sombre, cohérent avec le sélecteur de la
  home), suffixe personnalisé du titre réservé Classe & Pro /
  propriétaire ([SPEC-91](91-marque-unique-suffixe-titre-dashboard-ssr.md)),
  langue et notifications si retenues dans les lots ultérieurs.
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
- Lot 1 : spec proposée, aucun écran n'existe encore ; le squelette Nuxt 4 du lot 1
  ne contient pas le dashboard.

## Validation

Lots ultérieurs : tests Vitest des routes serveur (cloisonnement par utilisateur,
limites de plan, refus inter-comptes) et Playwright des parcours vue d'ensemble,
projets, upgrade vers le Checkout Stripe en mode test, téléchargement de facture
PDF, activation TOTP, export et suppression. Aucun de ces tests n'existe au lot 1.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](../adr/0029-separation-dashboard-client-super-admin.md)
