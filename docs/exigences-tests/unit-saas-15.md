---
id: "UNIT-SAAS-15"
titre: "Exigence de test — génère les variables présentes, omet les absentes, pose les défauts non secrets"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — génère les variables présentes, omet les absentes, pose les défauts non secrets

## Contexte

Variables runtime générées par le pipeline GitHub Actions depuis les secrets
du dépôt et chargées au démarrage du serveur construit (SPEC-78).

## Objectifs

Valider automatiquement : génère les variables présentes, omet les absentes, pose les défauts non secrets.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRuntimeEnv.test.ts`](../../tests/unit/saasRuntimeEnv.test.ts)
- Nom / identification : `génère les variables présentes, omet les absentes, pose les défauts non secrets`
- Résultat attendu : génère les variables présentes, omet les absentes, pose les défauts non secrets : comportement vérifié en unitaire, valeurs factices uniquement.

## Contraintes et limites

Aucune valeur réelle : secrets factices uniquement, aucun appel réseau.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) · [Index des exigences](README.md)
