---
id: "ADR-0026"
titre: "ADR-0026 — Données applicatives MySQL Alwaysdata via Drizzle"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0026 — Données applicatives MySQL Alwaysdata via Drizzle

## Contexte

Le SaaS ([SPEC-73](../specifications/73-saas-vue-ensemble-plans.md)) doit stocker
profils, projets cloud et leur historique, abonnements, factures, classes, codes
promo, feature flags, administrateurs et journal d'audit. Cognito ne stocke que
l'identité ([ADR-0025](0025-cognito-eu-west-3-mfa-groupes.md)). Nicolas a décidé le
2026-12-16 : **MySQL chez Alwaysdata**, accédé via **Drizzle**. Aucune base n'existe
encore au lot 1 ; cette ADR fixe le choix et le modèle de données cible, référencé
par SPEC-73 à SPEC-78 et ADR-0027 à ADR-0029.

## Objectifs

Une base relationnelle hébergée au même endroit que le site Node
([ADR-0028](0028-deploiement-alwaysdata-output-racine.md)), un schéma typé en
TypeScript, des migrations versionnées qui bloquent le déploiement en cas d'échec.

## Description

### Décision constatée

- **MySQL Alwaysdata** pour toutes les données applicatives ; connexion par la
  variable `DATABASE_URL` (nom seulement, voir
  [SPEC-78](../specifications/78-deploiement-alwaysdata.md)).
- **Drizzle** comme couche d'accès et de schéma typé ; **migrations versionnées**
  dans le dépôt, appliquées par le pipeline avant le transfert du build ;
  **déploiement bloqué si une migration échoue**
  ([SPEC-78](../specifications/78-deploiement-alwaysdata.md)).
- Le lien identité ↔ données est `users.cognito_sub` (unique) ; aucun mot de passe
  en base.
- Les correspondances externes sont stockées explicitement pour l'idempotence :
  `subscriptions.stripe_subscription_id`, `invoices.stripe_invoice_id` →
  `invoices.abby_invoice_id` ([ADR-0027](0027-stripe-billing-facturation-abby.md)).

### Modèle de données cible (proposé, lots ultérieurs)

Tous les champs prévus des tables du SaaS. Les types exacts MySQL et les index
seront fixés par le schéma Drizzle du lot données ; les noms de tables et de champs
ci-dessous font foi pour les autres specs/ADR.

```mermaid
erDiagram
    users ||--o{ projects : "possède"
    users ||--o{ subscriptions : "souscrit"
    users ||--o{ invoices : "reçoit"
    users ||--o{ classes : "enseigne"
    users ||--o{ class_members : "membre"
    users ||--o| super_admins : "peut être"
    users ||--o{ audit_log : "acteur"
    plans ||--o{ subscriptions : "détermine"
    projects ||--o{ project_versions : "historique"
    classes ||--o{ class_members : "regroupe"
    subscriptions ||--o{ invoices : "génère"
    invoices ||--o{ invoices : "avoir de"

    users {
        bigint id PK
        string cognito_sub UK "lien identité Cognito"
        string email UK
        string display_name
        string billing_name "coordonnées facturation Abby"
        string billing_address
        varchar(190) billing_address_line2 "NULL"
        varchar(20) billing_postal_code "NULL"
        varchar(100) billing_city "NULL"
        varchar(100) billing_state "NULL"
        varchar(2) billing_country "FR obligatoire"
        varchar(100) stripe_address_fields "NULL"
        string billing_vat_number "nullable"
        string abby_contact_id "nullable, contact Abby réutilisé"
        text stripe_customer_draft "NULL"
        varchar(36) stripe_billing_revision "NULL"
        json stripe_tax_ids "NULL"
        boolean stripe_address_managed
        string stripe_customer_id "nullable"
        string theme_preference "clair, systeme, sombre"
        string status "actif, suspendu, supprime"
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }
    plans {
        bigint id PK
        string code UK "decouverte, maker, classe_pro"
        string name
        int price_monthly_cents
        int price_yearly_cents "annuel -20 pour cent"
        string stripe_product_id "nullable, mode test d abord"
        string stripe_price_monthly_id "nullable"
        string stripe_price_yearly_id "nullable"
        int max_cloud_projects "nullable = illimité, à fixer"
        int max_history_versions "nullable, à fixer"
        boolean sharing_enabled
        boolean classes_enabled
        boolean priority_support
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    projects {
        bigint id PK
        bigint owner_user_id FK
        string name
        text description "nullable"
        string visibility "prive, partage_lecture, classe"
        bigint class_id FK "nullable"
        json blocks "arbre de blocs courant"
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }
    project_versions {
        bigint id PK
        bigint project_id FK
        bigint author_user_id FK
        int version_number
        json blocks "instantané de l arbre de blocs"
        string label "nullable"
        datetime created_at
    }
    subscriptions {
        bigint id PK
        bigint user_id FK
        bigint plan_id FK
        string stripe_subscription_id UK "nullable pour Découverte"
        string status "essai, actif, impaye, annulation_programmee, expire"
        string billing_period "mensuel, annuel"
        datetime trial_ends_at "nullable, essai 14 jours envisagé"
        datetime current_period_start
        datetime current_period_end
        datetime cancel_at "nullable"
        datetime canceled_at "nullable"
        datetime created_at
        datetime updated_at
    }
    invoices {
        bigint id PK
        bigint user_id FK
        bigint subscription_id FK "nullable"
        string stripe_invoice_id UK "idempotence webhook"
        string abby_invoice_id UK "nullable tant que non émise"
        string kind "facture, avoir"
        bigint credit_for_invoice_id FK "nullable, facture d origine de l avoir"
        string status "en_attente, emise, envoyee, rapprochee, echec"
        int amount_cents
        string currency
        string vat_code "selon régime, à confirmer"
        string pdf_url "nullable, PDF Abby"
        datetime issued_at "nullable"
        datetime paid_at "nullable"
        datetime created_at
        datetime updated_at
    }
    promo_codes {
        bigint id PK
        string code UK
        string stripe_promotion_code_id "nullable"
        string stripe_coupon_id "nullable"
        int percent_off "nullable"
        int amount_off_cents "nullable"
        bigint plan_id FK "nullable = tous plans"
        int max_redemptions "nullable"
        int times_redeemed
        datetime expires_at "nullable"
        boolean is_active
        bigint created_by_user_id FK
        datetime created_at
        datetime updated_at
    }
    feature_flags {
        bigint id PK
        string key UK
        string description
        boolean enabled_globally
        string enabled_for_plans "codes de plans, nullable"
        bigint updated_by_user_id FK
        datetime created_at
        datetime updated_at
    }
    classes {
        bigint id PK
        bigint owner_user_id FK "enseignant, plan Classe et Pro"
        string name
        string join_code UK
        datetime created_at
        datetime updated_at
        datetime deleted_at "nullable"
    }
    class_members {
        bigint id PK
        bigint class_id FK
        bigint user_id FK
        string role "eleve, enseignant"
        string status "invite, actif, retire"
        datetime joined_at "nullable"
        datetime created_at
        datetime updated_at
    }
    super_admins {
        bigint id PK
        bigint user_id FK UK
        string role "proprietaire, super_admin, support, finance"
        boolean is_owner "Nicolas, non révocable"
        bigint designated_by_user_id FK "nullable pour le propriétaire"
        datetime designated_at
        datetime revoked_at "nullable"
        datetime created_at
        datetime updated_at
    }
    audit_log {
        bigint id PK
        bigint actor_user_id FK
        string actor_role
        string action
        string target_type "nullable"
        string target_id "nullable"
        json detail "nullable"
        datetime created_at
    }
```

