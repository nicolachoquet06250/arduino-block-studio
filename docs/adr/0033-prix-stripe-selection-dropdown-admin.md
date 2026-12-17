---
id: "ADR-0033"
titre: "Prix Stripe listés depuis l'API et sélectionnés en dropdown en administration"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-18"
---

# Prix Stripe sélectionnés en dropdown en administration

## Contexte

ADR-0031 avait supprimé les Price IDs au profit d'un prix dynamique
`price_data` saisi librement en administration. Nicolas demande le
2026-12-18 l'inverse : lister les prix depuis l'API Stripe dans des
dropdowns par plan en administration, choisir et récupérer l'ID du prix,
avec un lien vers la page Stripe adéquate pour la modification. Le
catalogue Stripe redevient la source de vérité des montants.

## Objectifs

Un prix Stripe actif par plan payant et période (Maker mensuel/annuel,
Classe & Pro mensuel/annuel), sélectionné par le propriétaire seul,
reflété partout (home tarifs, `/abonnements`, dashboard, Checkout),
sans saisie libre ni création/modification de prix depuis l'application.

## Description

### Décision

```mermaid
flowchart LR
  ST[API Stripe GET /v1/prices] -->|prix actifs récurrents| API[API admin capacité pricing]
  P[Propriétaire] -->|dropdowns Plans & prix| API
  API --> DB[(MySQL plans.stripe_price_*_id + price_*_cents)]
  DB --> PR[/api/pricing public/]
  PR --> H[Home tarifs + /abonnements + dashboard]
  DB --> CO[Checkout Stripe line_items price = ID sélectionné]
  ENV[NUXT_STRIPE_PRICE_*] -.->|secours initial si base vide| CO
  P -.->|lien nouvel onglet| DASH[Dashboard Stripe produits/prix test ou live]
```

- Administration « Plans & prix » : un dropdown par plan payant et
  période, alimenté par `GET /v1/prices?active=true` (produit expansé,
  pagination) filtré sur les prix récurrents mensuels/annuels
  (`interval_count` 1) à montant fixe de produits actifs. Libellé :
  montant TTC, devise, période, produit/nickname, ID, `tax_behavior`
  si différent de `inclusive`.
- Sélection persistée dans les colonnes existantes
  `plans.stripe_price_monthly_id` / `stripe_price_yearly_id` (migration
  0000, aucune nouvelle migration) ; le montant du prix choisi est figé
  dans `price_monthly_cents` / `price_yearly_cents` = derniers prix
  connus affichés publiquement, même si Stripe devient injoignable.
  `stripe_product_id` suit le produit sélectionné. Audit
  `plan.price.update` avant/après (IDs et montants).
- Checkout Stripe : `line_items: [{ price: <ID sélectionné> }]`, le prix
  dynamique `price_data` d'ADR-0031 est remplacé. Essai toujours
  paramétrable en administration (`trial_period_days`, ADR-0031).
  Sans ID en base ni secours environnement : Checkout refusé (503,
  message clair) plutôt qu'un prix ad hoc divergent du catalogue.
- Priorité : **base > environnement > valeurs proposées**.
  `NUXT_STRIPE_PRICE_MAKER_MONTHLY/YEARLY` et
  `NUXT_STRIPE_PRICE_CLASSE_MONTHLY/YEARLY` sont le secours initial tant
  que le propriétaire n'a rien enregistré, et le mapping webhook des
  anciens abonnements (le mapping lit d'abord les IDs en base).
- Lien direct « Ouvrir les produits et prix dans Stripe » (nouvel
  onglet) vers `dashboard.stripe.com/test/products` ou
  `dashboard.stripe.com/products` selon le mode déduit de la clé
  (jamais exposée), plus un lien produit par sélection. Création,
  modification et archivage des prix se font dans Stripe uniquement.
- Replis : Stripe non configuré ou injoignable → message clair en
  administration, dropdowns désactivés, derniers prix connus conservés
  publiquement (aucun appel Stripe sur les pages publiques). Prix
  sélectionné archivé/introuvable → signalé en administration, montants
  conservés. Découverte 0 € verrouillé, aucun prix Stripe.
- Droits inchangés : capacité `pricing`, propriétaire uniquement, refus
  serveur 403 pour support, finance, super admin non-propriétaire et
  client. Validation serveur de la sélection contre la liste active
  Stripe (existence, période, devise EUR, plafond 1 000 €). La saisie
  libre de montants est refusée (400).
- Mode dev local (`AUTH_DEV_MODE` sans clé Stripe) : double catalogue
  de démonstration pour tester dropdowns/sélection/e2e, jamais en
  production.

### Conséquences

Changer un prix = créer/archiver le prix dans Stripe puis le
sélectionner en administration ; affichage et facturation restent
cohérents et le catalogue Stripe porte l'historique. Un prix archivé
après sélection continue d'être signalé sans casser l'affichage ; les
abonnements existants conservent leur prix jusqu'à changement d'offre
ou nouvelle souscription.

### Autres options

- **Garder la saisie libre + prix dynamique (ADR-0031)** : rejeté par
  Nicolas le 2026-12-18, le catalogue Stripe doit faire foi.
- **Créer/modifier les prix via l'API depuis l'app** : rejeté, la
  modification se fait dans le dashboard Stripe (lien fourni), l'app
  ne fait que lister et sélectionner.
- **Relire Stripe à chaque affichage public** : rejeté, les montants
  persistés (derniers prix connus) rendent les pages publiques
  indépendantes de la disponibilité Stripe.

## Contraintes et limites

Prix EUR uniquement (affichage TTC en €), plafond 1 000 €, essai 0–90
jours. Le `tax_behavior` du prix choisi doit être `inclusive` pour que
le montant affiché soit réellement TTC ; sinon il est signalé dans le
dropdown. Test API Stripe réelle et carte 4242 restent à valider par
Nicolas avec sa clé test.

## Validation

Unitaires `tests/unit/saasStripePrices.test.ts` (normalisation du
catalogue, lien test/live, validation, priorité base > environnement,
double Stripe, repli non configuré, persistance) et
`tests/unit/saasPricing.test.ts` (payload Checkout par Price ID) ;
e2e E2E-SAAS-21 (dropdowns + lien, sélection reflétée
API/home/abonnements/dashboard/Checkout dev, saisie libre et prix
archivé refusés, refus 403 finance/support/cliente, audit,
restauration).

## Références

[ADR-0031](0031-prix-ttc-essai-proprietaire-base.md) (partiellement
remplacé : prix dynamique et saisie libre) ·
[SPEC-76](../specifications/76-administration-super-admin.md) ·
[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) ·
`shared/saas/pricing.ts` · `server/utils/stripe.ts` ·
`docs/technique/variables-environnement-saas.md`
