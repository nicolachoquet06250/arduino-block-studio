---
id: "UNIT-PIECES-02"
titre: "Exigence de test — désactiver une instruction suspend son exécution et préserve le projet"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — désactiver une instruction suspend son exécution et préserve le projet

## Contexte

Un élève peut mettre en pause une instruction tout en conservant ses paramètres.

## Objectifs

Garantir la cohérence du fichier de projet, du code, du débogueur et du simulateur.

## Description

Désactiver une écriture sur la broche 13 dans Setup, exporter et importer le projet. Contrôler que la LED reste éteinte et que le C++ et sa table de correspondance omettent l’instruction. Réactiver et vérifier la LED ainsi que le code. Refuser une valeur de désactivation non booléenne.

- Fichier de test : [`tests/unit/blockPieces.test.ts`](../../tests/unit/blockPieces.test.ts)
- Nom / identification : `UNIT-PIECES-02: désactiver une instruction suspend son exécution et préserve le projet`

## Contraintes et limites

Ce test utilise le simulateur pédagogique.

## Validation

Exécuter `npx vitest run tests/unit/blockPieces.test.ts -t "UNIT-PIECES-02"`.

## Références

[SPEC-06](../specifications/06-blocs-structure.md) · [Index des exigences](README.md)
