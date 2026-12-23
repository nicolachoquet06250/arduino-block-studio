---
id: "SPEC-73"
titre: "SaaS ArduinoBlock Studio — vue d'ensemble, plans et cœur gratuit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# SaaS ArduinoBlock Studio — vue d'ensemble, plans et cœur gratuit

## Contexte

ArduinoBlock Studio associe un éditeur dans le navigateur à une application Nuxt 4 avec API Nitro. Le visiteur peut essayer l’éditeur sans inscription. Le compte gratuit active les fonctions qui nécessitent une session.

## Objectifs

- Distinguer les droits de la démo, des abonnés et du propriétaire.
- Relier les offres affichées aux plafonds applicables et aux contrôles du serveur.

## Description

### Comportement

- **Démo sans compte**. Les blocs, le câblage, la simulation et le débogage pas à pas fonctionnent en mémoire. Le C++ reste consultable avec la correspondance des blocs. L’interface désactive la sélection et la copie du code, les exports de projet et de câblage, le téléchargement du sketch et les échanges avec une carte réelle. Ces contrôles ne garantissent pas la confidentialité du code affiché.
- **Compte gratuit Découverte**. La session active la sauvegarde locale, un quota cloud, l’export du sketch, la compilation AVR dans le navigateur et les fonctions USB dans un navigateur compatible.
- **Offres payantes**. Maker ajoute notamment l’import de sketches et le partage. Classe & Pro ajoute la gestion des classes.

- La home publique présente les offres et renvoie vers l'inscription et l'éditeur ;
  elle ne lie **jamais** vers l'administration super admin (voir
  [SPEC-76](76-administration-super-admin.md) et
  [ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md)).
- Chaque inscrit dispose d'un dashboard client limité à ses propres données
  ([SPEC-75](75-dashboard-client.md)), strictement distinct de l'administration
  super admin ([SPEC-76](76-administration-super-admin.md)).
- Les comptes sont gérés par Amazon Cognito en région eu-west-3 (Paris), avec une
  interface maison dans le thème du produit ([SPEC-74](74-comptes-cognito-mfa.md),
  [ADR-0025](../adr/0025-cognito-eu-west-3-mfa-groupes.md)).
- Les abonnements sont encaissés par Stripe Billing, d'abord en mode test ; les
  factures légales sont émises via l'API REST Abby
  ([SPEC-77](77-abonnements-stripe-facturation-abby.md),
  [ADR-0027](../adr/0027-stripe-billing-facturation-abby.md)).
- Les données applicatives vivent dans MySQL hébergé chez Alwaysdata, accédé via
  Drizzle ([ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)) ; l'application
  Nuxt 4 full-stack est déployée sur un site Node Alwaysdata dédié
  ([SPEC-78](78-deploiement-alwaysdata.md),
  [ADR-0028](../adr/0028-deploiement-alwaysdata-output-racine.md)).

### Compte propriétaire (décision Nicolas, 2026-12-17)

Le propriétaire, reconnu par `NUXT_SAAS_OWNER_EMAIL`, ne paie pas son propre
service : à chaque connexion, il reçoit automatiquement le plan le plus élevé
(Classe & Pro) en **abonnement interne gratuit** (`billingPeriod: interne`,
aucun identifiant Stripe, aucune facture Abby), de façon idempotente. Aucune
limite de plan ne lui est appliquée côté serveur (projets cloud, classes,
partage, historique), même si les plafonds du plan sont modifiés en base ; le
dashboard affiche « propriétaire, abonnement interne gratuit, sans limites »
sans bouton de paiement ni portail Stripe, et les routes checkout/portail lui
sont refusées. L'abonnement interne est exclu du MRR et des compteurs
d'abonnements payants de l'administration. Si le propriétaire avait déjà un
abonnement Stripe réel, celui-ci n'est **pas écrasé** : il reste la source de
vérité tant qu'il existe, les limites restant contournées pour le
propriétaire. Les super admins désignés non propriétaires ne bénéficient pas
de ce plan interne. La reconnaissance propriétaire repose sur la ligne
`super_admins` non révoquée (`role = 'proprietaire'` ou `is_owner` vrai,
indépendamment du type renvoyé par le driver MySQL) ou sur l'email
propriétaire normalisé ; tous les endpoints qui exposent le plan
(`/api/auth/session`, `/api/me/overview`, `/api/me/subscription`) appliquent
le même override Classe & Pro, donc le sous-titre du dashboard affiche
« Plan Classe & Pro · propriétaire ». Un identifiant Stripe résiduel sur un
abonnement Découverte ou annulé ne bloque pas la bascule interne ; seul un
plan payant Stripe actif du propriétaire est préservé. L'écran
« Mon abonnement » garde en état propriétaire l'apparence du visuel de
référence (toggle Mensuel/Annuel, trois cartes d'offres avec Classe & Pro
mise en avant « Plan actuel — propriétaire », note et lien), sans bouton
payer ni portail Stripe.

### Architecture du service

