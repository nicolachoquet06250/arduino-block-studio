---
id: "UNIT-SAAS-20"
titre: "Exigence de test — le propriétaire reçoit Classe & Pro interne gratuit, idempotent"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — le propriétaire reçoit Classe & Pro interne gratuit, idempotent

## Contexte

Compte propriétaire (`NUXT_SAAS_OWNER_EMAIL`) : plan le plus élevé en
abonnement interne gratuit, sans Stripe, sans facture, sans limites
(SPEC-73, décision Nicolas 2026-12-17).

## Objectifs

Valider automatiquement : le propriétaire reçoit Classe & Pro interne gratuit, idempotent.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasOwnerPlan.test.ts`](../../tests/unit/saasOwnerPlan.test.ts)
- Nom / identification : `le propriétaire reçoit Classe & Pro interne gratuit, idempotent`
- Résultat attendu : le propriétaire reçoit Classe & Pro interne gratuit, idempotent — comportement vérifié en unitaire sur le magasin
  mémoire de développement, valeurs factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel réseau, aucun Stripe/Abby.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
