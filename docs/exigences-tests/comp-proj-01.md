---
id: "COMP-PROJ-01"
titre: "Exigence de test — ouvre la modale depuis le header sans déplacer Simuler et Compiler"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — ouvre la modale depuis le header sans déplacer Simuler et Compiler

## Contexte

La gestion des projets ArduinoBlock Studio conserve la séparation des blueprints et la compatibilité avec l'interface existante.

## Objectifs

Vérifier : ouvre la modale depuis le header sans déplacer Simuler et Compiler.

## Description

### Exigence vérifiable

**COMP-PROJ-01** : ouvre la modale depuis le header sans déplacer Simuler et Compiler.

### Scénario de test

- Fichier de test : [`tests/components/projects.test.ts`](../../tests/components/projects.test.ts)
- Nom / identification : `ouvre la modale depuis le header sans déplacer Simuler et Compiler`
- Préconditions : navigateur ou store Pinia initialisé.
- Résultat attendu : Le comportement est validé conformément à SPEC-56.

## Contraintes et limites

La gestion des projets reste locale au navigateur et ne modifie pas le protocole de compilation Arduino.

## Validation

Exécuter `npm run test:requirements:check` et la suite composants.

## Références

[Spécification](../specifications/56-gestion-projets.md) · [Test](../../tests/components/projects.test.ts)