### Conséquences

- Schéma et requêtes typés de bout en bout avec le reste du code TypeScript ;
  les migrations sont relues comme du code et rejouables.
- Une migration en échec bloque le déploiement : l'ancienne version continue de
  servir sur l'ancien schéma, pas d'état intermédiaire en production.
- Les plafonds chiffrés des plans (`max_cloud_projects`, `max_history_versions`)
  restent à fixer par Nicolas avant le lot abonnements ; le modèle les prévoit
  sans les figer ([SPEC-73](../specifications/73-saas-vue-ensemble-plans.md)).
- Clés étrangères et index (migration `0002_cles-etrangeres-index`, 2026-12-17) :
  18 FK entre les 12 tables, `ON UPDATE CASCADE` partout. `ON DELETE CASCADE`
  pour les données possédées (classes/projets de l'utilisateur, versions d'un
  projet, membres d'une classe, ligne super admin) ; `RESTRICT` pour
  l'historique qui doit survivre (abonnements, factures, journal d'audit,
  auteur de version, créateur de code promo, plan d'un abonnement) ; `SET NULL`
  pour les liens optionnels (projet→classe, facture→abonnement/avoir d'origine,
  code promo→plan, désignant d'un super admin, auteur de feature flag). Les
  suppressions applicatives restent en soft-delete (`deleted_at`) : les FK
  protègent l'intégrité sans casser l'historique légal. Index secondaires sur
  les colonnes de liaison et de recherche (propriétaire, utilisateur+statut,
  file de reprise Abby, cible d'audit) et unicité composite
  (classe, membre) et (projet, numéro de version).
- Sauvegardes et restauration MySQL Alwaysdata : procédure à documenter au lot
  données/déploiement.

### Autres options

- PostgreSQL : écarté — Nicolas a retenu MySQL Alwaysdata, cohérent avec
  l'hébergement du site Node au même endroit.
- Base hébergée ailleurs (service managé externe) : écarté — latence, coûts et
  secrets supplémentaires alors qu'Alwaysdata fournit MySQL à côté du site.
- ORM autre que Drizzle, ou SQL brut seul : écarté — Drizzle donne schéma typé et
  migrations versionnées sans couche d'abstraction lourde.

## Contraintes et limites

Décision adoptée le 2026-12-16, implémentation en lots ultérieurs : ni base, ni
schéma Drizzle, ni migration n'existent au lot 1. Le diagramme est le modèle cible ;
toute évolution de table ou de champ met à jour cette ADR dans le même lot que le
code.

## Validation

Lot données : migrations appliquées sur une base de test, tests Vitest des accès
(cloisonnement par utilisateur, idempotence des factures, journal d'audit),
déploiement bloqué sur migration volontairement en échec. Aucune de ces
validations au lot 1.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-75 — Dashboard client](../specifications/75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](../specifications/76-administration-super-admin.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](../specifications/77-abonnements-stripe-facturation-abby.md) ·
[SPEC-78 — Déploiement Alwaysdata](../specifications/78-deploiement-alwaysdata.md) ·
[ADR-0025 — Cognito eu-west-3 + MFA + groupes](0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0027 — Stripe Billing + facturation Abby](0027-stripe-billing-facturation-abby.md) ·
[ADR-0028 — Déploiement Alwaysdata](0028-deploiement-alwaysdata-output-racine.md)
