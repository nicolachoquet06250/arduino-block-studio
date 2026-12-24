---
id: "UNIT-SAAS-18"
titre: "Exigence de test — loadRuntimeEnv charge le fichier et écrase l’environnement du processus"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — loadRuntimeEnv charge le fichier et écrase l’environnement du processus

## Contexte

Variables runtime générées par le pipeline GitHub Actions depuis les secrets
du dépôt et chargées au démarrage du serveur construit (SPEC-78).

## Objectifs

Valider automatiquement : loadRuntimeEnv charge le fichier et écrase l’environnement du processus.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRuntimeEnv.test.ts`](../../tests/unit/saasRuntimeEnv.test.ts)
- Nom / identification : `loadRuntimeEnv charge le fichier et écrase l’environnement du processus`
- Résultat attendu : loadRuntimeEnv charge le fichier et écrase l’environnement du processus : comportement vérifié en unitaire, valeurs factices uniquement.

## Contraintes et limites

Aucune valeur réelle : secrets factices uniquement, aucun appel réseau.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) · [Index des exigences](README.md)
