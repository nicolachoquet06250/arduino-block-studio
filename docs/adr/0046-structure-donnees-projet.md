---
id: "ADR-0046"
titre: "Modèle relationnel MySQL d’ArduinoBlock Studio"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-23"
---

# Modèle relationnel MySQL d’ArduinoBlock Studio

## Contexte

Un même compte peut gérer son profil, rejoindre une classe, posséder des
projets et payer un abonnement. Une personne peut aussi recevoir un rôle
d’administration. La base doit distinguer ces relations pour que la fin
d’une session de classe ou la révocation d’un rôle préserve le compte.

## Objectifs

- Identifier les tables qui portent le profil et les droits associés au compte.
- Rendre vérifiables les cardinalités, les contraintes d’unicité et les effets d’une suppression.
- Distinguer les relations garanties par MySQL des rapprochements effectués par le code.

## Description

### Décision

Utiliser `users.id` comme clé interne commune. Conserver les attributs du
profil dans `users` et rattacher les rôles, participations, abonnements et
projets par clés étrangères. Cette séparation permet à un utilisateur
d’appartenir à plusieurs classes et de conserver son historique de
facturation quand il change de formule. Une colonne de rôle unique dans
`users` confondrait les responsabilités propres à chaque classe et les
privilèges de la plateforme.

### Schéma physique MySQL

Le diagramme reprend les **19 tables, 220 colonnes et 30 clés étrangères**
du schéma Drizzle après la migration `0014`. Chaque liaison porte le nom de
la colonne qui référence la clé primaire de la table parente.

- `PK`, `FK` et `UK` désignent une clé primaire, étrangère ou unique sur une colonne.
- `NULL` indique une colonne facultative. Toutes les autres sont obligatoires.
- Le cercle indique un minimum de zéro, le trait une unité et la patte d’oie plusieurs lignes possibles.
- Les traits pointillés représentent des clés étrangères hors clé primaire. La mention `ON DELETE` précise l’effet d’une suppression physique.

