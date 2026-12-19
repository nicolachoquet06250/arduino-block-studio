---
id: "ADR-0031"
titre: "Prix TTC et jours d'essai paramétrés par le propriétaire en base, Checkout Stripe au prix dynamique"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-18"
---

# Prix TTC et jours d'essai paramétrés par le propriétaire en base

> **Amendé le 2026-12-18 par [ADR-0033](0033-prix-stripe-selection-dropdown-admin.md)** :
> la saisie libre des prix et le Checkout en prix dynamique `price_data`
> sont remplacés par la sélection en dropdown des prix actifs listés
> depuis l'API Stripe (ID persisté, Checkout par Price ID, lien
> dashboard Stripe). Le reste de cette décision demeure : jours d'essai
> paramétrables en administration, priorité base > environnement,
> capacité `pricing` propriétaire uniquement, audit, Découverte 0 €.

## Contexte

Les prix proposés (Maker 9 €, Classe & Pro 19 €, annuel −20 %) vivaient dans
`shared/saas/plans.ts`, l'essai dans `NUXT_STRIPE_TRIAL_DAYS` et les montants
réellement facturés dans des Price IDs Stripe en variables d'environnement :
changer un prix exigeait un redéploiement et une resynchronisation manuelle
des secrets, avec risque de divergence affichage/facturation. Nicolas demande
le 2026-12-17 de paramétrer prix TTC et jours d'essai dans l'administration,
en tant que propriétaire.

## Objectifs

Un seul réglage faisant foi partout (home, `/abonnements`, dashboard,
Checkout Stripe), modifiable par le propriétaire seul, sans toucher aux
secrets, avec repli propre quand la base est vide.

## Description

### Décision

```mermaid
flowchart LR
  P[Propriétaire] -->|admin Plans & prix / Paramètres| API[API admin capacité pricing]
  API --> DB[(MySQL plans + platform_settings)]
  DB --> PR[/api/pricing public/]
  PR --> H[Home tarifs + /abonnements]
  DB --> D[Dashboard Mon abonnement]
  DB --> CO[Checkout Stripe price_data TTC + trial_period_days]
  ENV[NUXT_STRIPE_TRIAL_DAYS / valeurs proposées] -.->|secours si base vide| PR
```

- Prix TTC mensuel/annuel des plans payants : colonnes existantes
  `plans.price_monthly_cents` / `price_yearly_cents` (centimes), saisies en
  euros dans l'administration, remise annuelle applicable en un clic.
  Découverte reste à 0 € (refus serveur sinon).
- Jours d'essai : nouvelle table `platform_settings` (ligne unique,
  migration Drizzle `0003`), `trial_days` NULL tant que rien n'est enregistré.
- Priorité documentée : **base > environnement > valeurs proposées**.
  `NUXT_STRIPE_TRIAL_DAYS` (défaut 14) et les prix de `shared/saas/plans.ts`
  ne sont que le secours initial ; un réglage enregistré, même essai à 0,
  fait foi et n'est jamais écrasé par l'environnement ni par le seed.
- Droits : nouvelle capacité `pricing`, propriétaire uniquement, refus
  serveur (403) pour support, finance, super admin non-propriétaire et
  client. Finance/super admin conservent la lecture des plans et des
  réglages. Chaque changement est journalisé (`plan.price.update`,
  `settings.update`, avant/après) dans `audit_log`.
- Stripe : Checkout en **prix dynamique** `price_data`
  (`tax_behavior: inclusive`, montant TTC de la base, `trial_period_days`
  des réglages) au lieu des Price IDs d'environnement. Seule la clé secrète
  Stripe est requise ; les Price IDs ne servent plus qu'au mapping webhook
  des abonnements créés avant cette évolution (les métadonnées
  `plan_code`/`billing_period` portent le mapping des nouveaux).
- Abonnements existants : ils conservent leur prix Stripe jusqu'à un
  changement d'offre ou une nouvelle souscription ; aucun repricing
  silencieux. Le portail Stripe ne propose que le catalogue configuré dans
  Stripe : les changements d'offre au nouveau prix passent par le Checkout
  de l'application.
- Affichage TTC explicite partout (home, abonnements, dashboard, admin,
  CGV brouillon alignées).

### Conséquences

Changer un prix ou l'essai est immédiat et cohérent affichage/facturation,
sans redéploiement ni secret. En contrepartie, chaque Checkout crée un prix
Stripe ad hoc (produit nommé « ArduinoBlock Studio <plan> ») : le catalogue
Stripe ne reflète pas l'historique des prix, la base et l'audit font foi.

### Autres options

- **Créer un nouveau Price Stripe via API à chaque changement** : rejeté,
  exige des droits d'écriture catalogue sur la clé, un produit par plan à
  provisionner et une resynchronisation d'identifiants en base, pour le même
  résultat client que `price_data`.
- **Garder les Price IDs d'environnement** : rejeté, c'est précisément la
  contrainte que Nicolas veut supprimer.
- **Réglages en variables d'environnement modifiables par le pipeline** :
  rejeté, pas d'édition en administration ni d'audit.

## Contraintes et limites

Prix bornés 0–1 000 € TTC, essai 0–90 jours (validation serveur). Base non
configurée ou injoignable : les pages publiques retombent sur les valeurs
proposées + environnement, jamais de 503 sur les tarifs. Le régime de TVA
exact (taux, code Abby) reste à valider par Nicolas avant vente réelle.

## Validation

Unitaires `tests/unit/saasPricing.test.ts` (capacité, priorité, validation,
payload Checkout, persistance mémoire, audit) et e2e E2E-SAAS-21
(propriétaire modifie → API/home/abonnements/dashboard/Checkout dev
reflètent, refus 403 finance/support/cliente, audit, restauration).

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-76](../specifications/76-administration-super-admin.md) ·
[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) ·
`shared/saas/pricing.ts` · `server/utils/pricing.ts` ·
`docs/technique/variables-environnement-saas.md`
