---
id: "UNIT-SAAS-ESSAI-03"
titre: "Exigence de test — historique essai annulé consommé"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — historique essai annulé consommé

## Contexte

Demande Nicolas 2026-12-18 : home connectée sans lien « Mon espace »
(vignette pseudo), bouton du plan en cours désactivé, essai gratuit
unique par compte (jamais redonné au changement de plan payant),
comparatif fusionné dans les cartes prix sans doublon.

## Objectifs

historique essai annulé consommé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasTrial.test.ts`](../../tests/unit/saasTrial.test.ts)
- Nom / identification : `UNIT-SAAS-ESSAI-03: historique abonnement en essai puis annulé, consommé même sans colonne`
- Résultat attendu : comportement vérifié par le cas associé.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
