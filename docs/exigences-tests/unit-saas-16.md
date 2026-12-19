---
id: "UNIT-SAAS-16"
titre: "Exigence de test — aller-retour génération → parsing avec valeurs spéciales"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — aller-retour génération → parsing avec valeurs spéciales

## Contexte

Variables runtime générées par le pipeline GitHub Actions depuis les secrets
du dépôt et chargées au démarrage du serveur construit (SPEC-78).

## Objectifs

Valider automatiquement : aller-retour génération → parsing avec valeurs spéciales.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRuntimeEnv.test.ts`](../../tests/unit/saasRuntimeEnv.test.ts)
- Nom / identification : `aller-retour génération → parsing avec valeurs spéciales`
- Résultat attendu : aller-retour génération → parsing avec valeurs spéciales : comportement vérifié en unitaire, valeurs factices uniquement.

## Contraintes et limites

Aucune valeur réelle : secrets factices uniquement, aucun appel réseau.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) · [Index des exigences](README.md)
