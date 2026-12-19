---
id: "UNIT-SAAS-ESSAI-06"
titre: "Exigence de test — persistance idempotente"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — persistance idempotente

## Contexte

Demande Nicolas 2026-12-18 : home connectée sans lien « Mon espace »
(vignette pseudo), bouton du plan en cours désactivé, essai gratuit
unique par compte (jamais redonné au changement de plan payant),
comparatif fusionné dans les cartes prix sans doublon.

## Objectifs

persistance idempotente.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasTrial.test.ts`](../../tests/unit/saasTrial.test.ts)
- Nom / identification : `UNIT-SAAS-ESSAI-06: persistance idempotente, première activation fait foi`
- Résultat attendu : comportement vérifié par le cas associé.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
