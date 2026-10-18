---
id: "UNIT-PROJ-06"
titre: "Exigence de test — conserve un stockage corrompu sans écrasement automatique"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — conserve un stockage corrompu sans écrasement automatique

## Contexte

La gestion des projets ArduinoBlock Studio conserve la séparation des blueprints et la compatibilité avec l'interface existante.

## Objectifs

Vérifier : conserve un stockage corrompu sans écrasement automatique.

## Description

### Exigence vérifiable

**UNIT-PROJ-06** : conserve un stockage corrompu sans écrasement automatique.

### Scénario de test

- Fichier de test : [`tests/unit/projects.test.ts`](../../tests/unit/projects.test.ts)
- Nom / identification : `conserve un stockage corrompu sans écrasement automatique`
- Préconditions : navigateur ou store Pinia initialisé.
- Résultat attendu : Le comportement est validé conformément à SPEC-56.

## Contraintes et limites

La gestion des projets reste locale au navigateur et ne modifie pas le protocole de compilation Arduino.

## Validation

Exécuter `npm run test:requirements:check` et la suite unitaires.

## Références

[Spécification](../specifications/56-gestion-projets.md) · [Test](../../tests/unit/projects.test.ts)