```mermaid
erDiagram
    direction LR
    users {
        bigint id PK
        varchar(64) cognito_sub UK
        varchar(255) email UK
        varchar(120) display_name
        varchar(190) billing_name "NULL"
        text billing_address "NULL"
        varchar(190) billing_address_line2 "NULL"
        varchar(20) billing_postal_code "NULL"
        varchar(100) billing_city "NULL"
        varchar(100) billing_state "NULL"
        varchar(2) billing_country "FR obligatoire"
        varchar(100) stripe_address_fields "NULL"
        varchar(64) billing_vat_number "NULL"
        varchar(64) abby_contact_id "NULL"
        varchar(64) abby_vat_hash "NULL"
        text stripe_customer_draft "NULL"
        varchar(36) stripe_billing_revision "NULL"
        json stripe_tax_ids "NULL"
        boolean stripe_address_managed
        varchar(64) stripe_customer_id "NULL"
        varchar(16) theme_preference
        varchar(40) title_suffix "NULL"
        datetime trial_consumed_at "NULL"
        varchar(32) trial_plan_code "NULL"
        varchar(16) status
        varchar(500) suspension_reason "NULL"
        datetime suspended_at "NULL"
        datetime suspended_until "NULL"
        datetime created_at
        datetime updated_at
        datetime deleted_at "NULL"
    }
    super_admins {
        bigint id PK
        bigint user_id FK, UK "ON DELETE CASCADE"
        varchar(24) role
        boolean is_owner
        bigint designated_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime designated_at
        datetime revoked_at "NULL"
        datetime created_at
        datetime updated_at
    }
    audit_log {
        bigint id PK
        bigint actor_user_id FK "ON DELETE RESTRICT"
        varchar(24) actor_role
        varchar(96) action
        varchar(48) target_type "NULL"
        varchar(64) target_id "NULL"
        json detail "NULL"
        datetime created_at
    }
    platform_settings {
        bigint id PK
        int trial_days "NULL"
        bigint updated_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime created_at
        datetime updated_at
    }
    feature_flags {
        bigint id PK
        varchar(96) key UK
        varchar(255) description
        boolean enabled_globally
        varchar(255) enabled_for_plans "NULL"
        bigint updated_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime created_at
        datetime updated_at
    }
    classes {
        bigint id PK
        bigint owner_user_id FK "ON DELETE CASCADE"
        varchar(120) name
        varchar(32) join_code UK
        datetime created_at
        datetime updated_at
        datetime deleted_at "NULL"
    }
    class_members {
        bigint id PK
        bigint class_id FK "ON DELETE CASCADE"
        bigint user_id FK "ON DELETE CASCADE"
        varchar(16) role
        varchar(16) status
        datetime joined_at "NULL"
        datetime created_at
        datetime updated_at
    }
    class_sessions {
        bigint id PK
        bigint class_id FK "ON DELETE CASCADE"
        bigint created_by_user_id FK "ON DELETE CASCADE"
        varchar(64) code_hash UK
        varchar(4) code_last4
        varchar(16) status
        datetime expires_at
        datetime activated_at "NULL"
        datetime deactivated_at "NULL"
        datetime created_at
        datetime updated_at
    }
    class_session_participants {
        bigint id PK
        bigint session_id FK "ON DELETE CASCADE"
        bigint class_id FK "ON DELETE CASCADE"
        bigint user_id FK "ON DELETE CASCADE"
        datetime joined_at
        datetime left_at "NULL"
        datetime created_at
        datetime updated_at
    }
    projects {
        bigint id PK
        bigint owner_user_id FK "ON DELETE CASCADE"
        varchar(160) name
        text description "NULL"
        varchar(24) visibility
        bigint class_id FK "NULL / ON DELETE SET NULL"
        bigint class_session_id FK "NULL / ON DELETE SET NULL"
        json blocks "NULL"
        datetime created_at
        datetime updated_at
        datetime deleted_at "NULL"
    }
    project_versions {
        bigint id PK
        bigint project_id FK "ON DELETE CASCADE"
        bigint author_user_id FK "ON DELETE RESTRICT"
        int version_number
        json blocks "NULL"
        varchar(160) label "NULL"
        datetime created_at
    }
    plans {
        bigint id PK
        varchar(32) code UK
        varchar(80) name
        int price_monthly_cents
        int price_yearly_cents
        varchar(64) stripe_product_id "NULL"
        varchar(64) stripe_price_monthly_id "NULL"
        varchar(64) stripe_price_yearly_id "NULL"
        int max_cloud_projects "NULL"
        int max_history_versions "NULL"
        boolean sharing_enabled
        boolean classes_enabled
        boolean priority_support
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    subscriptions {
        bigint id PK
        bigint user_id FK "ON DELETE RESTRICT"
        bigint plan_id FK "ON DELETE RESTRICT"
        varchar(64) stripe_subscription_id UK "NULL"
        varchar(32) status
        varchar(16) billing_period
        datetime trial_ends_at "NULL"
        datetime current_period_start "NULL"
        datetime current_period_end "NULL"
        datetime cancel_at "NULL"
        datetime canceled_at "NULL"
        datetime created_at
        datetime updated_at
    }
    invoices {
        bigint id PK
        bigint user_id FK "ON DELETE RESTRICT"
        bigint subscription_id FK "NULL / ON DELETE SET NULL"
        varchar(64) stripe_invoice_id UK "NULL"
        int gross_cents "NULL"
        varchar(50) discount_label "NULL"
        varchar(190) invoice_label "NULL"
        varchar(64) abby_draft_id UK "NULL"
        varchar(64) abby_invoice_id UK "NULL"
        varchar(16) kind
        bigint credit_for_invoice_id FK "NULL / ON DELETE SET NULL"
        varchar(24) status
        int amount_cents
        varchar(8) currency
        varchar(32) vat_code "NULL"
        varchar(512) pdf_url "NULL"
        varchar(64) stripe_charge_id "NULL"
        varchar(64) stripe_refund_id UK "NULL"
        int abby_attempts
        text abby_last_error "NULL"
        datetime next_retry_at "NULL"
        datetime issued_at "NULL"
        datetime paid_at "NULL"
        datetime created_at
        datetime updated_at
    }
    promo_codes {
        bigint id PK
        varchar(64) code UK
        varchar(64) stripe_promotion_code_id "NULL"
        varchar(64) stripe_coupon_id "NULL"
        int percent_off "NULL"
        int amount_off_cents "NULL"
        bigint plan_id FK "NULL / ON DELETE SET NULL"
        int max_redemptions "NULL"
        int times_redeemed
        datetime expires_at "NULL"
        boolean is_active
        bigint assigned_user_id FK "NULL / ON DELETE SET NULL"
        datetime cancelled_at "NULL"
        boolean stripe_active "NULL"
        datetime stripe_synced_at "NULL"
        text stripe_sync_error "NULL"
        bigint created_by_user_id FK "ON DELETE RESTRICT"
        datetime created_at
        datetime updated_at
    }
    legal_pages {
        bigint id PK
        varchar(48) slug UK
        varchar(160) title
        varchar(300) subtitle
        varchar(160) draft_title
        varchar(300) draft_subtitle
        mediumtext draft_markdown
        mediumtext published_markdown
        int version
        datetime published_at "NULL"
        bigint updated_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime created_at
        datetime updated_at
    }
    legal_page_versions {
        bigint id PK
        varchar(48) slug
        int version
        varchar(160) title
        varchar(300) subtitle
        mediumtext markdown
        datetime published_at
        bigint published_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime created_at
    }
    legal_page_images {
        bigint id PK
        varchar(190) filename
        varchar(64) mime_type
        int size_bytes
        varchar(300) alt_text
        mediumblob data
        bigint uploaded_by_user_id FK "NULL / ON DELETE SET NULL"
        datetime created_at
    }
    legal_acceptances {
        bigint id PK
        bigint user_id FK "ON DELETE RESTRICT"
        varchar(48) slug
        int legal_version
        varchar(32) plan_code "NULL"
        varchar(16) billing_period "NULL"
        varchar(128) checkout_session_id "NULL"
        datetime accepted_at
        datetime created_at
    }

    users ||..o| super_admins : "user_id"
    users |o..o{ super_admins : "designated_by_user_id"
    users ||..o{ audit_log : "actor_user_id"
    users |o..o{ platform_settings : "updated_by_user_id"
    users |o..o{ feature_flags : "updated_by_user_id"
    users ||..o{ classes : "owner_user_id"
    classes ||..o{ class_members : "class_id"
    users ||..o{ class_members : "user_id"
    classes ||..o{ class_sessions : "class_id"
    users ||..o{ class_sessions : "created_by_user_id"
    class_sessions ||..o{ class_session_participants : "session_id"
    classes ||..o{ class_session_participants : "class_id"
    users ||..o{ class_session_participants : "user_id"
    users ||..o{ projects : "owner_user_id"
    classes |o..o{ projects : "class_id"
    class_sessions |o..o{ projects : "class_session_id"
    projects ||..o{ project_versions : "project_id"
    users ||..o{ project_versions : "author_user_id"
    users ||..o{ subscriptions : "user_id"
    plans ||..o{ subscriptions : "plan_id"
    users ||..o{ invoices : "user_id"
    subscriptions |o..o{ invoices : "subscription_id"
    invoices |o..o{ invoices : "credit_for_invoice_id"
    plans |o..o{ promo_codes : "plan_id"
    users |o..o{ promo_codes : "assigned_user_id"
    users ||..o{ promo_codes : "created_by_user_id"
    users |o..o{ legal_pages : "updated_by_user_id"
    users |o..o{ legal_page_versions : "published_by_user_id"
    users |o..o{ legal_page_images : "uploaded_by_user_id"
    users ||..o{ legal_acceptances : "user_id"
```

