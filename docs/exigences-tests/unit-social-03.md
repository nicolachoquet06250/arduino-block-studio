---
id: "UNIT-SOCIAL-03"
titre: "Exigence de test — évite l’indexation des pages inexistantes"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# Exigence de test — évite l’indexation des pages inexistantes

## Contexte

Les prévisualisations sociales doivent être lisibles depuis le HTML de GitHub Pages.

## Objectifs

Le test UNIT-SOCIAL-03 vérifie le robots noindex et l’absence de canonical sur la page de repli 404.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts)
- Nom / identification : `UNIT-SOCIAL-03: prevents an invalid URL from being indexed as the main page`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Aucune API externe ou connexion à un réseau social n'est nécessaire pour la validation.

## Validation

Exécuter `npm run test:unit` et la validation GitHub Actions.

## Références

[`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts) · [Spécification Open Graph](../specifications/opengraph-social-sharing.md)
