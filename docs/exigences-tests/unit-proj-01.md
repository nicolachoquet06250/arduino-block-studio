---
id: "UNIT-PROJ-01"
titre: "Exigence de test — initialise Blink sans écraser les projets existants et restaure la dernière sélection"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — initialise Blink sans écraser les projets existants et restaure la dernière sélection

## Contexte

La gestion des projets ArduinoBlock Studio conserve la séparation des blueprints et la compatibilité avec l'interface existante.

## Objectifs

Vérifier : initialise Blink sans écraser les projets existants et restaure la dernière sélection.

## Description

### Exigence vérifiable

**UNIT-PROJ-01** : initialise Blink sans écraser les projets existants et restaure la dernière sélection.

### Scénario de test

- Fichier de test : [`tests/unit/projects.test.ts`](../../tests/unit/projects.test.ts)
- Nom / identification : `initialise Blink sans écraser les projets existants et restaure la dernière sélection`
- Préconditions : navigateur ou store Pinia initialisé.
- Résultat attendu : Le comportement est validé conformément à SPEC-56.

## Contraintes et limites

La gestion des projets reste locale au navigateur et ne modifie pas le protocole de compilation Arduino.

## Validation

Exécuter `npm run test:requirements:check` et la suite unitaires.

## Références

[Spécification](../specifications/56-gestion-projets.md) · [Test](../../tests/unit/projects.test.ts)
