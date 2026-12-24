---
id: "UNIT-SAAS-ABBY-07"
titre: "Exigence de test — verrou MySQL occupé puis libéré après interruption"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — verrou MySQL occupé puis libéré après interruption

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Verrou MySQL occupé puis libéré après interruption.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-07: verrou MySQL occupé puis libéré après interruption`
- Résultat attendu : Un verrou occupé entraîne une réponse 503 sans émission. Chaque tentative ferme sa connexion dédiée, même en cas d’erreur.

## Contraintes et limites

Connexion MySQL simulée.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