```mermaid
flowchart TB
    subgraph Navigateur
        HOME["Home publique<br/>(visuels exacts du produit)"]
        EDITOR["Éditeur de blocs client-only<br/>WASM et Web Serial avec compte"]
        DASH["Dashboard client<br/>(ses propres données)"]
        ADMIN["Administration super admin<br/>(jamais liée depuis la home)"]
    end
    subgraph Serveur["Nuxt 4 full-stack (Alwaysdata, site Node dédié)"]
        API["Routes serveur Nuxt<br/>vérification des droits côté serveur"]
    end
    COGNITO["Amazon Cognito eu-west-3<br/>identité, MFA TOTP, groupes"]
    MYSQL[("MySQL Alwaysdata<br/>via Drizzle")]
    STRIPE["Stripe Billing (mode test d'abord)<br/>Checkout hébergé, portail client, webhooks signés"]
    ABBY["API REST Abby<br/>factures légales, avoirs, PDF"]

    HOME --> EDITOR
    HOME --> DASH
    DASH --> API
    ADMIN --> API
    EDITOR --> API
    API --> COGNITO
    API --> MYSQL
    API --> STRIPE
    STRIPE -->|"webhook invoice.paid signé"| API
    API --> ABBY
```

### Données et règles métier

Tarifs TTC de secours avant application des réglages du propriétaire.

| Plan | Mensuel | Annuel (−20 %) | Public visé |
|---|---|---|---|
| Découverte | 0 € | 0 € | Découverte, usage occasionnel |
| Maker | 9 €/mois | 7,20 €/mois facturé annuellement | Maker régulier |
| Classe & Pro | 19 €/mois | 15,20 €/mois facturé annuellement | Enseignants, classes, pros |

| Capacité | Démo | Découverte | Maker | Classe & Pro |
|---|---|---|---|---|
| Blocs, câblage, simulation, débogage | Oui | Oui | Oui | Oui |
| Sauvegarde locale et export du sketch | Non | Oui | Oui | Oui |
| Compilation, téléversement, série USB et graphique | Non | Oui | Oui | Oui |
| Projets cloud par défaut | Aucun | 3 | Illimités | Illimités |
| Plafond de versions prévu par le plan | Aucun | 5 | Illimité | Illimité |
| Import de fichiers .ino et .hex, partage | Non | Non | Oui | Oui |
| Classes | Non | Non | Non | Oui |
| Support prioritaire | Non | Non | Oui | Oui |

Le plafond de versions décrit le plan. La synchronisation de l’éditeur conserve la dernière copie et ne crée pas de versions restaurables ([ADR-0030](../adr/0030-synchronisation-cloud-local-first.md)).

- Le plan effectif d'un utilisateur est déterminé côté serveur à partir de son
  abonnement en base (voir le modèle de données complet dans
  [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)), jamais à partir d'une
  valeur envoyée par le navigateur.
- En cas d'expiration ou d'annulation d'un abonnement payant, l'utilisateur retombe
  sur Découverte : le cœur gratuit reste accessible et ses projets cloud ne sont pas
  supprimés d'office (règles de rétention à préciser dans le lot abonnements).

### Erreurs et cas limites

- L’accès direct à `/editor/` applique les mêmes droits que le lien de démonstration. La session détermine les droits, indépendamment de `demo=1` ([ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md)).
- Si la session initiale ne peut pas être vérifiée, la démo laisse les projets enregistrés sur l’appareil intacts. Une panne de synchronisation après connexion conserve la copie locale ([SPEC-79](79-editeur-cloud-synchronisation.md)).

### Prix TTC et essai paramétrés par le propriétaire (2026-12-17, ADR-0031)

Les prix TTC des plans payants et le nombre de jours d'essai se règlent dans
l'administration (propriétaire uniquement) et sont persistés en base
(`plans`, `platform_settings`). Priorité : base > variables d'environnement
> valeurs proposées ci-dessus, qui ne sont plus que le secours initial.
Home, `/abonnements`, dashboard et Checkout Stripe lisent le même réglage
(`/api/pricing`, prix Stripe dynamique TTC) ; un abonnement en cours
conserve son prix jusqu'à un changement d'offre ou une nouvelle
souscription. Détail : [ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md).

### Home/tarifs connectée, essai unique, comparatif fusionné (2026-12-18, ADR-0035)

Nav connectée sans lien « Mon espace » (vignette pseudo, home,
`/abonnements`, dashboard/admin) ; bouton du plan en cours désactivé
dans les cartes prix (« Plan actuel », propriétaire inclus) ; essai
gratuit unique par compte, consommé dès l'activation et jamais
redonné au changement de plan payant, à l'annulation anticipée ou au
retour après annulation ; comparatif détaillé fusionné dans les
cartes, fonctionnalités dérivées des plafonds/droits réels exposés
par `/api/pricing` (Découverte : 3 projets cloud, historique
5 versions ; Maker : historique illimité, support prioritaire).

## Contraintes et limites

L’API contrôle les opérations cloud. Web Serial requiert un navigateur compatible et l’autorisation d’accéder au port. L’activation des services externes dépend de la configuration de l’environnement.

## Validation

Comparer les droits de chaque plan dans [les tests unitaires](../../tests/unit/editorRights.test.ts) et vérifier les restrictions de [l’éditeur en démo](../../tests/components/editorDemo.test.ts). Contrôler que les prix de l’accueil et du dashboard correspondent à `/api/pricing` pour la même configuration.

## Références

[SPEC-68 — Landing page](68-landing-page.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[SPEC-78 — Déploiement Alwaysdata](78-deploiement-alwaysdata.md) ·
[ADR-0024 — Nuxt 4 full-stack](../adr/0024-nuxt4-full-stack-saas.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](../adr/0029-separation-dashboard-client-super-admin.md) ·
[Droits de l’éditeur](../../shared/saas/editorRights.ts) · [Plans](../../shared/saas/plans.ts)