### Profil et administration

Il n’existe pas de table `profiles`. Un profil correspond à une ligne de
`users`. Les identifiants `cognito_sub` et `email` sont chacun uniques.

| Données du compte | Colonnes de `users` |
| --- | --- |
| Identité | `id`, `cognito_sub`, `email`, `display_name` |
| Préférences | `theme_preference`, `title_suffix` |
| Coordonnées de facturation | `billing_name`, `billing_address`, `billing_address_line2`, `billing_postal_code`, `billing_city`, `billing_state`, `billing_country`, `billing_vat_number` |
| Références externes | `stripe_customer_id`, `abby_contact_id`, `abby_vat_hash` |
| Essai consommé | `trial_consumed_at`, `trial_plan_code` |
| Modération | `status`, `suspension_reason`, `suspended_at`, `suspended_until` |
| Cycle de vie | `created_at`, `updated_at`, `deleted_at` |

La contrainte unique sur `super_admins.user_id` autorise au plus une ligne
d’administration par compte. `designated_by_user_id` désigne la personne
qui a attribué le rôle. `revoked_at` permet d’en conserver la révocation.
Le serveur vérifie la concordance du rôle et du groupe Cognito, avec un
traitement particulier pour le propriétaire et le mode de développement.

### Lecture par domaine

