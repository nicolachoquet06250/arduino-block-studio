---
id: "UNIT-PROJ-05"
titre: "Exigence de test — renomme, supprime et protège la dernière entrée"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — renomme, supprime et protège la dernière entrée

## Contexte

La gestion des projets ArduinoBlock Studio conserve la séparation des blueprints et la compatibilité avec l'interface existante.

## Objectifs

Vérifier : renomme, supprime et protège la dernière entrée.

## Description

### Exigence vérifiable

**UNIT-PROJ-05** : renomme, supprime et protège la dernière entrée.

### Scénario de test

- Fichier de test : [`tests/unit/projects.test.ts`](../../tests/unit/projects.test.ts)
- Nom / identification : `renomme, supprime et protège la dernière entrée`
- Préconditions : navigateur ou store Pinia initialisé.
- Résultat attendu : Le comportement est validé conformément à SPEC-56.

## Contraintes et limites

La gestion des projets reste locale au navigateur et ne modifie pas le protocole de compilation Arduino.

## Validation

Exécuter `npm run test:requirements:check` et la suite unitaires.

## Références

[Spécification](../specifications/56-gestion-projets.md) · [Test](../../tests/unit/projects.test.ts)
