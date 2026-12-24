---
id: "ADR-0036"
titre: "Changement de plan payant immédiat avec prorata, sans double abonnement"
type: adr
statut: adopté
mise_a_jour: 2026-12-18
---

# Changement de plan payant immédiat avec prorata, sans double abonnement

## Contexte

Constat du 2026-12-18 : un client Maker actif qui choisissait
Classe & Pro (ou l'inverse) partait dans un nouveau Checkout Stripe,
qui créait un **second abonnement** ; rien n'annulait l'ancien, la base
ne montrait que le nouveau et Stripe aurait facturé les deux. À
l'inverse, changer de période sur le même plan (mensuel → annuel)
était bloqué par le 409 « plan actuel ». Nicolas a validé le correctif
le 2026-12-18 : « effet immédiat dans les deux sens avec prorata ».

## Objectifs

Un seul abonnement Stripe par client payant, des droits alignés
immédiatement sur le plan choisi, un prorata annoncé avant
confirmation, aucun nouvel essai, et le Checkout réservé à la première
souscription payante.

## Description

### Décision constatée

- **Mécanisme** : si un abonnement payant est en cours (actif, essai,
  voire impayé — jamais doublé), `POST /api/me/billing/checkout` ne
  crée plus de Checkout : il relit l'abonnement Stripe existant,
  vérifie son appartenance au client, et remplace le prix de son item
  par le Price ID sélectionné en administration pour le plan/période
  cible (ADR-0033, priorité base > environnement). Mensuel ↔ annuel
  sur le même plan passe par le même mécanisme. Même plan + même
  période : refus 409. Première souscription payante et retour après
  annulation : Checkout inchangé, essai unique (ADR-0035).
  Propriétaire inchangé (aucun paiement). Une annulation programmée
  est levée au changement (`cancel_at_period_end=false`).
- **Prorata** : hors essai, `proration_behavior=always_invoice` —
  upgrade facturé immédiatement au prorata du temps restant,
  downgrade crédité immédiatement sur le solde Stripe et déduit des
  prochaines factures. Pendant l'essai, rien n'a été payé :
  `proration_behavior=none`, `trial_end` jamais touché (fin d'essai
  inchangée, aucun nouvel essai), le nouveau plan est facturé à la fin
  de l'essai. Si le paiement immédiat nécessite une action supplémentaire,
  `error_if_incomplete` conserve le plan précédent. Le client peut mettre
  sa carte à jour et réessayer. Aucune page de facture Stripe ne lui est fournie.
- **Synchronisation** : la base est synchronisée depuis la réponse
  Stripe pour l'affichage immédiat, et le webhook
  `customer.subscription.updated` reste la resynchronisation de
  référence (plan, période, statut, dates — période lue au niveau item
  ou abonnement selon la version d'API). Aucune migration.
- **Abby** — Chaque facture Stripe soldée, y compris à 0 € (essai, remise intégrale ou prorata nul), donne lieu à une facture Abby. Aucun encaissement fictif n’est enregistré. Les crédits négatifs restent imputés par Stripe. Cette décision du 24 décembre 2026 remplace l’exclusion des factures nulles.
- **Affichage** : home, `/abonnements` et dashboard annoncent
  « Changement immédiat avec prorata Stripe · sans nouvel essai » ;
  « Plan actuel » désactivé ne vaut que pour le plan **et** la période
  exacts (« Passer en annuel/mensuel » sinon). Le dashboard demande
  une confirmation explicite avant le changement, avec estimation du
  prorata calculée côté serveur quand elle est honnête (même
  intervalle, prix réellement souscrit, temps restant) ; en changement
  d'intervalle, aucun chiffre n'est inventé : le texte annonce la
  nouvelle période immédiate et le crédit du temps non utilisé,
  montant exact calculé par Stripe.

### Conséquences

- Un abonnement actif en base sans `stripeSubscriptionId` (état
  anormal hors double dev) repart en Checkout, seul chemin possible ;
  le double dev simule le changement sur le même abonnement simulé.
- Si le paiement du prorata d'upgrade échoue, Stripe applique le
  changement et l'abonnement passe en impayé selon ses relances
  (comportement existant des renouvellements) ; le dashboard affiche
  l'état et le portail pour régulariser.
- Le crédit de downgrade n'a pas de document Abby propre : cohérent
  avec le modèle actuel « Abby reflète l'encaissé », la prochaine
  facture Abby sera réduite d'autant.

### Autres options

- Downgrade programmé en fin de période (subscription schedule) :
  rejeté par Nicolas au profit de l'effet immédiat dans les deux
  sens ; droits et « plan actuel » restent sans ambiguïté.
- `proration_behavior=create_prorations` : rejeté, il diffère
  l'encaissement de l'upgrade à la prochaine facture au lieu de
  facturer le prorata tout de suite.

## Contraintes et limites

Aucun appel Stripe réel en test : payload pur, logique de décision et
simulation dev vérifiés ; l'API Stripe réelle (mise à jour
d'abonnement, facture de prorata, webhook) reste à valider en mode
test avec les clés de Nicolas, comme le Checkout 4242.

## Validation

Tests unitaires `tests/unit/saasPlanChange.test.ts`
(UNIT-SAAS-CHANGE-01..12), composants
`tests/components/pricingSection.test.ts` (COMP-TARIFS-06/07), e2e
`E2E-SAAS-25` (essai conservé) et `E2E-SAAS-26` (upgrade/downgrade/
période sur le même abonnement), suites complètes et CI de la PR #112.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) ·
[ADR-0027](0027-stripe-billing-facturation-abby.md) ·
[ADR-0033](0033-prix-stripe-selection-dropdown-admin.md) ·
[ADR-0035](0035-essai-unique-comparatif-fusionne.md) ·
`shared/saas/billing.ts` · `server/utils/stripe.ts`
