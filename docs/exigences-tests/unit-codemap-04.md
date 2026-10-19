---
id: "UNIT-CODEMAP-04"
titre: "Exigence de test — bornes C++ des structures racine"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — Bornes C++ des structures racine

## Contexte

Les blocs Setup et Loop sont générés directement en fonctions C++, sans marqueurs d’instructions.

## Objectifs

Garantir que les boutons de navigation C++ ciblent les lignes d’ouverture et de fermeture des fonctions.

## Description

**UNIT-CODEMAP-04** : les blocs Setup et Loop possèdent une plage C++ incluant leurs accolades.

- Fichier de test : [`tests/unit/codeMap.test.ts`](../../tests/unit/codeMap.test.ts)
- Nom / identification : `associe les bornes setup et loop aux blocs de structure racine`

## Contraintes et limites

Ne jamais modifier le C++ canonique ni ses lignes lors de l’instrumentation.

## Validation

`npm run test:unit` et `npm run test:requirements:check`.

## Références

[Correspondance C++](../specifications/62-correspondance-blocs-cpp.md)