| Domaine | Relations et contraintes |
| --- | --- |
| Classes | `classes.owner_user_id` identifie le propriétaire. `class_members` associe un compte à une classe avec son rôle et son statut. Le couple `(class_id, user_id)` est unique. |
| Sessions | `class_sessions` enregistre le créateur et la durée de validité du code. `class_session_participants` conserve les heures d’entrée et de sortie. Le couple `(session_id, user_id)` est unique. |
| Projets | `projects` impose un propriétaire et accepte une classe et une session facultatives. `blocks` est une colonne JSON. Dans `project_versions`, le couple `(project_id, version_number)` est unique et l’auteur est identifié séparément. |
| Abonnements | Chaque ligne de `subscriptions` relie un compte à une formule de `plans`. Un code de `promo_codes` peut cibler un compte et une formule. Le créateur du code est obligatoire. |
| Factures | Chaque ligne de `invoices` appartient à un compte. Le lien avec l’abonnement est facultatif. Un avoir peut référencer la facture d’origine dans la même table via `credit_for_invoice_id`. |
| Paramètres et audit | `platform_settings` contient la durée d’essai. `feature_flags` porte l’activation globale ou par formule. `audit_log` référence l’acteur et conserve son rôle au moment de l’action. |
| Documents légaux | `legal_pages` contient le brouillon et le contenu publié. `legal_page_images` stocke les images. `legal_page_versions` impose l’unicité de `(slug, version)`. `legal_acceptances` enregistre le compte, le texte accepté par son identifiant et sa version, et la date. |

## Contraintes et limites

- La suppression physique d’une classe efface ses adhésions et ses sessions.
  Les projets associés survivent avec les références correspondantes à `NULL`.
  Une mise à jour de `deleted_at` ne déclenche aucune cascade.
- Une facture liée à un compte empêche sa suppression physique via `RESTRICT`.
  La suppression du compte ne peut donc pas servir de mécanisme général de purge.
- `legal_acceptances.(slug, legal_version)` permet de retrouver une version publiée
  par ses valeurs. MySQL ne garantit pas cette correspondance par une clé étrangère.
  Il en va de même pour la cible polymorphe de `audit_log` et les identifiants externes.
- L’existence de `project_versions` décrit une capacité du schéma. La synchronisation
  actuelle écrit le document dans `projects.blocks` sans alimenter cet historique.

## Validation

Comparer les tables, les types, la nullabilité, les clés et les règles de
suppression avec le schéma Drizzle et l’instantané de la migration `0014`.
Vérifier le rendu du bloc Mermaid et exécuter
`npx vitest run tests/unit/saas*.test.ts tests/unit/projects.test.ts`
pour contrôler les comportements applicatifs associés.

## Références

- [Schéma Drizzle](../../server/db/schema.ts) et [instantané MySQL 0014](../../server/db/migrations/meta/0014_snapshot.json)
- [Profil](../../shared/saas/profile.ts), [permissions](../../shared/saas/permissions.ts) et [session](../../server/utils/session.ts)
- [ADR-0026 — MySQL et Drizzle](0026-mysql-alwaysdata-drizzle.md), [ADR-0030 — Synchronisation](0030-synchronisation-cloud-local-first.md) et [ADR-0043 — Rôles Cognito](0043-synchronisation-roles-groupes-cognito-sigv4.md)
